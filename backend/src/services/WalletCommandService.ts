import { v4 as uuidv4 } from 'uuid';
import { EventStoreService } from './EventStoreService';
import { WalletProjectionService } from './WalletProjectionService';
import { CacheService } from './CacheService';
import { applyWalletEvent, WalletState } from '../domain/wallet/reducers';
import { WalletEventType } from '../domain/wallet/events';

export class WalletCommandService {
  
  static async createWallet(userName: string): Promise<WalletState> {
    const walletId = uuidv4();
    const version = 1;
    
    // 1. Append to Event Store (Source of Truth)
    const event = await EventStoreService.appendEvent(
      walletId,
      'WALLET',
      WalletEventType.WalletCreated,
      version,
      { userName }
    );

    // 2. Derive new state
    const newState = applyWalletEvent(null, event);

    // 3. Update Projection (Read Model)
    await WalletProjectionService.updateProjection(newState);

    // 4. Update Cache (Speed Layer)
    await CacheService.setWalletState(walletId, newState);

    return newState;
  }

  static async deposit(walletId: string, amount: number): Promise<WalletState> {
    if (amount <= 0) throw new Error("Deposit amount must be positive");

    const currentState = await this.getCurrentState(walletId);
    if (!currentState) throw new Error("Wallet not found");

    const newVersion = currentState.version + 1;

    const event = await EventStoreService.appendEvent(
      walletId,
      'WALLET',
      WalletEventType.MoneyDeposited,
      newVersion,
      { amount }
    );

    const newState = applyWalletEvent(currentState, event);
    await WalletProjectionService.updateProjection(newState);
    await CacheService.setWalletState(walletId, newState);

    return newState;
  }

  static async withdraw(walletId: string, amount: number): Promise<WalletState> {
    if (amount <= 0) throw new Error("Withdraw amount must be positive");

    const currentState = await this.getCurrentState(walletId);
    if (!currentState) throw new Error("Wallet not found");

    if (currentState.balance < amount) {
      throw new Error("Insufficient balance");
    }

    const newVersion = currentState.version + 1;

    const event = await EventStoreService.appendEvent(
      walletId,
      'WALLET',
      WalletEventType.MoneyWithdrawn,
      newVersion,
      { amount }
    );

    const newState = applyWalletEvent(currentState, event);
    await WalletProjectionService.updateProjection(newState);
    await CacheService.setWalletState(walletId, newState);

    return newState;
  }

  static async getCurrentState(walletId: string): Promise<WalletState | null> {
    // 1. Check cache
    const cached = await CacheService.getWalletState(walletId);
    if (cached) return cached;

    // 2. Check read model
    const projection = await WalletProjectionService.getProjection(walletId);
    if (projection) {
       await CacheService.setWalletState(walletId, projection);
       return projection;
    }

    return null;
  }
}
