import { Injectable } from '@nestjs/common';

interface ProcessedEvent {
  status: 'processing' | 'processed';
  expiresAt: number;
}

@Injectable()
export class IdempotencyService {
  private readonly processedEvents = new Map<string, ProcessedEvent>();
  private readonly ttlMs = 24 * 60 * 60 * 1000;

  tryStartProcessing(eventId: string): boolean {
    this.removeExpired();

    if (this.processedEvents.has(eventId)) {
      return false;
    }

    this.processedEvents.set(eventId, {
      status: 'processing',
      expiresAt: Date.now() + this.ttlMs,
    });

    return true;
  }

  hasProcessed(eventId: string): boolean {
    this.removeExpired();
    return this.processedEvents.get(eventId)?.status === 'processed';
  }

  markProcessed(eventId: string): void {
    this.removeExpired();
    this.processedEvents.set(eventId, {
      status: 'processed',
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  release(eventId: string): void {
    const event = this.processedEvents.get(eventId);

    if (event?.status === 'processing') {
      this.processedEvents.delete(eventId);
    }
  }

  private removeExpired(): void {
    const now = Date.now();

    for (const [eventId, event] of this.processedEvents.entries()) {
      if (event.expiresAt <= now) {
        this.processedEvents.delete(eventId);
      }
    }
  }
}
