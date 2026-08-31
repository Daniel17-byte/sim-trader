'use client';
import { useRef, useCallback } from 'react';
import { useStore } from '@/lib/store';
import { calculatePnl } from '@/lib/trading';

const MIN_PRICE = 0;
const MAX_PRICE = 500;

export default function PriceSlider() {
  const { currentPrice, setPrice, positions } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);

  const priceToPercent = (p: number) =>
    ((p - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100;

  const xToPrice = useCallback((clientX: number): number => {
    const track = trackRef.current;
    if (!track) return currentPrice;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    return Math.round(ratio * (MAX_PRICE - MIN_PRICE) + MIN_PRICE);
  }, [currentPrice]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const move = (ev: MouseEvent) => setPrice(xToPrice(ev.clientX));
      const up = () => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      setPrice(xToPrice(e.clientX));
    },
    [xToPrice, setPrice]
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      const move = (ev: TouchEvent) => {
        if (ev.touches[0]) setPrice(xToPrice(ev.touches[0].clientX));
      };
      const end = () => {
        window.removeEventListener('touchmove', move);
        window.removeEventListener('touchend', end);
      };
      window.addEventListener('touchmove', move);
      window.addEventListener('touchend', end);
    },
    [xToPrice, setPrice]
  );

  const handleTrackClick = useCallback(
    (e: React.MouseEvent) => setPrice(xToPrice(e.clientX)),
    [xToPrice, setPrice]
  );

  const adjustPrice = useCallback(
    (delta: number) => setPrice(Math.min(Math.max(currentPrice + delta, MIN_PRICE), MAX_PRICE)),
    [currentPrice, setPrice]
  );

  const thumbLeft = priceToPercent(currentPrice);

  return (
    <div className="bg-gray-900 rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-bold text-lg">Preț manual</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => adjustPrice(-1)}
            className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 text-white font-bold transition-colors"
            aria-label="Scade prețul"
          >
            −
          </button>
          <div className="text-2xl font-bold text-yellow-400 min-w-20 text-center">{currentPrice}</div>
          <button
            onClick={() => adjustPrice(1)}
            className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 text-white font-bold transition-colors"
            aria-label="Crește prețul"
          >
            +
          </button>
        </div>
      </div>

      {/* Track */}
      <div className="relative pt-4 pb-6 select-none">
        <div
          ref={trackRef}
          className="relative h-3 bg-gray-700 rounded-full cursor-pointer"
          onClick={handleTrackClick}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          {/* Fill */}
          <div
            className="absolute left-0 top-0 h-full bg-blue-600 rounded-full pointer-events-none"
            style={{ width: `${thumbLeft}%` }}
          />

          {/* SL / TP markers for positions */}
          {positions.map((pos) => {
            const pnl = calculatePnl(pos, currentPrice);
            const color = pos.side === 'long' ? '#10b981' : '#ef4444';
            return (
              <span key={`entry-${pos.id}`}>
                {/* Entry marker */}
                <span
                  className="absolute top-1/2 -translate-y-1/2 w-2 h-5 rounded-sm pointer-events-none"
                  style={{
                    left: `calc(${priceToPercent(pos.entryPrice)}% - 4px)`,
                    backgroundColor: color,
                    opacity: 0.9,
                  }}
                  title={`Entry ${pos.side} @ ${pos.entryPrice}`}
                />
                {/* SL marker */}
                {pos.stopLoss !== null && (
                  <span
                    className="absolute -bottom-5 text-xs font-bold text-red-400 pointer-events-none"
                    style={{ left: `calc(${priceToPercent(pos.stopLoss)}% - 8px)` }}
                  >
                    SL
                  </span>
                )}
                {/* TP marker */}
                {pos.takeProfit !== null && (
                  <span
                    className="absolute -bottom-5 text-xs font-bold text-green-400 pointer-events-none"
                    style={{ left: `calc(${priceToPercent(pos.takeProfit)}% - 8px)` }}
                  >
                    TP
                  </span>
                )}
              </span>
            );
          })}

          {/* Thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-yellow-400 rounded-full shadow-lg border-2 border-yellow-300 cursor-grab active:cursor-grabbing pointer-events-none"
            style={{ left: `calc(${thumbLeft}% - 12px)` }}
          />
        </div>

        {/* Scale labels */}
        <div className="flex justify-between text-xs text-gray-500 mt-6">
          {[0, 100, 200, 300, 400, 500].map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
      </div>

      <p className="text-xs text-gray-500 text-center">
        Trage sau apasă pe axă pentru a muta prețul
      </p>
    </div>
  );
}
