import { Module } from '@nestjs/common';
import { RabbitMqPublisherService } from '@common/rabbitmq/rabbitmq-publisher.service';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { HealthController } from './health.controller';

@Module({
  controllers: [EventsController, HealthController],
  providers: [EventsService, RabbitMqPublisherService],
})
export class SenderModule {}
