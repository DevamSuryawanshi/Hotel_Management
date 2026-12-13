import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, Lock, Users, AlertCircle } from 'lucide-react';
import { formatDisplayDate, formatINR } from '../services/dateUtils';

export function RoomCard({
  room,
  roomsRequested,
  onReserve,
  onSimulateConcurrency,
  reservingRoomId,
}) {
  const [showPricing, setShowPricing] = useState(false);
  const isReservingThis = reservingRoomId === room.id;
  const anyReserving = Boolean(reservingRoomId);

  return (
    <article className="card-surface p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-serif font-semibold text-ink">{room.type}</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-alabaster border border-hairline text-xs text-slate-muted">
              <Users className="w-3 h-3" />
              Up to {room.capacity} guests
            </span>
            {room.availableForStay ? (
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200">
                {room.minAvailableUnits} unit{room.minAvailableUnits === 1 ? '' : 's'} left
              </span>
            ) : (
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-300">
                Not available
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {room.amenities.map((a) => (
              <span
                key={a}
                className="px-2 py-0.5 rounded bg-alabaster border border-hairline text-xs text-slate-muted"
              >
                {a}
              </span>
            ))}
          </div>

          <p className="text-xs text-slate-muted font-mono">
            Base Tariff: {formatINR(room.basePrice)} / night · Total Inventory: {room.totalCount} rooms
          </p>
        </div>

        <div className="md:text-right flex flex-col md:items-end justify-between gap-3 shrink-0">
          {room.availableForStay ? (
            <div>
              <p className="text-xs text-slate-muted">Dynamic Avg. Nightly</p>
              <p className="font-mono text-2xl font-semibold text-ink">
                {formatINR(room.avgNightlyPrice)}
              </p>
              <p className="font-mono text-xs text-slate-muted">
                Stay total ({roomsRequested} rm × {room.nightsCount} nt):{' '}
                <strong className="text-ink">{formatINR(room.totalStayPrice)}</strong>
              </p>
            </div>
          ) : (
            <div>
              <p className="font-mono text-lg font-semibold text-slate-muted">
                Not available
              </p>
              <p className="text-xs text-slate-muted">
                Sold out or closed for selected dates ({roomsRequested} room{roomsRequested > 1 ? 's' : ''})
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPricing((v) => !v)}
              aria-expanded={showPricing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-hairline bg-alabaster text-xs font-medium text-forest hover:bg-surface transition-ui"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>View Dynamic Price Calculation</span>
              {showPricing ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={!room.availableForStay || anyReserving}
              onClick={() => onReserve(room)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover disabled:opacity-50 disabled:cursor-not-allowed transition-ui"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {isReservingThis
                  ? 'Locking Inventory...'
                  : room.availableForStay
                  ? 'Reserve Room'
                  : 'Unavailable'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Assignment 2 Dynamic Pricing Formula Breakdown */}
      {showPricing && (
        <div className="p-4 rounded border border-hairline bg-alabaster space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-forest uppercase tracking-wider">
                Assignment 2 Decorator / Strategy Pricing Formula
              </p>
              <p className="font-mono text-xs text-ink mt-0.5">
                Price = BasePrice × s_d (surge) × o_d (1.2 if &gt;80% booked) × u_d (1.15 if &le;7 days) × h_d (1.5 holiday)
              </p>
            </div>
            {room.availableForStay && onSimulateConcurrency && (
              <button
                type="button"
                disabled={anyReserving}
                onClick={() => onSimulateConcurrency(room)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-surface text-[11px] font-medium text-terracotta hover:bg-rose-50 transition-ui"
              >
                <AlertCircle className="w-3 h-3" />
                Simulate Concurrent Room Lock
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-hairline text-slate-muted">
                  <th className="py-1.5 pr-3">Night</th>
                  <th className="py-1.5 pr-3">Avail</th>
                  <th className="py-1.5 pr-3">Base</th>
                  <th className="py-1.5 pr-3">s_d</th>
                  <th className="py-1.5 pr-3">o_d</th>
                  <th className="py-1.5 pr-3">u_d</th>
                  <th className="py-1.5 pr-3">h_d</th>
                  <th className="py-1.5 text-right">Final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {room.nightlyBreakdown.map((n) => (
                  <tr key={n.date}>
                    <td className="py-1.5 pr-3 text-ink">{formatDisplayDate(n.date)}</td>
                    <td className="py-1.5 pr-3">
                      {n.closed ? (
                        <span className="text-rose-800">Closed</span>
                      ) : (
                        <span>
                          {n.available}/{n.totalCount} ({n.pricing.bookedRatio}%)
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 pr-3">{formatINR(n.pricing.basePrice)}</td>
                    <td className="py-1.5 pr-3">×{n.pricing.s_d}</td>
                    <td className="py-1.5 pr-3">
                      ×{n.pricing.o_d}
                      {n.pricing.o_d > 1 && <span className="text-terracotta">*</span>}
                    </td>
                    <td className="py-1.5 pr-3">
                      ×{n.pricing.u_d}
                      {n.pricing.u_d > 1 && <span className="text-terracotta">*</span>}
                    </td>
                    <td className="py-1.5 pr-3">
                      ×{n.pricing.h_d}
                      {n.pricing.h_d > 1 && <span className="text-terracotta">*</span>}
                    </td>
                    <td className="py-1.5 text-right font-semibold text-ink">
                      {formatINR(n.pricing.finalPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </article>
  );
}
