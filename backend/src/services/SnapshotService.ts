import prisma from '../prisma';
import { WalletState } from '../domain/wallet/reducers';

export class SnapshotService {
  static async createSnapshot(walletId: string, state: WalletState, lastVersion: number): Promise<void> {
    await prisma.snapshot.upsert({
      where: {
        aggregateId_aggregateType: {
          aggregateId: walletId,
          aggregateType: 'WALLET'
        }
      },
      update: {
        lastVersion,
        state: JSON.stringify(state)
      },
      create: {
        aggregateId: walletId,
        aggregateType: 'WALLET',
        lastVersion,
        state: JSON.stringify(state)
      }
    });
  }

  static async getLatestSnapshot(walletId: string): Promise<{ state: WalletState, lastVersion: number, createdAt: Date } | null> {
    const snap = await prisma.snapshot.findUnique({
      where: {
        aggregateId_aggregateType: {
          aggregateId: walletId,
          aggregateType: 'WALLET'
        }
      }
    });

    if (!snap) return null;
    return {
      state: JSON.parse(snap.state) as WalletState,
      lastVersion: snap.lastVersion,
      createdAt: snap.createdAt
    };
  }
}
