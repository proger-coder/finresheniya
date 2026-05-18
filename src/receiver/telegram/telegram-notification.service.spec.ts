import { TelegramNotificationService } from './telegram-notification.service';

describe('TelegramNotificationService', () => {
  const event = {
    eventId: 'event-1',
    type: 'loan.application.created',
    payload: { amount: 1000 },
    occurredAt: '2026-05-18T08:00:00.000Z',
    source: 'test',
  };

  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ ok: true }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('does not call Telegram API when credentials are absent', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '';
    process.env.TELEGRAM_CHAT_ID = '';
    const service = new TelegramNotificationService();

    await service.send(event);

    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('sends a message through Telegram Bot API', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '42';
    const service = new TelegramNotificationService();

    await service.send(event);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.telegram.org/bottoken/sendMessage',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"chat_id":"42"'),
      }),
    );
  });
});
