import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import amqp, { ChannelModel, ConfirmChannel, ConsumeMessage, Options } from 'amqplib';
import { AppEvent, isAppEvent } from '@common/domain/app-event';
import {
  FAILED_ROUTING_KEY,
  getRabbitMqConfig,
  type RabbitMqConfig,
} from '@common/rabbitmq/rabbitmq.config';
import { assertRabbitMqTopology } from '@common/rabbitmq/rabbitmq-topology';
import { IdempotencyService } from './idempotency.service';
import { TelegramNotificationService } from '../telegram/telegram-notification.service';

@Injectable()
export class EventConsumerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EventConsumerService.name);
  private readonly config: RabbitMqConfig = getRabbitMqConfig();
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;

  constructor(
    private readonly idempotencyService: IdempotencyService,
    private readonly telegramNotificationService: TelegramNotificationService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.start();
  }

  async onModuleDestroy(): Promise<void> {
    await this.close();
  }

  private async start(): Promise<void> {
    const connection = await amqp.connect(this.config.url);
    this.connection = connection;
    connection.on('error', (error) => {
      this.logger.error(`RabbitMQ connection error: ${this.formatError(error)}`);
    });

    const confirmChannel = await connection.createConfirmChannel();
    await assertRabbitMqTopology(confirmChannel, this.config);
    await confirmChannel.prefetch(this.config.prefetch);

    this.channel = confirmChannel;

    await confirmChannel.consume(
      this.config.queue,
      (message: ConsumeMessage | null) => {
        if (!message) {
          return;
        }

        void this.handleMessage(confirmChannel, message);
      },
      { noAck: false },
    );

    this.logger.log(`Consuming queue ${this.config.queue}`);
  }

  private async handleMessage(channel: ConfirmChannel, message: ConsumeMessage): Promise<void> {
    let event: AppEvent;

    try {
      event = this.parseMessage(message);
    } catch (error) {
      this.logger.error(`Invalid message payload: ${this.formatError(error)}`);
      channel.ack(message);
      return;
    }

    if (!this.idempotencyService.tryStartProcessing(event.eventId)) {
      this.logger.warn(`Duplicate or in-flight event ${event.eventId} skipped`);
      channel.ack(message);
      return;
    }

    try {
      await this.telegramNotificationService.send(event);
      this.idempotencyService.markProcessed(event.eventId);
      channel.ack(message);
      this.logger.log(`Processed event ${event.eventId} (${event.type})`);
    } catch (error) {
      const retryCount = this.getRetryCount(message, this.config.queue);

      if (retryCount >= this.config.maxRetries) {
        await this.publishToFailedQueue(channel, event, error);
        this.idempotencyService.markProcessed(event.eventId);
        channel.ack(message);
        this.logger.error(
          `Event ${event.eventId} failed permanently after ${retryCount} retries: ${this.formatError(error)}`,
        );
        return;
      }

      this.logger.warn(
        `Event ${event.eventId} failed, scheduling retry ${retryCount + 1}/${this.config.maxRetries}: ${this.formatError(error)}`,
      );
      this.idempotencyService.release(event.eventId);
      channel.nack(message, false, false);
    }
  }

  private parseMessage(message: ConsumeMessage): AppEvent {
    const parsed = JSON.parse(message.content.toString('utf8')) as unknown;

    if (!isAppEvent(parsed)) {
      throw new Error('Message does not match AppEvent contract');
    }

    return parsed;
  }

  private async publishToFailedQueue(
    channel: ConfirmChannel,
    event: AppEvent,
    error: unknown,
  ): Promise<void> {
    const payload = Buffer.from(JSON.stringify(event));
    const options: Options.Publish = {
      contentType: 'application/json',
      deliveryMode: 2,
      messageId: event.eventId,
      timestamp: Math.floor(Date.now() / 1000),
      headers: {
        eventId: event.eventId,
        eventType: event.type,
        failedReason: this.formatError(error),
      },
    };

    await new Promise<void>((resolve, reject) => {
      channel.publish(this.config.exchange, FAILED_ROUTING_KEY, payload, options, (publishError) => {
        if (publishError) {
          reject(publishError);
          return;
        }

        resolve();
      });
    });
  }

  private getRetryCount(message: ConsumeMessage, queueName: string): number {
    const deathHeaders = message.properties.headers?.['x-death'];

    if (!Array.isArray(deathHeaders)) {
      return 0;
    }

    const queueDeath = deathHeaders.find((entry) => {
      return (
        entry &&
        typeof entry === 'object' &&
        'queue' in entry &&
        (entry as { queue?: unknown }).queue === queueName
      );
    }) as { count?: unknown } | undefined;

    return typeof queueDeath?.count === 'number' ? queueDeath.count : 0;
  }

  private async close(): Promise<void> {
    const channel = this.channel;
    const connection = this.connection;

    this.channel = undefined;
    this.connection = undefined;

    await channel?.close().catch(() => undefined);
    await connection?.close().catch(() => undefined);
  }

  private formatError(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
