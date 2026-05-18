import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { readNumber } from '@common/config/env';
import { SenderModule } from './sender.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(SenderModule);
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('RabbitMQ Producer API')
    .setDescription('HTTP API for publishing idempotent notification events to RabbitMQ')
    .setVersion('1.0.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = readNumber('SENDER_PORT', 3000);
  await app.listen(port);
}

void bootstrap();
