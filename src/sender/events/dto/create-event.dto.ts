import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateEventDto {
  @ApiPropertyOptional({
    description: 'Optional external event id. If omitted, sender generates UUID v4.',
    example: '2d77b4ad-96c5-45a9-8dfd-b1c930c8df5e',
  })
  @IsOptional()
  @IsUUID()
  eventId?: string;

  @ApiProperty({
    description: 'Business event type',
    example: 'loan.application.created',
  })
  @IsString()
  @IsNotEmpty()
  type!: string;

  @ApiProperty({
    description: 'Event payload serialized to RabbitMQ as JSON',
    example: {
      applicationId: 'APP-42',
      customerName: 'Ivan Petrov',
      amount: 150000,
    },
  })
  @IsObject()
  payload!: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Source system name',
    example: 'public-api',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  source?: string;
}
