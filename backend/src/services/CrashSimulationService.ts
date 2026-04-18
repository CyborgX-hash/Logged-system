import prisma from '../prisma';
import { CacheService } from './CacheService';

export class CrashSimulationService {
  static async wipeReadModel() {
    await prisma.wallet.deleteMany();
    // Do NOT delete event store!
  }

  static async wipeCache() {
    await CacheService.clearCache();
  }

  static async wipeFullDerivedState() {
    await this.wipeReadModel();
    await this.wipeCache();
  }

  static async resetAllDemoData() {
    // Full reset for demo restart
    await CacheService.clearCache();
    await prisma.recoveryLog.deleteMany();
    await prisma.snapshot.deleteMany();
    await prisma.event.deleteMany();
    await prisma.wallet.deleteMany();
  }
}
