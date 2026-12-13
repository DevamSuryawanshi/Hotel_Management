import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  ShieldCheck,
  TimerOff,
} from 'lucide-react';
import { BookingSummary } from '../components/BookingSummary';
import { GuestForm } from '../components/GuestForm';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useBookingDraft } from '../context/BookingDraftContext';
import { useSystemEval } from '../context/SystemEvalContext';
import { bookingApi } from '../services/bookingApi';
import { formatINR } from '../services/dateUtils';
import { userApi } from '../services/userApi';

const STEPS = [
  { num: 1, label: '1. Room Hold' },
  { num: 2, label: '2. Guest Details' },
  { num: 3, label: '3. Stripe Checkout' },
  { num: 4, label: '4. Verified Status' },
];

export function BookingPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { activeDraftGuests, saveDraftGuestsForBooking } = useBookingDraft();
  const { pushToast, recordScreenVisit } = useSystemEval();

  const [booking, setBooking] = useState(null);
  const [hotel, setHotel] = useState(null);
  const [room, setRoom] = useState(null);
  const [savedGuests, setSavedGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeStep, setActiveStep] = useState(1);
  const [msRemaining, setMsRemaining] = useState(null);
  const [stripeModalOpen, setStripeModalOpen] = useState(false);

  useEffect(() => {
    recordScreenVisit('/book/:bookingId');
  }, [recordScreenVisit]);

  const loadBookingAndCompanions = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [bkgRes, guestsRes] = await Promise.all([
        bookingApi.getBooking(bookingId),
        userApi.getSavedGuests(),
      ]);
      setBooking(bkgRes.booking);
      setHotel(bkgRes.hotel);
      setRoom(bkgRes.room);
      setSavedGuests(guestsRes);

      if (bkgRes.booking.status === 'CONFIRMED') {
        navigate(`/payments/${bookingId}/status`, { replace: true });
        return;
      }
      if (bkgRes.booking.status === 'GUESTS_ADDED') {
        setActiveStep(3);
      } else if (bkgRes.booking.status === 'PAYMENT_PENDING') {
        setActiveStep(3);
      } else {
        setActiveStep(2); // Ready for guest details right after hold lock
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [bookingId, navigate]);

  useEffect(() => {
    loadBookingAndCompanions();
  }, [loadBookingAndCompanions]);

  // Live 15-minute countdown tick
  useEffect(() => {
    if (
      !booking ||
      !booking.holdExpiresAt ||
      !['RESERVED', 'GUESTS_ADDED', 'PAYMENT_PENDING'].includes(booking.status)
    ) {
      setMsRemaining(null);
      return;
    }

    const updateTimer = () => {
      const rem = booking.holdExpiresAt - Date.now();
      if (rem <= 0) {
        setMsRemaining(0);
        bookingApi.simulateExpiry(booking.id).then((expired) => {
          setBooking(expired);
          setStripeModalOpen(false);
          pushToast('15-minute reservation hold expired and inventory was released.', 'error');
        }).catch(() => {});
      } else {
        setMsRemaining(rem);
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [booking, pushToast]);

  const handleSimulateExpiry = async () => {
    setSubmitting(true);
    try {
      const expired = await bookingApi.simulateExpiry(booking.id);
      setBooking(expired);
      setStripeModalOpen(false);
      pushToast('Simulated 15-min timeout: Booking transitioned to EXPIRED & inventory released.', 'info');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCompanionToProfile = async (companion) => {
    const created = await userApi.addSavedGuest(companion);
    setSavedGuests((prev) => [...prev, created]);
    return created;
  };

  const handleSaveBookingGuests = async (guestsList) => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const updated = await bookingApi.addGuests(booking.id, guestsList);
      setBooking(updated);
      saveDraftGuestsForBooking(booking.id, guestsList);
      setActiveStep(3);
      pushToast('Guests registered on booking (GUESTS_ADDED).', 'success');
    } catch (err) {
      setErrorMsg(err.message);
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartStripeCheckout = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await bookingApi.initiatePayment(booking.id);
      setBooking(res.booking);
      setStripeModalOpen(true);
    } catch (err) {
      setErrorMsg(err.message);
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStripeAction = async (outcome) => {
    setSubmitting(true);
    try {
      const res = await bookingApi.completeStripeCheckout(booking.id, { outcome });
      setBooking(res.booking);
      setStripeModalOpen(false);

      if (outcome === 'CANCELLED') {
        pushToast('Checkout cancelled. Your room hold remains active until the timer ends.', 'info');
      } else {
        navigate(`/payments/${booking.id}/status`);
      }
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8" aria-busy="true">
        <div className="h-14 rounded-lg skeleton-box mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 rounded-lg skeleton-box" />
          <div className="lg:col-span-4 h-72 rounded-lg skeleton-box" />
        </div>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="card-surface p-8 text-center space-y-4">
          <h1 className="text-2xl font-serif font-semibold text-ink">Booking Unavailable</h1>
          <p className="text-sm text-slate-muted">{errorMsg}</p>
          <Link to="/search" className="inline-block px-4 py-2 rounded bg-forest text-white text-sm">
            Return to Search
          </Link>
        </div>
      </main>
    );
  }

  const isExpired = booking.status === 'EXPIRED';
  const initialGuestDraft =
    booking.guests?.length > 0
      ? booking.guests
      : activeDraftGuests[booking.id] || [];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* 4-Stage Progress Bar (Shneiderman Rule 4) */}
      <nav aria-label="Booking progress" className="card-surface p-4">
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STEPS.map((st) => {
            const isCurrent = !isExpired && activeStep === st.num;
            const isDone = !isExpired && activeStep > st.num;
            return (
              <li
                key={st.num}
                className={`px-3 py-2 rounded border text-xs font-medium flex items-center gap-2 transition-ui ${
                  isCurrent
                    ? 'border-terracotta bg-amber-50/70 text-ink font-semibold'
                    : isDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-hairline bg-alabaster text-slate-muted'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] shrink-0 ${
                    isCurrent
                      ? 'bg-terracotta text-white'
                      : isDone
                      ? 'bg-emerald-700 text-white'
                      : 'bg-surface border border-hairline text-slate-muted'
                  }`}
                >
                  {isDone ? '✓' : st.num}
                </span>
                <span>{st.label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Expired Recovery Card */}
          {isExpired ? (
            <section className="card-surface p-8 space-y-4 border-rose-200">
              <div className="flex items-start gap-3">
                <TimerOff className="w-6 h-6 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <h1 className="text-2xl font-serif font-semibold text-ink">
                    15-Minute Room Hold Expired
                  </h1>
                  <p className="text-sm text-slate-muted mt-1 leading-relaxed">
                    Booking <code className="font-mono text-ink">{booking.id}</code> transitioned to{' '}
                    <StatusBadge status="EXPIRED" /> and the pessimistic inventory lock was released back to the pool.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={`/hotels/${booking.hotelId}?checkInDate=${booking.checkInDate}&checkOutDate=${booking.checkOutDate}&roomsCount=${booking.roomsCount}`}
                  className="px-4 py-2.5 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover transition-ui"
                >
                  Re-check Availability &amp; Reserve Again
                </Link>
                <Link
                  to="/search"
                  className="px-4 py-2.5 rounded border border-hairline text-sm font-medium text-ink hover:bg-alabaster transition-ui"
                >
                  Back to Search
                </Link>
                <button
                  type="button"
                  onClick={() => setStripeModalOpen(true)}
                  className="px-4 py-2.5 rounded border border-hairline bg-alabaster text-xs font-medium text-slate-muted hover:text-ink transition-ui"
                >
                  Test Late Payment Protection (Webhook)
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Demo Edge-Case Bar (Internal Locus of Control) */}
              <div className="card-surface px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-alabaster">
                <div className="flex items-center gap-2 text-xs text-slate-muted">
                  <Lock className="w-3.5 h-3.5 text-forest" />
                  <span>
                    Pessimistic lock active (<code className="font-mono text-ink">FOR UPDATE</code>). State:{' '}
                    <strong className="font-mono text-ink">{booking.status}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSimulateExpiry}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-hairline bg-surface text-xs font-medium text-terracotta hover:bg-rose-50 transition-ui"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Simulate 15-min Expiry
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-4 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-900 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Step 1: Room Hold Overview */}
              {activeStep === 1 && (
                <section className="card-surface p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-serif font-semibold text-ink">
                        Step 1: Room Inventory Held
                      </h1>
                      <p className="text-sm text-slate-muted mt-1">
                        Your room inventory is exclusively locked for 15 minutes while you enter guest details and complete checkout.
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>

                  <div className="p-4 rounded border border-hairline bg-alabaster text-xs space-y-1.5 text-slate-muted">
                    <p className="font-semibold text-ink">State Machine Contract</p>
                    <p>
                      <code className="font-mono">POST /api/v1/bookings/init</code> locked{' '}
                      <strong className="text-ink">{booking.roomsCount} unit(s)</strong> across your stay dates in{' '}
                      <code className="font-mono">inventory.reservedCount</code>.
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveStep(2)}
                      className="px-5 py-2.5 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover transition-ui"
                    >
                      Continue to Guest Details →
                    </button>
                  </div>
                </section>
              )}

              {/* Step 2: Guest Details */}
              {activeStep === 2 && (
                <section className="card-surface p-6 space-y-5">
                  <div className="border-b border-hairline pb-4">
                    <h1 className="text-2xl font-serif font-semibold text-ink">
                      Step 2: Register Stay Guests
                    </h1>
                    <p className="text-sm text-slate-muted mt-1">
                      Select saved companions or add guests. Each companion name must be unique per user profile.
                    </p>
                  </div>

                  <GuestForm
                    savedGuests={savedGuests}
                    initialGuests={initialGuestDraft}
                    onSaveCompanionToProfile={handleSaveCompanionToProfile}
                    onSaveGuests={handleSaveBookingGuests}
                    onBack={() => setActiveStep(1)}
                    submitting={submitting}
                    disabled={isExpired}
                  />
                </section>
              )}

              {/* Step 3: Payment Checkout */}
              {activeStep === 3 && (
                <section className="card-surface p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
                    <div>
                      <h1 className="text-2xl font-serif font-semibold text-ink">
                        Step 3: Stripe Payment Checkout
                      </h1>
                      <p className="text-sm text-slate-muted mt-1">
                        Review registered guests and launch the simulated Stripe Checkout session.
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                      Confirmed Guest Roster ({booking.guests.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {booking.guests.map((g) => (
                        <div
                          key={g.name}
                          className="p-3 rounded border border-hairline bg-alabaster text-xs flex items-center justify-between"
                        >
                          <span className="font-semibold text-ink">{g.name}</span>
                          <span className="text-slate-muted font-mono">
                            {g.age} yrs · {g.gender}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded border border-hairline bg-alabaster/80 text-xs text-slate-muted flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                    <p>
                      After Stripe Checkout, you will be routed to{' '}
                      <code className="font-mono text-ink">/payments/{booking.id}/status</code>, which fetches authoritative confirmation directly from{' '}
                      <code className="font-mono text-ink">bookingApi.getStatus()</code> (never trusting redirect query params).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setActiveStep(2)}
                      className="px-4 py-2 rounded border border-hairline text-sm font-medium text-ink hover:bg-alabaster transition-ui"
                    >
                      ← Edit Guest Details
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleStartStripeCheckout}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover disabled:opacity-50 transition-ui"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>
                        {submitting
                          ? 'Initiating Checkout...'
                          : `Pay ${formatINR(booking.amount)} via Stripe`}
                      </span>
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Sticky Booking Summary (Rule 8: Reduce Short-Term Memory Load) */}
        <div className="lg:col-span-4">
          <BookingSummary
            booking={booking}
            hotel={hotel}
            room={room}
            msRemaining={msRemaining}
          />
        </div>
      </div>

      {/* Simulated Stripe Checkout Modal */}
      <Modal
        open={stripeModalOpen}
        onClose={() => setStripeModalOpen(false)}
        title="Stripe Hosted Checkout (Simulated)"
        subtitle={`Session: ${booking.stripeSessionId || 'cs_test_pending'} · Booking ${booking.id}`}
      >
        <div className="space-y-5">
          <div className="p-4 rounded border border-hairline bg-alabaster flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-muted">Merchant</p>
              <p className="text-sm font-semibold text-ink">Atithya Hospitality Pvt. Ltd.</p>
              <p className="text-xs text-slate-muted mt-0.5">{hotel?.name}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-muted">Amount Due</p>
              <p className="font-mono text-xl font-bold text-ink">
                {formatINR(booking.amount)}
              </p>
            </div>
          </div>

          {isExpired && (
            <div className="p-3 rounded border border-amber-300 bg-amber-50 text-xs text-amber-950">
              Note: This hold is already <strong>EXPIRED</strong>. Completing payment now tests the Stripe webhook late-payment auto-refund safeguard!
            </div>
          )}

          <div className="space-y-2.5">
            {!isExpired && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleStripeAction('PAID')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-forest text-white text-sm font-semibold hover:bg-forest-light disabled:opacity-50 transition-ui"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Processing Webhook...' : `Complete Payment (${formatINR(booking.amount)})`}
              </button>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleStripeAction('LATE_PAYMENT')}
              className="w-full px-4 py-2 rounded border border-amber-300 bg-amber-50 text-amber-950 text-xs font-semibold hover:bg-amber-100 transition-ui"
            >
              Simulate Late Payment After Hold Expiry (Auto-Refund Webhook)
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleStripeAction('CANCELLED')}
              className="w-full px-4 py-2 rounded border border-hairline bg-surface text-slate-muted text-xs font-medium hover:text-ink transition-ui"
            >
              Cancel &amp; Return to Checkout
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
