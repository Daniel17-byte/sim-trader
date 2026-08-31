'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { calculatePnl } from '@/lib/trading';

export default function PositionsPanel() {
  const { positions, currentPrice, closePosition, updatePosition } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [editSl, setEditSl] = useState('');
  const [editTp, setEditTp] = useState('');
  const totalUnits = positions.reduce((sum, pos) => sum + pos.units, 0);

  if (positions.length === 0) {
    return (
      <div className="bg-gray-900 rounded-xl p-4">
        <h2 className="text-white font-bold text-lg mb-2">Poziții deschise</h2>
        <p className="text-gray-500 text-sm">Nicio poziție deschisă</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 rounded-xl p-4">
      <h2 className="text-white font-bold text-lg mb-3">
        Poziții deschise ({positions.length}) · Total unități: {totalUnits}
      </h2>
      <div className="space-y-3">
        {positions.map((pos) => {
          const pnl = calculatePnl(pos, currentPrice);
          const pnlPct = (pnl / pos.margin) * 100;
          const isEditing = editing === pos.id;

          return (
            <div key={pos.id} className="bg-gray-800 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded ${
                      pos.side === 'long'
                        ? 'bg-green-900 text-green-300'
                        : 'bg-red-900 text-red-300'
                    }`}
                  >
                    {pos.side.toUpperCase()} {pos.leverage}x
                  </span>
                </div>
                <button
                  onClick={() => closePosition(pos.id)}
                  className="text-xs bg-gray-700 hover:bg-red-800 text-gray-300 hover:text-white px-3 py-1 rounded transition-colors"
                >
                  Închide
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-gray-400">Entry: </span>
                  <span className="text-white font-semibold">{pos.entryPrice}</span>
                </div>
                <div>
                  <span className="text-gray-400">Curent: </span>
                  <span className="text-yellow-400 font-semibold">{currentPrice}</span>
                </div>
                <div>
                  <span className="text-gray-400">Unități: </span>
                  <span className="text-white">{pos.units}</span>
                </div>
                <div>
                  <span className="text-gray-400">Valoare: </span>
                  <span className="text-white">${pos.size.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-400">SL: </span>
                  <span className="text-red-300">{pos.stopLoss ?? '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400">TP: </span>
                  <span className="text-green-300">{pos.takeProfit ?? '—'}</span>
                </div>
              </div>

              {/* PnL bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">PnL</span>
                  <span className={pnl >= 0 ? 'text-green-400 font-bold' : 'text-red-400 font-bold'}>
                    {pnl >= 0 ? '+' : ''}
                    {pnl.toFixed(2)} ({pnlPct.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${pnl >= 0 ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(Math.abs(pnlPct), 100)}%` }}
                  />
                </div>
              </div>

              {/* Edit SL/TP */}
              {!isEditing ? (
                <button
                  onClick={() => {
                    setEditing(pos.id);
                    setEditSl(pos.stopLoss?.toString() ?? '');
                    setEditTp(pos.takeProfit?.toString() ?? '');
                  }}
                  className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                >
                  ✏️ Editează SL/TP
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={editSl}
                      onChange={(e) => setEditSl(e.target.value)}
                      placeholder="Stop Loss"
                      className="bg-gray-700 text-white text-xs rounded px-2 py-1 border border-gray-600 focus:border-red-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      value={editTp}
                      onChange={(e) => setEditTp(e.target.value)}
                      placeholder="Take Profit"
                      className="bg-gray-700 text-white text-xs rounded px-2 py-1 border border-gray-600 focus:border-green-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        updatePosition(
                          pos.id,
                          editSl ? parseFloat(editSl) : null,
                          editTp ? parseFloat(editTp) : null
                        );
                        setEditing(null);
                      }}
                      className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded transition-colors"
                    >
                      Salvează
                    </button>
                    <button
                      onClick={() => setEditing(null)}
                      className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1 rounded transition-colors"
                    >
                      Anulează
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
