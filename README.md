# RabbitMQ + Telegram Nest.js microservices

> Подтверждение выполнения требований: [ПОДТВЕРЖДЕНИЕ_ВЫПОЛНЕНИЯ.md](./ПОДТВЕРЖДЕНИЕ_ВЫПОЛНЕНИЯ.md)

Проект реализует два Nest.js сервиса:

- `sender` принимает HTTP-события, формирует идемпотентный `eventId` и публикует JSON-сообщение в RabbitMQ с publish confirm и ретраями.
- `receiver` читает RabbitMQ-очередь, подтверждает обработку вручную, повторяет неуспешные обработки через retry-очередь и отправляет уведомления в Telegram Bot API.

## Быстрый запуск

```bash
cp .env.example .env
docker compose up --build
```

Если `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` пустые, receiver не вызывает Telegram API, а логирует текст уведомления. Это удобно для локальной проверки RabbitMQ-пайплайна.

## Локальный запуск без Docker

```bash
npm install
npm run build

# Терминал 1
docker compose up rabbitmq

# Терминал 2
npm run dev:sender

# Терминал 3
npm run dev:receiver
```

## API

Swagger UI:

- Sender: <http://localhost:3000/docs>
- Receiver health/docs: <http://localhost:3001/docs>

Публикация события:

```bash
curl -X POST http://localhost:3000/events \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "loan.application.created",
    "payload": {
      "applicationId": "APP-42",
      "customerName": "Ivan Petrov",
      "amount": 150000
    }
  }'
```

Можно передать свой `eventId`, чтобы повторная доставка того же события была распознана consumer-сервисом как дубль.

## RabbitMQ

По умолчанию создаются:

- exchange `notifications.exchange`
- основная очередь `notifications.events`
- retry exchange `notifications.retry.exchange`
- retry queue `notifications.events.retry`
- failed queue `notifications.events.failed`

При ошибке обработки сообщение `nack`-ается без requeue, попадает в retry queue, ждет `RABBITMQ_RETRY_DELAY_MS`, затем возвращается в основную очередь. После `RABBITMQ_MAX_RETRIES` событие публикуется в failed queue и исходное сообщение подтверждается.

RabbitMQ Management UI: <http://localhost:15672> (`guest` / `guest`).

## Проверки

```bash
npm test
npm run build
```
