import React, { useEffect, useState } from 'react';
import { Calendar, MapPin, Search, BedDouble } from 'lucide-react';
import { addDaysISO, getUpcomingWeekendRange, todayISO } from '../services/dateUtils';

const CITIES = ['ALL', 'Pune', 'Mumbai', 'Jaipur', 'Goa', 'Udaipur'];

export function SearchForm({ filters, onSubmit, loading }) {
  const [city, setCity] = useState(filters.city || 'ALL');
  const [checkInDate, setCheckInDate] = useState(filters.checkInDate);
  const [checkOutDate, setCheckOutDate] = useState(filters.checkOutDate);
  const [roomsCount, setRoomsCount] = useState(filters.roomsCount || 1);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setCity(filters.city || 'ALL');
    setCheckInDate(filters.checkInDate);
    setCheckOutDate(filters.checkOutDate);
    setRoomsCount(filters.roomsCount || 1);
  }, [filters.city, filters.checkInDate, filters.checkOutDate, filters.roomsCount]);

  const today = todayISO();

  const validateAndEmit = (nextIn, nextOut, nextCity = city, nextRooms = roomsCount) => {
    if (nextIn < today) {
      setValidationError('Check-in date cannot be earlier than today.');
      return false;
    }
    if (nextOut <= nextIn) {
      setValidationError('Check-out date must be at least 1 night after check-in.');
      return false;
    }
    setValidationError('');
    onSubmit({
      city: nextCity,
      checkInDate: nextIn,
      checkOutDate: nextOut,
      roomsCount: Number(nextRooms),
    });
    return true;
  };

  const applyPreset = (preset) => {
    let nextIn = today;
    let nextOut = addDaysISO(today, 1);

    if (preset === 'tonight') {
      nextIn = today;
      nextOut = addDaysISO(today, 1);
    } else if (preset === 'weekend') {
      const wk = getUpcomingWeekendRange(today);
      nextIn = wk.checkIn;
      nextOut = wk.checkOut;
    } else if (preset === 'nextMonth') {
      nextIn = addDaysISO(today, 30);
      nextOut = addDaysISO(today, 33);
    } else if (preset === 'farFuture') {
      nextIn = addDaysISO(today, 95);
      nextOut = addDaysISO(today, 98);
    }

    setCheckInDate(nextIn);
    setCheckOutDate(nextOut);
    validateAndEmit(nextIn, nextOut);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    validateAndEmit(checkInDate, checkOutDate);
  };

  return (
    <section
      aria-label="Hotel search"
      className="card-surface p-4 sm:p-6 shadow-sm space-y-4"
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-3">
          <label
            htmlFor="search-city"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-1.5"
          >
            Destination City
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="search-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded border border-hairline bg-alabaster/50 text-sm text-ink focus:bg-surface transition-ui"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Indian Cities (5)' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="search-checkin"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-1.5"
          >
            Check-in Date
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="search-checkin"
              type="date"
              min={today}
              value={checkInDate}
              onChange={(e) => {
                const val = e.target.value;
                setCheckInDate(val);
                if (val >= checkOutDate) {
                  setCheckOutDate(addDaysISO(val, 1));
                }
              }}
              required
              className="w-full pl-9 pr-3 py-2.5 rounded border border-hairline bg-alabaster/50 text-sm font-mono text-ink focus:bg-surface transition-ui"
            />
          </div>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="search-checkout"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-1.5"
          >
            Check-out Date
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="search-checkout"
              type="date"
              min={addDaysISO(checkInDate || today, 1)}
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              required
              className="w-full pl-9 pr-3 py-2.5 rounded border border-hairline bg-alabaster/50 text-sm font-mono text-ink focus:bg-surface transition-ui"
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <label
            htmlFor="search-rooms"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-1.5"
          >
            Rooms
          </label>
          <div className="relative">
            <BedDouble className="w-4 h-4 text-slate-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="search-rooms"
              value={roomsCount}
              onChange={(e) => setRoomsCount(Number(e.target.value))}
              className="w-full pl-8 pr-2 py-2.5 rounded border border-hairline bg-alabaster/50 text-sm font-mono text-ink focus:bg-surface transition-ui"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover disabled:opacity-60 transition-ui"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Searching...' : 'Check Availability'}</span>
          </button>
        </div>
      </form>

      {/* Quick Date Shortcuts (Shneiderman Rule 2) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-muted font-medium">Quick Presets:</span>
          <button
            type="button"
            onClick={() => applyPreset('tonight')}
            className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:border-forest text-ink transition-ui"
          >
            Tonight
          </button>
          <button
            type="button"
            onClick={() => applyPreset('weekend')}
            className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:border-forest text-ink transition-ui"
          >
            This Weekend
          </button>
          <button
            type="button"
            onClick={() => applyPreset('nextMonth')}
            className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:border-forest text-ink transition-ui"
          >
            Next Month
          </button>
          <button
            type="button"
            onClick={() => applyPreset('farFuture')}
            className="px-2.5 py-1 rounded border border-hairline bg-alabaster hover:border-forest text-forest font-medium transition-ui"
          >
            95+ Days Out (Full Inventory Path)
          </button>
        </div>

        <p className="text-[11px] text-slate-muted">
          Per Assignment 2 API Spec (§4.3), availability queries filter by room count rather than guest headcount.
        </p>
      </div>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded px-3 py-2">
          {validationError}
        </p>
      )}
    </section>
  );
}
