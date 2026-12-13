import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Phone, Star, AlertCircle } from 'lucide-react';
import { RoomCard } from '../components/RoomCard';
import { useAuth } from '../context/AuthContext';
import { useBookingDraft } from '../context/BookingDraftContext';
import { useSystemEval } from '../context/SystemEvalContext';
import { bookingApi } from '../services/bookingApi';
import { addDaysISO, formatDisplayDate, todayISO } from '../services/dateUtils';
import { hotelApi } from '../services/hotelApi';

export function HotelDetailsPage() {
  const { id } = useParams();
  const [urlParams, setUrlParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { searchFilters } = useBookingDraft();
  const { pushToast, recordScreenVisit } = useSystemEval();

  const checkInDate = urlParams.get('checkInDate') || searchFilters.checkInDate;
  const checkOutDate = urlParams.get('checkOutDate') || searchFilters.checkOutDate;
  const roomsCount = Number(urlParams.get('roomsCount') || searchFilters.roomsCount || 1);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [reservingRoomId, setReservingRoomId] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    recordScreenVisit('/hotels/:id');
  }, [recordScreenVisit]);

  const loadHotel = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await hotelApi.getHotelDetails(id, {
        checkInDate,
        checkOutDate,
        roomsCount,
      });
      setDetails(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, checkInDate, checkOutDate, roomsCount]);

  useEffect(() => {
    loadHotel();
  }, [loadHotel]);

  const handleDateChange = (field, val) => {
    const next = new URLSearchParams(urlParams);
    next.set(field, val);
    if (field === 'checkInDate' && val >= checkOutDate) {
      next.set('checkOutDate', addDaysISO(val, 1));
    }
    setUrlParams(next);
  };

  const handleReserve = async (room, simulateConcurrencyConflict = false) => {
    if (!isAuthenticated) {
      pushToast('Please sign in to reserve a room.', 'info');
      navigate('/login', { state: { from: `/hotels/${id}?${urlParams.toString()}` } });
      return;
    }

    setReservingRoomId(room.id);
    setErrorMsg('');
    try {
      const booking = await bookingApi.initBooking({
        hotelId: id,
        roomId: room.id,
        checkInDate,
        checkOutDate,
        roomsCount,
        simulateConcurrencyConflict,
      });
      pushToast(`Room held for 15 minutes (${booking.id})`, 'success');
      navigate(`/book/${booking.id}`);
    } catch (err) {
      setErrorMsg(err.message);
      pushToast(err.message, 'error');
      await loadHotel();
    } finally {
      setReservingRoomId(null);
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="h-6 w-40 rounded skeleton-box" />
        <div className="h-72 rounded-lg skeleton-box" />
        <div className="h-44 rounded-lg skeleton-box" />
      </main>
    );
  }

  if (!details) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="card-surface p-8 space-y-4 text-center">
          <h1 className="text-2xl font-serif font-semibold text-ink">Hotel Not Found</h1>
          <p className="text-sm text-slate-muted">{errorMsg || 'Unable to load hotel.'}</p>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-forest text-white text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Search
          </Link>
        </div>
      </main>
    );
  }

  const { hotel, rooms, reviews, searchWindow } = details;
  const today = todayISO();

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Search Results
        </Link>
      </div>

      {/* Hero Showcase */}
      <section className="card-surface overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 h-64 lg:h-auto min-h-[260px] hotel-photo-fallback relative">
          {!imgFailed && hotel.photos?.[0] ? (
            <img
              src={hotel.photos[0]}
              alt={hotel.name}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col justify-end p-6 text-white">
              <span className="text-xs uppercase tracking-widest opacity-80">{hotel.city}</span>
              <span className="font-serif text-2xl font-semibold">{hotel.name}</span>
            </div>
          )}
          <span className="absolute top-4 left-4 px-2.5 py-1 rounded bg-surface/95 border border-hairline font-mono text-xs font-semibold text-forest">
            {hotel.starCategory}★ Heritage Property
          </span>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-muted">
                  <MapPin className="w-3.5 h-3.5 text-terracotta" />
                  {hotel.address}
                </p>
                <h1 className="text-3xl font-serif font-semibold text-ink mt-1">
                  {hotel.name}
                </h1>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-hairline bg-alabaster">
                <Star className="w-4 h-4 text-terracotta fill-terracotta" />
                <span className="font-mono text-sm font-semibold text-ink">
                  {Number(hotel.rating || 0).toFixed(1)}
                </span>
                <span className="text-xs text-slate-muted">
                  ({hotel.reviewCount} verified review{hotel.reviewCount === 1 ? '' : 's'})
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-muted leading-relaxed">{hotel.description}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              {hotel.amenities.map((a) => (
                <span
                  key={a}
                  className="px-2.5 py-1 rounded bg-alabaster border border-hairline text-xs text-ink"
                >
                  {a}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-4 text-xs text-slate-muted">
            <div className="flex flex-wrap gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-forest" />
                <span className="font-mono">{hotel.contactPhone}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-forest" />
                <span>{hotel.contactEmail}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stay Window Adjuster */}
      <section className="card-surface p-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-serif font-semibold text-ink">
            Select Room Type
          </h2>
          <p className="text-xs text-slate-muted">
            Pricing for{' '}
            <span className="font-mono font-medium text-ink">
              {formatDisplayDate(searchWindow.checkInDate)}
            </span>{' '}
            to{' '}
            <span className="font-mono font-medium text-ink">
              {formatDisplayDate(searchWindow.checkOutDate)}
            </span>{' '}
            ({searchWindow.nightsCount} night{searchWindow.nightsCount > 1 ? 's' : ''},{' '}
            {searchWindow.roomsCount} room{searchWindow.roomsCount > 1 ? 's' : ''})
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="detail-checkin" className="block text-[11px] text-slate-muted mb-1">
              Check-in
            </label>
            <input
              id="detail-checkin"
              type="date"
              min={today}
              value={checkInDate}
              onChange={(e) => handleDateChange('checkInDate', e.target.value)}
              className="rounded border border-hairline bg-alabaster px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="detail-checkout" className="block text-[11px] text-slate-muted mb-1">
              Check-out
            </label>
            <input
              id="detail-checkout"
              type="date"
              min={addDaysISO(checkInDate, 1)}
              value={checkOutDate}
              onChange={(e) => handleDateChange('checkOutDate', e.target.value)}
              className="rounded border border-hairline bg-alabaster px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="detail-rooms" className="block text-[11px] text-slate-muted mb-1">
              Rooms
            </label>
            <select
              id="detail-rooms"
              value={roomsCount}
              onChange={(e) => handleDateChange('roomsCount', e.target.value)}
              className="rounded border border-hairline bg-alabaster px-2.5 py-1.5 text-xs font-mono"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-900"
        >
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Reservation Lock Error</p>
            <p className="text-xs font-mono mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Room Cards */}
      <section aria-label="Available room categories" className="space-y-4">
        {rooms.map((room) => (
          <RoomCard
            key={room.id}
            room={room}
            roomsRequested={roomsCount}
            reservingRoomId={reservingRoomId}
            onReserve={(r) => handleReserve(r, false)}
            onSimulateConcurrency={(r) => handleReserve(r, true)}
          />
        ))}
      </section>

      {/* Verified Guest Reviews */}
      <section className="space-y-4 pt-4">
        <h2 className="text-xl font-serif font-semibold text-ink">
          Verified Guest Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-muted card-surface p-6">
            No guest reviews recorded yet for this property.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <article key={rev.id} className="card-surface p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-ink">{rev.userName}</p>
                    <p className="text-[11px] font-mono text-slate-muted">
                      Booking {rev.bookingId} · {formatDisplayDate(rev.createdAt)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-alabaster border border-hairline font-mono text-xs font-semibold text-ink">
                    <Star className="w-3 h-3 text-terracotta fill-terracotta" />
                    {Number(rev.rating).toFixed(1)}
                  </span>
                </div>
                <p className="text-sm text-slate-muted leading-relaxed">{rev.comment}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
