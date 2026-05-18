import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RabbitMqPublisherService } from '@common/rabbitmq/rabbitmq-publisher.service';
import { AppEvent } from '@common/domain/app-event';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class EventsService {
  constructor(private readonly publisher: RabbitMqPublisherService) {}

  async publish(dto: CreateEventDto): Promise<{ eventId: string; status: 'published' }> {
    const event: AppEvent = {
      eventId: dto.eventId ?? randomUUID(),
      type: dto.type,
      payload: dto.payload,
      occurredAt: new Date().toISOString(),
      source: dto.source ?? 'sender-service',
    };

    await this.publisher.publish(event);

    return {
      eventId: event.eventId,
      status: 'published',
    };
  }
}
