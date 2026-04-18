import { WalletState } from '../domain/wallet/reducers';

// Portable Memory Cache replacing Redis for No-Docker environment
const cacheStore = new Map<string, string>();

export class CacheService {
  static async getWalletState(walletId: string): Promise<WalletState | null> {
    const data = cacheStore.get(`wallet:${walletId}`);
    return data ? JSON.parse(data) : null;
  }

  static async setWalletState(walletId: string, state: WalletState): Promise<void> {
    cacheStore.set(`wallet:${walletId}`, JSON.stringify(state));
  }

  static async clearCache(): Promise<void> {
    cacheStore.clear();
  }

  static async checkHealth(): Promise<boolean> {
    return true; // Memory cache is always healthy
  }
}
