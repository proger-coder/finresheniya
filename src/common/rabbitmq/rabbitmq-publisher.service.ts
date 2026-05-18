import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import amqp, { ChannelModel, ConfirmChannel, Options } from 'amqplib';
import { AppEvent } from '@common/domain/app-event';
import { getRabbitMqConfig, type RabbitMqConfig } from './rabbitmq.config';
import { assertRabbitMqTopology } from './rabbitmq-topology';

@Injectable()
export class RabbitMqPublisherService implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqPublisherService.name);
  private readonly config: RabbitMqConfig = getRabbitMqConfig();
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;

  async publish(event: AppEvent): Promise<void> {
    await this.publishWithRetry(event, 3);
  }

  async onModuleDestroy(): Promise<void> {
    await this.close();
  }

  private async publishWithRetry(event: AppEvent, attempts: number): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        const channel = await this.getChannel();
        const payload = Buffer.from(JSON.stringify(event));

        await this.confirmPublish(channel, this.config.exchange, this.config.routingKey, payload, {
          contentType: 'application/json',
          deliveryMode: 2,
          messageId: event.eventId,
          timestamp: Math.floor(Date.now() / 1000),
          headers: {
            eventId: event.eventId,
            eventType: event.type,
          },
        });

        this.logger.log(`Published event ${event.eventId} (${event.type})`);
        return;
      } catch (error) {
        lastError = error;
        this.logger.warn(`Publish attempt ${attempt}/${attempts} failed: ${this.formatError(error)}`);
        await this.close();

        if (attempt < attempts) {
          await this.sleep(250 * attempt);
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Failed to publish event');
  }

  private async getChannel(): Promise<ConfirmChannel> {
    if (this.channel) {
      return this.channel;
    }

    const connection = await amqp.connect(this.config.url);
    this.connection = connection;
    connection.on('error', (error) => {
      this.logger.error(`RabbitMQ connection error: ${this.formatError(error)}`);
      void this.close();
    });

    const channel = await connection.createConfirmChannel();
    await assertRabbitMqTopology(channel, this.config);
    this.channel = channel;
    return channel;
  }

  private confirmPublish(
    channel: ConfirmChannel,
    exchange: string,
    routingKey: string,
    payload: Buffer,
    options: Options.Publish,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      channel.publish(exchange, routingKey, payload, options, (error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }

  private async close(): Promise<void> {
    const channel = this.channel;
    const connection = this.connection;

    this.channel = undefined;
    this.connection = undefined;

    await channel?.close().catch(() => undefined);
    await connection?.close().catch(() => undefined);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private formatError(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
