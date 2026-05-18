import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { readNumber } from '@common/config/env';
import { ReceiverModule } from './receiver.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(ReceiverModule);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('RabbitMQ Consumer API')
    .setDescription('Health and runtime surface for the RabbitMQ consumer service')
    .setVersion('1.0.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = readNumber('RECEIVER_PORT', 3001);
  await app.listen(port);
}

void bootstrap();
