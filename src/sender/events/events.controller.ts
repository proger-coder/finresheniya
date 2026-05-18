import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiAcceptedResponse, ApiTags } from '@nestjs/swagger';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({
    description: 'Event was accepted and published to RabbitMQ',
    schema: {
      example: {
        eventId: '2d77b4ad-96c5-45a9-8dfd-b1c930c8df5e',
        status: 'published',
      },
    },
  })
  publish(@Body() dto: CreateEventDto): Promise<{ eventId: string; status: 'published' }> {
    return this.eventsService.publish(dto);
  }
}
