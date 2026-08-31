'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';

export default function TradeForm() {
  const { balance, currentPrice, openPosition, placeStopOrder, availableBalance, unrealizedPnl } = useStore();
  const [units, setUnits] = useState('25');
  const [entryPrice, setEntryPrice] = useState('');
  const [sl, setSl] = useState('');
  const [tp, setTp] = useState('');
  const [isStopOrder, setIsStopOrder] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const u = parseFloat(units || '0');
  const p = entryPrice ? parseFloat(entryPrice) : currentPrice;
  const notional = u * p;
  const requiredMargin = notional / 5;
  const avail = availableBalance();
  const upnl = unrealizedPnl();
  const canAfford = requiredMargin <= avail && u > 0;
  const canPlaceOrder = u > 0;

  const flash = (text: string, ok: boolean) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 2500);
  };

  const handleOpen = (side: 'long' | 'short') => {
    const numUnits = parseFloat(units);
    const entry = entryPrice ? parseFloat(entryPrice) : currentPrice;
    const stopLoss = sl ? parseFloat(sl) : null;
    const takeProfit = tp ? parseFloat(tp) : null;

    if (isNaN(numUnits) || numUnits <= 0) return flash('Număr de unități invalid', false);

    if (side === 'long') {
      if (stopLoss !== null && stopLoss >= entry)
        return flash('SL trebuie să fie sub prețul de intrare', false);
      if (takeProfit !== null && takeProfit <= entry)
        return flash('TP trebuie să fie peste prețul de intrare', false);
    } else {
      if (stopLoss !== null && stopLoss <= entry)
        return flash('SL trebuie să fie peste prețul de intrare (short)', false);
      if (takeProfit !== null && takeProfit >= entry)
        return flash('TP trebuie să fie sub prețul de intrare (short)', false);
    }

    if (isStopOrder) {
      // Plasez un stop order (NU cere fonduri în avans)
      const result = placeStopOrder(side, numUnits, entry, stopLoss, takeProfit);
      if (result.ok) {
        flash(`⏳ Stop order ${side.toUpperCase()} plasat la ${entry}`, true);
        setUnits('25');
        setEntryPrice('');
        setSl('');
        setTp('');
      } else {
        flash(result.error ?? 'Eroare', false);
      }
    } else {
      // Trade normal (CERE fonduri)
      const result = openPosition(side, numUnits, stopLoss, takeProfit, entryPrice ? entry : undefined);
      if (result.ok) {
        flash(`${numUnits} unități ${side.toUpperCase()} deschise la ${entry}`, true);
        setUnits('25');
        setEntryPrice('');
        setSl('');
        setTp('');
      } else {
        flash(result.error ?? 'Eroare', false);
      }
    }
  };

  return (
    <div className="bg-gray-900 rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-bold text-lg">Deschide poziție</h2>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition">
          <input
            type="checkbox"
            checked={isStopOrder}
            onChange={(e) => setIsStopOrder(e.target.checked)}
            className="w-4 h-4 rounded border-gray-600 bg-gray-800 accent-blue-500"
          />
          {isStopOrder ? '⏳ Stop Order' : '📊 Trade Normal'}
        </label>
      </div>

      {/* ...existing code... */}
      <div className="bg-gray-800 rounded-lg p-3 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Balanță liberă</span>
          <span className="text-white font-semibold">${balance.toFixed(2)}</span>
        </div>
        {upnl !== 0 && (
          <div className="flex justify-between">
            <span className="text-gray-400">PnL nerealizat</span>
            <span className={upnl >= 0 ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'}>
              {upnl >= 0 ? '+' : ''}{upnl.toFixed(2)}
            </span>
          </div>
        )}
        <div className="flex justify-between border-t border-gray-700 pt-1">
          <span className="text-gray-300 font-medium">Disponibil pt. tranzacționare</span>
          <span className="text-yellow-400 font-bold">${avail.toFixed(2)}</span>
        </div>
      </div>

      <div className="text-xs text-gray-500 text-center">
        Preț curent: <span className="text-yellow-400 font-bold">{currentPrice}</span>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-gray-400 text-sm">Număr unități</label>
          <input
            type="number"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
            className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 mt-1 border border-gray-700 focus:border-blue-500 focus:outline-none"
            min="0.01"
            step="0.01"
          />
          <div className="mt-1 space-y-0.5">
            <div className="text-xs text-gray-500">
              Valoare totală: <span className="text-gray-300">${notional.toFixed(2)}</span>
              <span className="text-gray-600"> (5x leverage)</span>
            </div>
            <div className={`text-xs ${canAfford || u <= 0 ? 'text-gray-500' : 'text-red-400'}`}>
              Marjă necesară:{' '}
              <span className={canAfford || u <= 0 ? 'text-gray-300' : 'text-red-400'}>
                ${requiredMargin.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div>
          <label className="text-gray-400 text-sm">Preț de intrare (opțional)</label>
          <input
            type="number"
            value={entryPrice}
            onChange={(e) => setEntryPrice(e.target.value)}
            placeholder={`ex. ${currentPrice}`}
            className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 mt-1 border border-gray-700 focus:border-yellow-500 focus:outline-none"
            step="0.01"
          />
          <div className="text-xs text-gray-500 mt-1">
            {entryPrice ? `Deschide la ${parseFloat(entryPrice).toFixed(2)}` : `Preț curent: ${currentPrice}`}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-gray-400 text-sm">Stop Loss</label>
            <input
              type="number"
              value={sl}
              onChange={(e) => setSl(e.target.value)}
              placeholder={`ex. ${(currentPrice * 0.95).toFixed(2)}`}
              className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 mt-1 border border-gray-700 focus:border-red-500 focus:outline-none"
              step="0.01"
            />
          </div>
          <div>
            <label className="text-gray-400 text-sm">Take Profit</label>
            <input
              type="number"
              value={tp}
              onChange={(e) => setTp(e.target.value)}
              placeholder={`ex. ${(currentPrice * 1.05).toFixed(2)}`}
              className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 mt-1 border border-gray-700 focus:border-green-500 focus:outline-none"
              step="0.01"
            />
          </div>
        </div>
      </div>

      {msg && (
        <div className={`text-sm rounded-lg px-3 py-2 ${msg.ok ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => handleOpen('long')}
          disabled={isStopOrder ? !canPlaceOrder : !canAfford}
          className={`text-white font-bold py-3 rounded-lg transition-colors ${
            isStopOrder
              ? 'bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          {isStopOrder ? '⏳ LONG' : '📈 LONG'}
        </button>
        <button
          onClick={() => handleOpen('short')}
          disabled={isStopOrder ? !canPlaceOrder : !canAfford}
          className={`text-white font-bold py-3 rounded-lg transition-colors ${
            isStopOrder
              ? 'bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          {isStopOrder ? '⏳ SHORT' : '📉 SHORT'}
        </button>
      </div>
    </div>
  );
}
