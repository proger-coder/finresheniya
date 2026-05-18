import { RabbitMqPublisherService } from '@common/rabbitmq/rabbitmq-publisher.service';
import { EventsService } from './events.service';

describe('EventsService', () => {
  it('publishes event with generated id and default source', async () => {
    const publisher = {
      publish: jest.fn().mockResolvedValue(undefined),
    } as unknown as RabbitMqPublisherService;
    const service = new EventsService(publisher);

    const result = await service.publish({
      type: 'loan.application.created',
      payload: { applicationId: 'APP-42' },
    });

    expect(result.status).toBe('published');
    expect(result.eventId).toEqual(expect.any(String));
    expect(publisher.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: result.eventId,
        type: 'loan.application.created',
        payload: { applicationId: 'APP-42' },
        source: 'sender-service',
      }),
    );
  });

  it('keeps provided event id for idempotency', async () => {
    const publisher = {
      publish: jest.fn().mockResolvedValue(undefined),
    } as unknown as RabbitMqPublisherService;
    const service = new EventsService(publisher);

    const result = await service.publish({
      eventId: '2d77b4ad-96c5-45a9-8dfd-b1c930c8df5e',
      type: 'loan.application.updated',
      payload: { applicationId: 'APP-42' },
      source: 'crm',
    });

    expect(result.eventId).toBe('2d77b4ad-96c5-45a9-8dfd-b1c930c8df5e');
    expect(publisher.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: '2d77b4ad-96c5-45a9-8dfd-b1c930c8df5e',
        source: 'crm',
      }),
    );
  });
});
