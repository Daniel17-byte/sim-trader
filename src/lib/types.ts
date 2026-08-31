export type Side = 'long' | 'short';

export interface Position {
  id: string;
  side: Side;
  entryPrice: number;
  units: number;      // număr de unități cumpărate
  size: number;       // notional = units * entryPrice
  margin: number;     // collateral = size / leverage
  leverage: number;
  stopLoss: number | null;
  takeProfit: number | null;
  openedAt: number;
}

export interface PendingOrder {
  id: string;
  side: Side;
  triggerPrice: number;  // prețul la care se execută ordinul
  units: number;
  stopLoss: number | null;
  takeProfit: number | null;
  createdAt: number;
}

export interface ClosedTrade extends Position {
  closePrice: number;
  closedAt: number;
  pnl: number;
  closeReason: 'manual' | 'stop_loss' | 'take_profit' | 'liquidation';
}
