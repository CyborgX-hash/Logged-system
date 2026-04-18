import { Request, Response } from 'express';
import { CrashSimulationService } from '../services/CrashSimulationService';
import { RecoveryService } from '../services/RecoveryService';
import { SnapshotService } from '../services/SnapshotService';
import { WalletCommandService } from '../services/WalletCommandService';
import { CacheService } from '../services/CacheService';
import prisma from '../prisma';

export class SystemController {
  
  // Failure simulation
  static async wipeReadModel(req: Request, res: Response) {
    await CrashSimulationService.wipeReadModel();
    res.json({ success: true, message: 'Read model wiped successfully. Event store remains intact.' });
  }

  static async wipeCache(req: Request, res: Response) {
    await CrashSimulationService.wipeCache();
    res.json({ success: true, message: 'Cache wiped successfully.' });
  }

  static async wipeFullDerivedState(req: Request, res: Response) {
    await CrashSimulationService.wipeFullDerivedState();
    res.json({ success: true, message: 'Read model and Cache wiped successfully. System only has Events now.' });
  }

  static async resetAll(req: Request, res: Response) {
    await CrashSimulationService.resetAllDemoData();
    res.json({ success: true, message: 'System fully reset. Ready for new demo.' });
  }

  // Recovery
  static async recoverWallet(req: Request, res: Response) {
    try {
      const { walletId } = req.params;
      const result = await RecoveryService.recoverWallet(walletId);
      res.json({ success: true, data: result.state, metrics: result.metrics });
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  // Snapshots
  static async createSnapshot(req: Request, res: Response) {
    try {
      const { walletId } = req.params;
      let state = await WalletCommandService.getCurrentState(walletId);
      
      // Resilient optimization: if projection is missing but events exist, derive it internally to capture snapshot!
      if (!state) {
        try {
          const recovered = await RecoveryService.recoverWallet(walletId);
          state = recovered.state;
        } catch (e) {
          return res.status(404).json({ error: 'Cannot find or reconstruct state for this wallet to snapshot.' });
        }
      }

      await SnapshotService.createSnapshot(walletId, state, state.version);
      res.json({ success: true, message: 'Snapshot successfully created', data: state });
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  static async getSnapshot(req: Request, res: Response) {
    try {
      const { walletId } = req.params;
      const snapshot = await SnapshotService.getLatestSnapshot(walletId);
      res.json({ success: true, data: snapshot });
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  }

  // Health
  static async getHealth(req: Request, res: Response) {
    const isRedisUp = await CacheService.checkHealth();
    const { walletId } = req.query;
    
    let isDbUp = false;
    let projCount = 0;
    
    // Wallet specific checks
    let projectionState = null;
    let cachedState = null;
    let snapshotState = null;
    let eventsCount = 0;
    let eventVersion = 0;

    try {
      isDbUp = true;
      if (walletId && typeof walletId === 'string') {
        const p = await prisma.wallet.findUnique({ where: { id: walletId } });
        if (p) {
          projectionState = p;
          projCount = 1;
        }
        
        cachedState = await CacheService.getWalletState(walletId);
        snapshotState = await SnapshotService.getLatestSnapshot(walletId);
        eventsCount = await prisma.event.count({ where: { aggregateId: walletId }});
        
        const lastE = await prisma.event.findFirst({ where: { aggregateId: walletId }, orderBy: { version: 'desc' }});
        if (lastE) eventVersion = lastE.version;
      }
    } catch {}

    let eventStoreHealthy = false;
    try {
      await prisma.event.findFirst();
      eventStoreHealthy = true;
    } catch {}

    res.json({
       success: true,
       data: {
          eventStore: {
             reachable: eventStoreHealthy,
             totalEvents: eventsCount,
             latestVersion: eventVersion
          },
          readModel: {
             exists: !!projectionState,
             balance: projectionState?.balance || 0,
             version: projectionState?.version || 0,
             updatedAt: projectionState?.updatedAt || null
          },
          consistency: {
             latestEventVersion: eventVersion,
             latestProjectionVersion: projectionState?.version || 0,
             isExactMatch: (projectionState?.version || 0) === eventVersion && eventVersion > 0
          },
          cache: {
             available: isRedisUp,
             populated: !!cachedState,
             mode: 'Demo In-Memory Mode'
          },
          snapshot: {
             exists: !!snapshotState,
             version: snapshotState?.lastVersion || 0,
             timestamp: snapshotState ? (snapshotState as any).createdAt || new Date().toISOString() : null
          }
       }
    });
  }
}
