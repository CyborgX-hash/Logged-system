import { EventStoreService } from './EventStoreService';
import { SnapshotService } from './SnapshotService';
import { WalletProjectionService } from './WalletProjectionService';
import { CacheService } from './CacheService';
import { applyWalletEvent, rebuildWalletState, WalletState } from '../domain/wallet/reducers';
import prisma from '../prisma';

export class RecoveryService {
  static async recoverWallet(walletId: string): Promise<{ state: WalletState, metrics: any }> {
    const startTime = new Date();
    
    // 1. Try to get snapshot
    const snapshot = await SnapshotService.getLatestSnapshot(walletId);
    const startVersion = snapshot ? snapshot.lastVersion : 0;
    
    // 2. Fetch remaining events
    const events = await EventStoreService.getEvents(walletId, startVersion);
    
    // 3. Rebuild state
    const initialState = snapshot ? snapshot.state : null;
    let finalState = null;
    
    // Safety check if completely empty (no snapshot, no events)
    if (events.length === 0 && !initialState) {
        throw new Error(`No events or snapshot found for wallet ${walletId}. Cannot recover.`);
    }

    finalState = rebuildWalletState(events, initialState);
    
    if (!finalState) {
       throw new Error(`State could not be derived for wallet ${walletId}.`);
    }

    // 4. Repopulate Cache and Read Model
    await WalletProjectionService.updateProjection(finalState);
    await CacheService.setWalletState(walletId, finalState);

    // 5. Compute Exact Parity Diagnostics
    const latestEventRow = await prisma.event.findFirst({ where: { aggregateId: walletId }, orderBy: { version: 'desc' }});
    const latestEventVersion = latestEventRow ? latestEventRow.version : 0;
    
    const isProjectionRestored = (await prisma.wallet.findUnique({ where: { id: walletId } })) !== null;
    const isCacheRepopulated = (await CacheService.getWalletState(walletId)) !== null;
    const isConsistencyVerified = (latestEventVersion === finalState.version);

    const endTime = new Date();
    const durationMs = endTime.getTime() - startTime.getTime();

    const metrics = {
      status: 'success',
      walletId,
      snapshotUsed: !!snapshot,
      snapshotVersion: startVersion,
      totalEventsFound: events.length,
      eventsReplayed: events.length,
      durationMs,
      finalVersion: finalState.version,
      finalBalance: finalState.balance,
      recoveryStartTime: startTime.toISOString(),
      recoveryEndTime: endTime.toISOString(),
      projectionRestored: isProjectionRestored,
      cacheRepopulated: isCacheRepopulated,
      consistencyVerified: isConsistencyVerified
    };

    // 5. Log recovery
    await prisma.recoveryLog.create({
      data: {
        aggregateId: walletId,
        status: 'COMPLETED',
        totalEvents: events.length, // total processed after snapshot
        replayedEvents: events.length,
        startedAt: startTime,
        completedAt: endTime,
        details: JSON.stringify(metrics)
      }
    });

    return { state: finalState, metrics };
  }
}
