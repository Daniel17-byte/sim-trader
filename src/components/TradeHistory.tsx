'use client';
import { useStore } from '@/lib/store';

const reasonLabel: Record<string, string> = {
  manual: 'Manual',
  stop_loss: '🛑 Stop Loss',
  take_profit: '🎯 Take Profit',
  liquidation: '💀 Lichidare',
};

export default function TradeHistory() {
  const { closedTrades } = useStore();
  const sorted = [...closedTrades].reverse();

  if (sorted.length === 0) {
    return (
      <div className="bg-gray-900 rounded-xl p-4">
        <h2 className="text-white font-bold text-lg mb-2">Istoric tranzacții</h2>
        <p className="text-gray-500 text-sm">Nicio tranzacție închisă</p>
      </div>
    );
  }

  const totalPnl = closedTrades.reduce((acc, t) => acc + t.pnl, 0);

  return (
    <div className="bg-gray-900 rounded-xl p-4">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-white font-bold text-lg">Istoric ({sorted.length})</h2>
        <span className={`text-sm font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          Total: {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(2)}
        </span>
      </div>
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {sorted.map((t) => (
          <div
            key={t.id + t.closedAt}
            className="bg-gray-800 rounded-lg p-2 grid grid-cols-4 gap-2 items-center text-xs"
          >
            <span
              className={`font-bold ${t.side === 'long' ? 'text-green-400' : 'text-red-400'}`}
            >
              {t.side.toUpperCase()}
            </span>
            <div className="text-gray-300">
              {t.entryPrice} → {t.closePrice}
            </div>
            <span
              className={`font-bold ${t.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}
            >
              {t.pnl >= 0 ? '+' : ''}
              {t.pnl.toFixed(2)}
            </span>
            <span className="text-gray-500 text-right">{reasonLabel[t.closeReason]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
