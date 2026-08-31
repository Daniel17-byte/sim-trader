'use client';
import { useEffect, useRef } from 'react';
import PriceSlider from '@/components/PriceSlider';
import TradeForm from '@/components/TradeForm';
import PositionsPanel from '@/components/PositionsPanel';
import TradeHistory from '@/components/TradeHistory';
import { useStore } from '@/lib/store';
import type { PendingOrder } from '@/lib/types';
import type { Position } from '@/lib/types';

export default function Home() {
  const { balance, currentPrice, positions, pendingOrders, resetAll, unrealizedPnl, availableBalance, cancelPendingOrder, seedPendingOrders, seedPositions } = useStore();
  const seedOrdersRef = useRef<PendingOrder[]>([]);
  const seedPositionsRef = useRef<Position[]>([]);
  const upnl = unrealizedPnl();
  const avail = availableBalance();
  const totalPnl = useStore((s) =>
    s.closedTrades.reduce((acc, t) => acc + t.pnl, 0)
  );
  const orderedPendingOrders = [...pendingOrders].sort((a, b) => a.triggerPrice - b.triggerPrice);

  useEffect(() => {
    let cancelled = false;

    const loadSeedOrders = async () => {
      try {
        const response = await fetch('/stop-orders.txt');
        if (!response.ok) return;

        const text = await response.text();
        const positionsToSeed: Position[] = [];
        const orders: PendingOrder[] = [];

        text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith('#'))
          .forEach((line, index) => {
            const [sideRaw, triggerRaw, unitsRaw, stopLossRaw = '', takeProfitRaw = ''] = line
              .split(',')
              .map((part) => part.trim());

            const side: PendingOrder['side'] = sideRaw === 'short' ? 'short' : 'long';
            const triggerPrice = Number(triggerRaw);
            const units = Number(unitsRaw);
            const stopLoss = stopLossRaw ? Number(stopLossRaw) : null;
            const takeProfit = takeProfitRaw ? Number(takeProfitRaw) : null;

            if (!Number.isFinite(triggerPrice) || !Number.isFinite(units)) return;

            if (triggerPrice === 73.57 && units === 100) {
              const size = triggerPrice * units;
              const margin = size / 5;
              positionsToSeed.push({
                id: `seed-position-${index}`,
                side,
                entryPrice: triggerPrice,
                units,
                size,
                margin,
                leverage: 5,
                stopLoss,
                takeProfit,
                openedAt: Date.now(),
              });
              return;
            }

            orders.push({
              id: `seed-${index}-${triggerPrice}`,
              side,
              triggerPrice,
              units,
              stopLoss: stopLoss !== null && Number.isFinite(stopLoss) ? stopLoss : null,
              takeProfit: takeProfit !== null && Number.isFinite(takeProfit) ? takeProfit : null,
              createdAt: Date.now(),
            });
          });

        if (!cancelled) {
          seedOrdersRef.current = orders;
          seedPositionsRef.current = positionsToSeed;
          seedPositions(positionsToSeed);
          seedPendingOrders(orders);
        }
      } catch {
        // ignore seed loading errors
      }
    };

    loadSeedOrders();

    return () => {
      cancelled = true;
    };
  }, [seedPendingOrders]);

  const handleReset = () => {
    resetAll();
    if (seedPositionsRef.current.length > 0) {
      seedPositions(seedPositionsRef.current);
    }
    if (seedOrdersRef.current.length > 0) {
      seedPendingOrders(seedOrdersRef.current);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📊</span>
            <h1 className="text-white font-bold text-xl">SimTrader</h1>
            <span className="text-xs bg-blue-900 text-blue-300 px-2 py-0.5 rounded-full">
              5x Leverage
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <span className="text-gray-400">Preț: </span>
              <span className="text-yellow-400 font-bold text-lg">{currentPrice}</span>
            </div>
            <div>
              <span className="text-gray-400">Balanță: </span>
              <span className="text-white font-semibold">${balance.toFixed(2)}</span>
            </div>
            {upnl !== 0 && (
              <div>
                <span className="text-gray-400">PnL nerealizat: </span>
                <span className={upnl >= 0 ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'}>
                  {upnl >= 0 ? '+' : ''}{upnl.toFixed(2)}
                </span>
              </div>
            )}
            <div>
              <span className="text-gray-400">Disponibil: </span>
              <span className="text-yellow-300 font-bold">${avail.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-gray-400">PnL realizat: </span>
              <span className={totalPnl >= 0 ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'}>
                {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Poziții: </span>
              <span className="text-yellow-400 font-semibold">{positions.length}</span>
            </div>
            <button
              onClick={handleReset}
              className="text-xs bg-gray-700 hover:bg-red-800 text-gray-300 hover:text-white px-3 py-1 rounded-lg transition-colors"
            >
              🔄 Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Price slider - full width */}
        <PriceSlider />

       {/* Two columns */}
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
           <TradeForm />
           <PositionsPanel />
         </div>

         {/* Pending Orders */}
          {orderedPendingOrders.length > 0 && (
           <div className="bg-gray-900 rounded-xl p-4 space-y-4">
              <h2 className="text-white font-bold text-lg">⏳ Ordine în Așteptare ({orderedPendingOrders.length})</h2>
             <div className="space-y-2">
                {orderedPendingOrders.map((order) => (
                  <div key={order.id} className="bg-gray-800 rounded-lg p-3 flex items-center justify-between">
                   <div className="flex-1">
                     <span className={`font-semibold ${order.side === 'long' ? 'text-green-400' : 'text-red-400'}`}>
                       {order.side.toUpperCase()}
                     </span>
                     <span className="text-gray-400 ml-2">{order.units} unități @ ${order.triggerPrice}</span>
                     {order.stopLoss && <span className="text-red-400 ml-2">SL: ${order.stopLoss}</span>}
                     {order.takeProfit && <span className="text-green-400 ml-2">TP: ${order.takeProfit}</span>}
                   </div>
                   <button
                     onClick={() => cancelPendingOrder(order.id)}
                     className="text-xs bg-red-900 hover:bg-red-800 text-red-300 px-3 py-1 rounded transition-colors"
                   >
                     ✕ Anulează
                   </button>
                 </div>
               ))}
             </div>
           </div>
         )}

         <TradeHistory />
      </main>
    </div>
  );
}
