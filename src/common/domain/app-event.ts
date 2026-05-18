export type EventPayload = Record<string, unknown>;

export interface AppEvent {
  eventId: string;
  type: string;
  payload: EventPayload;
  occurredAt: string;
  source: string;
}

export function isAppEvent(value: unknown): value is AppEvent {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const event = value as Partial<AppEvent>;

  return (
    typeof event.eventId === 'string' &&
    event.eventId.length > 0 &&
    typeof event.type === 'string' &&
    event.type.length > 0 &&
    typeof event.occurredAt === 'string' &&
    typeof event.source === 'string' &&
    Boolean(event.payload) &&
    typeof event.payload === 'object' &&
    !Array.isArray(event.payload)
  );
}
