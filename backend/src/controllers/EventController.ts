import { Request, Response } from 'express';
import { EventStoreService } from '../services/EventStoreService';

export class EventController {
  static async getEvents(req: Request, res: Response) {
    try {
      const { walletId } = req.params;
      const events = await EventStoreService.getEvents(walletId);
      res.json({ success: true, data: events });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }
}
