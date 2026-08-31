import { Position } from './types';

export function calculatePnl(position: Position, currentPrice: number): number {
  // PnL = diferența de preț * număr unități
  const priceChange = currentPrice - position.entryPrice;
  if (position.side === 'long') {
    return priceChange * position.units;
  } else {
    return -priceChange * position.units;
  }
}

export function checkTriggers(
  position: Position,
  currentPrice: number
): 'stop_loss' | 'take_profit' | 'liquidation' | null {
  const pnl = calculatePnl(position, currentPrice);
  if (pnl <= -position.margin) return 'liquidation';

  if (position.stopLoss !== null) {
    if (position.side === 'long' && currentPrice <= position.stopLoss) return 'stop_loss';
    if (position.side === 'short' && currentPrice >= position.stopLoss) return 'stop_loss';
  }
  if (position.takeProfit !== null) {
    if (position.side === 'long' && currentPrice >= position.takeProfit) return 'take_profit';
    if (position.side === 'short' && currentPrice <= position.takeProfit) return 'take_profit';
  }
  return null;
}
