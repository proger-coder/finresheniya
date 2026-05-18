import { Injectable, Logger } from '@nestjs/common';
import { readString } from '@common/config/env';
import { AppEvent } from '@common/domain/app-event';

interface TelegramResponse {
  ok: boolean;
  description?: string;
}

@Injectable()
export class TelegramNotificationService {
  private readonly logger = new Logger(TelegramNotificationService.name);
  private readonly botToken = readString('TELEGRAM_BOT_TOKEN', '');
  private readonly chatId = readString('TELEGRAM_CHAT_ID', '');

  async send(event: AppEvent): Promise<void> {
    const text = this.formatMessage(event);

    if (!this.botToken || !this.chatId) {
      this.logger.warn(`Telegram credentials are empty; notification is logged only: ${text}`);
      return;
    }

    const response = await fetch(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: this.chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const body = (await response.json().catch(() => undefined)) as TelegramResponse | undefined;

    if (!response.ok || body?.ok === false) {
      throw new Error(body?.description ?? `Telegram API responded with HTTP ${response.status}`);
    }
  }

  private formatMessage(event: AppEvent): string {
    return [
      '<b>New event</b>',
      `ID: <code>${this.escapeHtml(event.eventId)}</code>`,
      `Type: <code>${this.escapeHtml(event.type)}</code>`,
      `Source: ${this.escapeHtml(event.source)}`,
      `Occurred at: ${this.escapeHtml(event.occurredAt)}`,
      '',
      `<pre>${this.escapeHtml(JSON.stringify(event.payload, null, 2))}</pre>`,
    ].join('\n');
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
