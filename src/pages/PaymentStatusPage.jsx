import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, RefreshCw, ShieldCheck, TimerOff, AlertCircle } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useSystemEval } from '../context/SystemEvalContext';
import { bookingApi } from '../services/bookingApi';
import { formatDisplayDate, formatINR } from '../services/dateUtils';

export function PaymentStatusPage() {
  const { bookingId } = useParams();
  const { recordScreenVisit } = useSystemEval();

  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    recordScreenVisit('/payments/:bookingId/status');
  }, [recordScreenVisit]);

  const fetchAuthoritativeStatus = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await bookingApi.getStatus(bookingId);
      setStatusData(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuthoritativeStatus();
  }, [bookingId]);

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-12" aria-busy="true">
        <div className="card-surface p-8 space-y-4">
          <div className="h-6 w-48 rounded skeleton-box" />
          <div className="h-24 rounded skeleton-box" />
          <div className="h-40 rounded skeleton-box" />
        </div>
      </main>
    );
  }

  if (errorMsg || !statusData) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="card-surface p-8 space-y-4 text-center">
          <AlertCircle className="w-8 h-8 text-rose-700 mx-auto" />
          <h1 className="text-2xl font-serif font-semibold text-ink">
            Unable to Verify Payment Status
          </h1>
          <p className="text-sm text-slate-muted">{errorMsg}</p>
          <Link
            to="/account"
            className="inline-block px-4 py-2 rounded bg-forest text-white text-sm font-medium"
          >
            View My Bookings
          </Link>
        </div>
      </main>
    );
  }

  const isConfirmed = statusData.status === 'CONFIRMED';
  const isExpired = statusData.status === 'EXPIRED';

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between gap-2 text-xs text-slate-muted">
        <span className="inline-flex items-center gap-1.5 font-mono">
          <ShieldCheck className="w-4 h-4 text-forest" />
          Verified via GET /api/v1/bookings/{bookingId}/status
        </span>
        <button
          type="button"
          onClick={fetchAuthoritativeStatus}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-surface text-ink hover:bg-alabaster transition-ui"
        >
          <RefreshCw className="w-3 h-3" />
          Re-verify
        </button>
      </div>

      <section className="card-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-5">
          <div className="flex items-start gap-3">
            {isConfirmed ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0 mt-0.5" />
            ) : isExpired ? (
              <TimerOff className="w-8 h-8 text-rose-700 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-8 h-8 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-mono text-xs text-slate-muted">{statusData.bookingId}</p>
              <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-ink mt-0.5">
                {isConfirmed
                  ? 'Reservation Confirmed'
                  : isExpired
                  ? 'Hold Expired — Auto-Refund Protected'
                  : `Booking Status: ${statusData.status}`}
              </h1>
              <p className="text-sm text-slate-muted mt-1">
                {isConfirmed
                  ? 'Your stay is locked and confirmed in the hotel inventory ledger.'
                  : statusData.refundId
                  ? 'A late payment arrived after the 15-minute hold expired. An automatic Stripe refund was issued.'
                  : 'Check your hold status or start a new reservation below.'}
              </p>
            </div>
          </div>

          <StatusBadge status={statusData.status} />
        </div>

        {/* Receipt Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded border border-hairline bg-alabaster space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
              Property &amp; Room
            </p>
            <p className="font-serif text-base font-semibold text-ink">
              {statusData.hotel?.name}
            </p>
            <p className="text-xs text-slate-muted">{statusData.hotel?.address}</p>
            <p className="text-xs font-medium text-forest pt-1">
              {statusData.room?.type} × {statusData.roomsCount} room(s)
            </p>
          </div>

          <div className="p-4 rounded border border-hairline bg-alabaster space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
              Stay &amp; Payment Ledger
            </p>
            <p className="text-xs font-mono text-ink">
              {formatDisplayDate(statusData.checkInDate)} →{' '}
              {formatDisplayDate(statusData.checkOutDate)}
            </p>
            <p className="text-xs text-slate-muted">
              Total Paid:{' '}
              <strong className="font-mono text-ink">{formatINR(statusData.amount)}</strong>
            </p>
            {statusData.paymentId && (
              <p className="text-xs font-mono text-slate-muted">
                Payment ID: {statusData.paymentId}
              </p>
            )}
            {statusData.refundId && (
              <p className="text-xs font-mono text-rose-800 font-semibold">
                Refund ID: {statusData.refundId}
              </p>
            )}
          </div>
        </div>

        {statusData.guests && statusData.guests.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
              Registered Guests
            </p>
            <div className="flex flex-wrap gap-2">
              {statusData.guests.map((g) => (
                <span
                  key={g.name}
                  className="px-3 py-1 rounded border border-hairline bg-alabaster text-xs text-ink"
                >
                  {g.name} ({g.age}y · {g.gender})
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/search"
            className="px-4 py-2 rounded border border-hairline text-sm font-medium text-ink hover:bg-alabaster transition-ui"
          >
            Explore More Stays
          </Link>
          <div className="flex gap-2">
            {!isConfirmed && !isExpired && (
              <Link
                to={`/book/${statusData.bookingId}`}
                className="px-4 py-2 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover transition-ui"
              >
                Resume Checkout
              </Link>
            )}
            <Link
              to="/account"
              className="px-4 py-2 rounded bg-forest text-white text-sm font-semibold hover:bg-forest-light transition-ui"
            >
              View Booking History →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
