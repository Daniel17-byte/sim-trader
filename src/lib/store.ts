import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Position, ClosedTrade, Side, PendingOrder } from './types';
import { calculatePnl, checkTriggers } from './trading';

const LEVERAGE = 5;
const INITIAL_BALANCE = 2500;
const INITIAL_PRICE = 60;

interface TraderState {
  balance: number;
  currentPrice: number;
  positions: Position[];
  closedTrades: ClosedTrade[];
  pendingOrders: PendingOrder[];

  // balanță liberă + PnL nerealizat pozitiv = putere de cumpărare totală
  availableBalance: () => number;
  unrealizedPnl: () => number;

  setPrice: (price: number) => void;
  openPosition: (
    side: Side,
    units: number,
    stopLoss: number | null,
    takeProfit: number | null,
    entryPrice?: number
  ) => { ok: boolean; error?: string };
  placeStopOrder: (
    side: Side,
    units: number,
    triggerPrice: number,
    stopLoss: number | null,
    takeProfit: number | null
  ) => { ok: boolean; error?: string };
  seedPositions: (positions: Position[]) => void;
  seedPendingOrders: (orders: PendingOrder[]) => void;
  cancelPendingOrder: (id: string) => void;
  closePosition: (id: string) => void;
  updatePosition: (id: string, stopLoss: number | null, takeProfit: number | null) => void;
  resetAll: () => void;
}

export const useStore = create<TraderState>((set, get) => ({
  balance: INITIAL_BALANCE,
  currentPrice: INITIAL_PRICE,
  positions: [],
  closedTrades: [],
  pendingOrders: [],

  unrealizedPnl: () => {
    const { positions, currentPrice } = get();
    return positions.reduce((sum, p) => sum + calculatePnl(p, currentPrice), 0);
  },

  // Putere de cumpărare = balanță liberă + PnL nerealizat (dacă e pozitiv)
  availableBalance: () => {
    const { balance } = get();
    const upnl = get().unrealizedPnl();
    return balance + Math.max(0, upnl);
  },

  setPrice: (price: number) => {
    const { positions, balance, closedTrades, pendingOrders } = get();
    const now = Date.now();

    let newBalance = balance;
    let newPositions = [...positions];
    const newClosed = [...closedTrades];
    let newPending = [...pendingOrders];

    // Verific stop loss / take profit pe poziții deschise
    for (const pos of positions) {
      const trigger = checkTriggers(pos, price);
      if (trigger) {
        const pnl = calculatePnl(pos, price);
        const returned = Math.max(0, pos.margin + pnl);
        newBalance += returned;
        newClosed.push({
          ...pos,
          closePrice: price,
          closedAt: now,
          pnl,
          closeReason: trigger,
        });
        newPositions = newPositions.filter((p) => p.id !== pos.id);
      }
    }

    const currentUpnl = newPositions.reduce((sum, pos) => sum + calculatePnl(pos, price), 0);
    let buyingPower = newBalance + Math.max(0, currentUpnl);

    // Verific pending orders
    for (const order of pendingOrders) {
      let shouldExecute = false;

      if (order.side === 'long' && price >= order.triggerPrice) {
        shouldExecute = true;
      } else if (order.side === 'short' && price <= order.triggerPrice) {
        shouldExecute = true;
      }

      if (shouldExecute) {
        // Încerc să execut ordinul
        const size = order.units * order.triggerPrice;
        const margin = size / LEVERAGE;

        if (margin <= buyingPower) {
          // Sunt fonduri suficiente
          const position: Position = {
            id: uuidv4(),
            side: order.side,
            entryPrice: order.triggerPrice,
            units: order.units,
            size,
            margin,
            leverage: LEVERAGE,
            stopLoss: order.stopLoss,
            takeProfit: order.takeProfit,
            openedAt: now,
          };
          newBalance -= margin;
          buyingPower -= margin;
          newPositions.push(position);
        }
        // Șterge ordinul indiferent dacă s-a executat sau nu
        newPending = newPending.filter((o) => o.id !== order.id);
      }
    }

    set({
      currentPrice: price,
      balance: newBalance,
      positions: newPositions,
      closedTrades: newClosed,
      pendingOrders: newPending,
    });
  },

  openPosition: (side, units, stopLoss, takeProfit, entryPrice) => {
    const { balance, currentPrice, availableBalance } = get();
    if (units <= 0) return { ok: false, error: 'Numărul de unități trebuie să fie > 0' };

    const priceToUse = entryPrice ?? currentPrice;
    const size = units * priceToUse;
    const margin = size / LEVERAGE;
    const avail = availableBalance();
    if (margin > avail) return { ok: false, error: `Fonduri insuficiente (necesar: $${margin.toFixed(2)}, disponibil: $${avail.toFixed(2)})` };

    const position: Position = {
      id: uuidv4(),
      side,
      entryPrice: priceToUse,
      units,
      size,
      margin,
      leverage: LEVERAGE,
      stopLoss,
      takeProfit,
      openedAt: Date.now(),
    };

    // Scade marja din balanța liberă; dacă PnL nerealizat acoperă parțial, balanța poate merge sub 0 temporar
    set({
      balance: balance - margin,
      positions: [...get().positions, position],
    });
    return { ok: true };
  },

  placeStopOrder: (side, units, triggerPrice, stopLoss, takeProfit) => {
    if (units <= 0) return { ok: false, error: 'Numărul de unități trebuie să fie > 0' };

    const order: PendingOrder = {
      id: uuidv4(),
      side,
      triggerPrice,
      units,
      stopLoss,
      takeProfit,
      createdAt: Date.now(),
    };

    set({
      pendingOrders: [...get().pendingOrders, order],
    });
    return { ok: true };
  },

  seedPositions: (positions: Position[]) => {
    const seededPositions = positions.map((position) => ({
      ...position,
      id: position.id || uuidv4(),
      openedAt: position.openedAt || Date.now(),
    }));

    const seededMargin = seededPositions.reduce((sum, position) => sum + position.margin, 0);

    set({
      positions: seededPositions,
      balance: INITIAL_BALANCE - seededMargin,
    });
  },

  seedPendingOrders: (orders: PendingOrder[]) => {
    set({
      pendingOrders: orders.map((order) => ({ ...order, id: order.id || uuidv4() })),
    });
  },

  cancelPendingOrder: (id: string) => {
    set((state) => ({
      pendingOrders: state.pendingOrders.filter((o) => o.id !== id),
    }));
  },

  closePosition: (id: string) => {
    const { positions, balance, currentPrice, closedTrades } = get();
    const pos = positions.find((p) => p.id === id);
    if (!pos) return;
    const pnl = calculatePnl(pos, currentPrice);
    const returned = Math.max(0, pos.margin + pnl);
    set({
      balance: balance + returned,
      positions: positions.filter((p) => p.id !== id),
      closedTrades: [
        ...closedTrades,
        { ...pos, closePrice: currentPrice, closedAt: Date.now(), pnl, closeReason: 'manual' },
      ],
    });
  },

  updatePosition: (id, stopLoss, takeProfit) => {
    set((state) => ({
      positions: state.positions.map((p) =>
        p.id === id ? { ...p, stopLoss, takeProfit } : p
      ),
    }));
  },

  resetAll: () =>
    set({
      balance: INITIAL_BALANCE,
      currentPrice: INITIAL_PRICE,
      positions: [],
      closedTrades: [],
      pendingOrders: [],
    }),
}));
