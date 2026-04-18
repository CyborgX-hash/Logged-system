import { DomainEvent, WalletEventType, WalletCreatedPayload, MoneyDepositedPayload, MoneyWithdrawnPayload } from '../events';

export interface WalletState {
  id: string;
  userName: string;
  balance: number;
  version: number;
  status: string;
}

export const applyWalletEvent = (state: WalletState | null, event: DomainEvent): WalletState => {
  if (!state && event.eventType !== WalletEventType.WalletCreated) {
    throw new Error('Wallet must follow WalletCreated as first event');
  }

  const baseState = state || {
    id: event.aggregateId,
    userName: '',
    balance: 0,
    version: 0,
    status: 'ACTIVE'
  };

  const newState = { ...baseState, version: event.version };

  switch (event.eventType) {
    case WalletEventType.WalletCreated:
      const createdPayload = event.payload as WalletCreatedPayload;
      newState.userName = createdPayload.userName;
      newState.balance = 0;
      break;
    case WalletEventType.MoneyDeposited:
      const depositPayload = event.payload as MoneyDepositedPayload;
      newState.balance += depositPayload.amount;
      break;
    case WalletEventType.MoneyWithdrawn:
      const withdrawPayload = event.payload as MoneyWithdrawnPayload;
      // In strict domain, check for negative balance, but let's assume events are valid since Commands check!
      newState.balance -= withdrawPayload.amount;
      break;
  }

  return newState;
};

export const rebuildWalletState = (events: DomainEvent[], initialState: WalletState | null = null): WalletState | null => {
  if (events.length === 0) return initialState;
  
  return events.reduce((currentState, event) => {
    return applyWalletEvent(currentState, event);
  }, initialState);
};
