import type { ConfirmChannel, Options } from 'amqplib';
import { FAILED_ROUTING_KEY, RETRY_ROUTING_KEY, type RabbitMqConfig } from './rabbitmq.config';

export async function assertRabbitMqTopology(
  channel: ConfirmChannel,
  config: RabbitMqConfig,
): Promise<void> {
  await channel.assertExchange(config.exchange, 'direct', { durable: true });
  await channel.assertExchange(config.retryExchange, 'direct', { durable: true });

  await channel.assertQueue(config.queue, {
    durable: true,
    deadLetterExchange: config.retryExchange,
    deadLetterRoutingKey: RETRY_ROUTING_KEY,
  } as Options.AssertQueue);

  await channel.assertQueue(config.retryQueue, {
    durable: true,
    messageTtl: config.retryDelayMs,
    deadLetterExchange: config.exchange,
    deadLetterRoutingKey: config.routingKey,
  } as Options.AssertQueue);

  await channel.assertQueue(config.failedQueue, {
    durable: true,
  });

  await channel.bindQueue(config.queue, config.exchange, config.routingKey);
  await channel.bindQueue(config.retryQueue, config.retryExchange, RETRY_ROUTING_KEY);
  await channel.bindQueue(config.failedQueue, config.exchange, FAILED_ROUTING_KEY);
}
