import prisma from '../prisma';
import { DomainEvent } from '../domain/wallet/events';

export class EventStoreService {
  static async appendEvent(
    aggregateId: string,
    aggregateType: string,
    eventType: string,
    version: number,
    payload: any,
    metadata?: any
  ): Promise<DomainEvent> {
    const event = await prisma.event.create({
      data: {
        aggregateId,
        aggregateType,
        eventType,
        version,
        payload: JSON.stringify(payload),
        metadata: metadata ? JSON.stringify(metadata) : null,
      }
    });

    return {
      aggregateId: event.aggregateId,
      aggregateType: event.aggregateType,
      eventType: event.eventType,
      version: event.version,
      payload: payload, // return original object
      timestamp: event.timestamp
    };
  }

  static async getEvents(aggregateId: string, sinceVersion: number = 0): Promise<DomainEvent[]> {
    const events = await prisma.event.findMany({
      where: {
        aggregateId,
        version: {
          gt: sinceVersion
        }
      },
      orderBy: {
        version: 'asc'
      }
    });

    return events.map(e => ({
      aggregateId: e.aggregateId,
      aggregateType: e.aggregateType,
      eventType: e.eventType,
      version: e.version,
      payload: JSON.parse(e.payload),
      timestamp: e.timestamp
    }));
  }

  static async getLatestVersion(aggregateId: string): Promise<number> {
    const latest = await prisma.event.findFirst({
      where: { aggregateId },
      orderBy: { version: 'desc' }
    });
    return latest?.version || 0;
  }
}
