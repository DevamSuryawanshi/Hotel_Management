import React from 'react';
import { Clock, Calendar, BedDouble, MapPin } from 'lucide-react';
import { diffDaysISO, formatDisplayDate, formatINR } from '../services/dateUtils';
import { StatusBadge } from './StatusBadge';

export function formatCountdown(msRemaining) {
  if (msRemaining === null || msRemaining === undefined) return '00:00';
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function BookingSummary({ booking, hotel, room, msRemaining }) {
  if (!booking) return null;
  const nights = Math.max(1, diffDaysISO(booking.checkInDate, booking.checkOutDate));
  const showTimer =
    ['RESERVED', 'GUESTS_ADDED', 'PAYMENT_PENDING'].includes(booking.status) &&
    booking.holdExpiresAt;

  const isLowTime = msRemaining !== null && msRemaining < 120_000;

  return (
    <aside
      aria-label="Sticky booking summary"
      className="card-surface p-5 space-y-4 lg:sticky lg:top-28"
    >
      <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-muted">
            {booking.id}
          </p>
          <h2 className="text-lg font-serif font-semibold text-ink mt-0.5">
            {hotel?.name || 'Selected Hotel'}
          </h2>
          {hotel?.city && (
            <p className="inline-flex items-center gap-1 text-xs text-slate-muted">
              <MapPin className="w-3 h-3 text-terracotta" />
              {hotel.city}
            </p>
          )}
        </div>
        <StatusBadge status={booking.status} />
      </div>

      {/* Live 15-Minute Hold Timer */}
      {showTimer && (
        <div
          aria-live="polite"
          className={`p-3 rounded border flex items-center justify-between ${
            isLowTime
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-medium">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Room Hold Expires In</span>
          </div>
          <span className="font-mono text-base font-bold tracking-tight">
            {formatCountdown(msRemaining)}
          </span>
        </div>
      )}

      {/* Stay Details */}
      <div className="space-y-2.5 text-xs">
        <div className="flex items-start justify-between gap-2">
          <span className="text-slate-muted inline-flex items-center gap-1.5">
            <BedDouble className="w-3.5 h-3.5" />
            Room Type
          </span>
          <span className="font-medium text-ink text-right">
            {room?.type || 'Room'} × {booking.roomsCount}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <span className="text-slate-muted inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Check-in
          </span>
          <span className="font-mono text-ink">
            {formatDisplayDate(booking.checkInDate)}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <span className="text-slate-muted inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Check-out
          </span>
          <span className="font-mono text-ink">
            {formatDisplayDate(booking.checkOutDate)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-slate-muted">Duration</span>
          <span className="font-mono text-ink">
            {nights} night{nights > 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Itemized Pricing */}
      <div className="pt-3 border-t border-hairline space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-muted">
            Dynamic Room Tariff ({nights} nt × {booking.roomsCount} rm)
          </span>
          <span className="font-mono text-ink">{formatINR(booking.baseTotal)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-muted">
            Indian Hospitality GST ({Math.round((booking.gstRate || 0.12) * 100)}%)
          </span>
          <span className="font-mono text-ink">{formatINR(booking.taxes)}</span>
        </div>
        <div className="pt-2 border-t border-hairline flex items-baseline justify-between">
          <span className="text-sm font-semibold text-ink">Total Payable</span>
          <span className="font-mono text-xl font-bold text-forest">
            {formatINR(booking.amount)}
          </span>
        </div>
      </div>

      {booking.guests && booking.guests.length > 0 && (
        <div className="pt-3 border-t border-hairline">
          <p className="text-[11px] uppercase tracking-wider text-slate-muted font-semibold mb-1.5">
            Registered Guests ({booking.guests.length})
          </p>
          <ul className="space-y-1 text-xs text-ink">
            {booking.guests.map((g) => (
              <li key={g.name} className="flex justify-between">
                <span>{g.name}</span>
                <span className="text-slate-muted font-mono">{g.age}y</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
