import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { EventConsumerService } from './processing/event-consumer.service';
import { IdempotencyService } from './processing/idempotency.service';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [TelegramModule],
  controllers: [HealthController],
  providers: [EventConsumerService, IdempotencyService],
})
export class ReceiverModule {}
