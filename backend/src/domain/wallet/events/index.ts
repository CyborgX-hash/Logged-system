export enum WalletEventType {
  WalletCreated = 'WalletCreated',
  MoneyDeposited = 'MoneyDeposited',
  MoneyWithdrawn = 'MoneyWithdrawn'
}

export interface WalletCreatedPayload {
  userName: string;
}

export interface MoneyDepositedPayload {
  amount: number;
}

export interface MoneyWithdrawnPayload {
  amount: number;
}

export interface DomainEvent {
  aggregateId: string;
  aggregateType: string;
  eventType: string;
  version: number;
  payload: any;
  timestamp: Date;
}
