import { readNumber, readString } from '@common/config/env';

export interface RabbitMqConfig {
  url: string;
  exchange: string;
  routingKey: string;
  queue: string;
  retryExchange: string;
  retryQueue: string;
  failedQueue: string;
  retryDelayMs: number;
  maxRetries: number;
  prefetch: number;
}

export const FAILED_ROUTING_KEY = 'notifications.failed';
export const RETRY_ROUTING_KEY = 'notifications.retry';

export function getRabbitMqConfig(): RabbitMqConfig {
  return {
    url: readString('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672'),
    exchange: readString('RABBITMQ_EXCHANGE', 'notifications.exchange'),
    routingKey: readString('RABBITMQ_ROUTING_KEY', 'notifications.event'),
    queue: readString('RABBITMQ_QUEUE', 'notifications.events'),
    retryExchange: readString('RABBITMQ_RETRY_EXCHANGE', 'notifications.retry.exchange'),
    retryQueue: readString('RABBITMQ_RETRY_QUEUE', 'notifications.events.retry'),
    failedQueue: readString('RABBITMQ_FAILED_QUEUE', 'notifications.events.failed'),
    retryDelayMs: readNumber('RABBITMQ_RETRY_DELAY_MS', 5000),
    maxRetries: readNumber('RABBITMQ_MAX_RETRIES', 3),
    prefetch: readNumber('RABBITMQ_PREFETCH', 5),
  };
}
