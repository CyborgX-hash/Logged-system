import prisma from '../prisma';
import { WalletState } from '../domain/wallet/reducers';

export class WalletProjectionService {
  static async updateProjection(state: WalletState): Promise<void> {
    await prisma.wallet.upsert({
      where: { id: state.id },
      update: {
        balance: state.balance,
        version: state.version,
        userName: state.userName,
        status: state.status
      },
      create: {
        id: state.id,
        balance: state.balance,
        version: state.version,
        userName: state.userName,
        status: state.status
      }
    });
  }

  static async getProjection(id: string): Promise<WalletState | null> {
    const wallet = await prisma.wallet.findUnique({
      where: { id }
    });
    return wallet ? wallet as unknown as WalletState : null;
  }

  static async getAllProjections(): Promise<WalletState[]> {
    const wallets = await prisma.wallet.findMany();
    return wallets as unknown as WalletState[];
  }
}
