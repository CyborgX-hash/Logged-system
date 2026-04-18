import { Request, Response } from 'express';
import { WalletCommandService } from '../services/WalletCommandService';

export class WalletController {
  static async createWallet(req: Request, res: Response) {
    try {
      const { userName } = req.body;
      if (!userName) return res.status(400).json({ error: 'userName is required' });
      
      const wallet = await WalletCommandService.createWallet(userName);
      res.json({ success: true, data: wallet });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  static async deposit(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { amount } = req.body;
      const wallet = await WalletCommandService.deposit(id, Number(amount));
      res.json({ success: true, data: wallet });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  }

  static async withdraw(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { amount } = req.body;
      const wallet = await WalletCommandService.withdraw(id, Number(amount));
      res.json({ success: true, data: wallet });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  }

  static async getWallet(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const wallet = await WalletCommandService.getCurrentState(id);
      if (!wallet) return res.status(404).json({ error: 'Wallet not found or state is corrupted/missing' });
      res.json({ success: true, data: wallet });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  }
}
