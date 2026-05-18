import { IdempotencyService } from './idempotency.service';

describe('IdempotencyService', () => {
  it('claims an event while it is being processed', () => {
    const service = new IdempotencyService();

    expect(service.tryStartProcessing('event-1')).toBe(true);
    expect(service.tryStartProcessing('event-1')).toBe(false);
    expect(service.hasProcessed('event-1')).toBe(false);
  });

  it('detects already processed event ids', () => {
    const service = new IdempotencyService();

    expect(service.hasProcessed('event-1')).toBe(false);

    service.markProcessed('event-1');

    expect(service.hasProcessed('event-1')).toBe(true);
  });

  it('allows retry after releasing an in-flight event', () => {
    const service = new IdempotencyService();

    expect(service.tryStartProcessing('event-1')).toBe(true);
    service.release('event-1');

    expect(service.tryStartProcessing('event-1')).toBe(true);
  });
});
