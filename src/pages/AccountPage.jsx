import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Edit3,
  Plus,
  Star,
  Trash2,
  User,
  Users,
  CalendarCheck,
  XCircle,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useSystemEval } from '../context/SystemEvalContext';
import { bookingApi } from '../services/bookingApi';
import { formatDisplayDate, formatINR } from '../services/dateUtils';
import { userApi } from '../services/userApi';

export function AccountPage() {
  const { roles, syncRolesFromStore } = useAuth();
  const { pushToast, recordScreenVisit } = useSystemEval();

  const [profile, setProfile] = useState({ name: '', email: '', phone: '', city: '' });
  const [guests, setGuests] = useState([]);
  const [bookingsPage, setBookingsPage] = useState({
    items: [],
    page: 1,
    totalPages: 1,
    totalItems: 0,
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  // Guest CRUD Modal
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [guestForm, setGuestForm] = useState({
    name: '',
    age: 30,
    gender: 'Female',
    idType: 'Aadhaar / Passport',
  });
  const [guestError, setGuestError] = useState('');

  // Cancel confirmation modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Review modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    recordScreenVisit('/account');
  }, [recordScreenVisit]);

  const loadAccountData = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const [prof, gList, bPage] = await Promise.all([
        userApi.getProfile(),
        userApi.getSavedGuests(),
        userApi.getMyBookings({ page, size: 5 }),
      ]);
      setProfile({
        name: prof.name,
        email: prof.email,
        phone: prof.phone,
        city: prof.city,
      });
      setGuests(gList);
      setBookingsPage(bPage);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadAccountData(1);
  }, [loadAccountData]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await userApi.updateProfile(profile);
      syncRolesFromStore();
      pushToast('Profile updated.', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestManager = async () => {
    try {
      await userApi.requestManagerRole();
      syncRolesFromStore();
      pushToast('Role upgrade requested: PENDING_HOTEL_MANAGER.', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const openGuestModal = (guest = null) => {
    setEditingGuest(guest);
    setGuestError('');
    if (guest) {
      setGuestForm({
        name: guest.name,
        age: guest.age,
        gender: guest.gender,
        idType: guest.idType || 'Aadhaar / Passport',
      });
    } else {
      setGuestForm({
        name: '',
        age: 30,
        gender: 'Female',
        idType: 'Aadhaar / Passport',
      });
    }
    setGuestModalOpen(true);
  };

  const handleSaveGuest = async (e) => {
    e.preventDefault();
    setGuestError('');
    try {
      if (editingGuest) {
        await userApi.updateSavedGuest(editingGuest.id, guestForm);
        pushToast('Saved guest updated.', 'success');
      } else {
        await userApi.addSavedGuest(guestForm);
        pushToast('Saved guest added.', 'success');
      }
      setGuestModalOpen(false);
      const updated = await userApi.getSavedGuests();
      setGuests(updated);
    } catch (err) {
      setGuestError(err.message);
    }
  };

  const handleDeleteGuest = async (guestId) => {
    try {
      await userApi.deleteSavedGuest(guestId);
      setGuests((prev) => prev.filter((g) => g.id !== guestId));
      pushToast('Saved guest removed.', 'info');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await bookingApi.cancelBooking(cancelTarget.id);
      pushToast(
        `Booking ${updated.id} cancelled. Refund ${updated.refundId} initiated.`,
        'success'
      );
      setCancelTarget(null);
      await loadAccountData(bookingsPage.page);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmittingReview(true);
    try {
      const res = await userApi.submitReview({
        bookingId: reviewTarget.id,
        rating: reviewRating,
        comment: reviewComment,
      });
      pushToast(
        `Review published! ${res.hotel.name} rating updated to ${res.hotel.rating.toFixed(1)}★.`,
        'success'
      );
      setReviewTarget(null);
      setReviewComment('');
      setReviewRating(5);
      await loadAccountData(bookingsPage.page);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="h-44 rounded-lg skeleton-box" />
        <div className="h-64 rounded-lg skeleton-box" />
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Guest Portal
          </p>
          <h1 className="text-3xl font-serif font-semibold text-ink mt-1">
            My Account, Companions &amp; Stays
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {roles.map((r) => (
            <StatusBadge key={r} status={r} />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile + Role Upgrade */}
        <section className="lg:col-span-5 card-surface p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-hairline pb-3">
            <User className="w-4 h-4 text-forest" />
            <h2 className="text-lg font-serif font-semibold text-ink">Profile Details</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-muted mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="block text-xs font-medium text-slate-muted mb-1">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={profile.email}
                className="w-full rounded border border-hairline bg-stone-100 px-3 py-2 text-sm text-slate-muted"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-muted mb-1">
                  Phone
                </label>
                <input
                  id="prof-phone"
                  type="text"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="prof-city" className="block text-xs font-medium text-slate-muted mb-1">
                  Home City
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={profile.city}
                  onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 rounded bg-forest text-white text-xs font-semibold hover:bg-forest-light disabled:opacity-50 transition-ui"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>

          {/* Hotel Manager Role Request */}
          <div className="pt-4 border-t border-hairline space-y-2.5">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-terracotta" />
              <h3 className="text-sm font-semibold text-ink">Partner Property Onboarding</h3>
            </div>
            {roles.includes('HOTEL_MANAGER') ? (
              <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded p-3">
                Your account holds active <strong>HOTEL_MANAGER</strong> privileges.{' '}
                <Link to="/manager" className="underline font-semibold">
                  Open Manager Portal →
                </Link>
              </p>
            ) : roles.includes('PENDING_HOTEL_MANAGER') ? (
              <p className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded p-3">
                Your request is currently <strong>PENDING_HOTEL_MANAGER</strong>. Switch to Platform Admin in the top bar to approve this request.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-muted">
                  Want to list and manage boutique hotels on Atithya? Request a role upgrade for Admin review.
                </p>
                <button
                  type="button"
                  onClick={handleRequestManager}
                  className="px-3.5 py-2 rounded border border-terracotta text-terracotta text-xs font-semibold hover:bg-terracotta hover:text-white transition-ui"
                >
                  Request Hotel Manager Role
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Saved Guests CRUD */}
        <section className="lg:col-span-7 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-forest" />
              <h2 className="text-lg font-serif font-semibold text-ink">
                Saved Guest Companions ({guests.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openGuestModal(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-hover transition-ui"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Companion
            </button>
          </div>

          {guests.length === 0 ? (
            <p className="text-sm text-slate-muted py-4">
              No saved guest records yet.
            </p>
          ) : (
            <div className="divide-y divide-hairline border border-hairline rounded">
              {guests.map((g) => (
                <div
                  key={g.id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-surface"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{g.name}</p>
                    <p className="text-xs text-slate-muted font-mono">
                      {g.age} yrs · {g.gender} · {g.idType}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openGuestModal(g)}
                      aria-label={`Edit ${g.name}`}
                      className="p-1.5 rounded border border-hairline text-slate-muted hover:text-ink transition-ui"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGuest(g.id)}
                      aria-label={`Delete ${g.name}`}
                      className="p-1.5 rounded border border-hairline text-slate-muted hover:text-rose-700 transition-ui"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Paginated Booking History */}
      <section className="card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-forest" />
            <h2 className="text-xl font-serif font-semibold text-ink">
              Booking History ({bookingsPage.totalItems})
            </h2>
          </div>
          <Link
            to="/search"
            className="text-xs font-semibold text-terracotta hover:underline"
          >
            + Book New Stay
          </Link>
        </div>

        {bookingsPage.items.length === 0 ? (
          <p className="text-sm text-slate-muted py-6 text-center">
            You have no bookings yet.
          </p>
        ) : (
          <div className="space-y-3">
            {bookingsPage.items.map((b) => (
              <article
                key={b.id}
                className="p-4 rounded border border-hairline bg-alabaster/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-forest">
                      {b.id}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-ink">
                    {b.hotel?.name || 'Hotel'} — {b.room?.type || 'Room'}
                  </h3>
                  <p className="text-xs font-mono text-slate-muted">
                    {formatDisplayDate(b.checkInDate)} → {formatDisplayDate(b.checkOutDate)} ·{' '}
                    {b.roomsCount} room(s) · Total:{' '}
                    <strong className="text-ink">{formatINR(b.amount)}</strong>
                  </p>
                  {b.refundId && (
                    <p className="text-xs font-mono text-rose-800">
                      Refund Reference: {b.refundId}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {['RESERVED', 'GUESTS_ADDED', 'PAYMENT_PENDING'].includes(b.status) && (
                    <Link
                      to={`/book/${b.id}`}
                      className="px-3 py-1.5 rounded bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-hover transition-ui"
                    >
                      Resume Hold
                    </Link>
                  )}

                  {b.status === 'CONFIRMED' && !b.reviewed && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewTarget(b);
                        setReviewRating(5);
                        setReviewComment('');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-forest text-forest bg-surface text-xs font-semibold hover:bg-forest hover:text-white transition-ui"
                    >
                      <Star className="w-3.5 h-3.5" />
                      Write Review
                    </button>
                  )}

                  {b.status === 'CONFIRMED' && b.reviewed && (
                    <span className="text-xs font-mono text-emerald-800 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200">
                      Reviewed ✓
                    </span>
                  )}

                  {b.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(b)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-rose-300 text-rose-800 bg-surface text-xs font-medium hover:bg-rose-50 transition-ui"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel &amp; Refund
                    </button>
                  )}

                  <Link
                    to={`/payments/${b.id}/status`}
                    className="px-3 py-1.5 rounded border border-hairline bg-surface text-xs font-medium text-ink hover:bg-alabaster transition-ui"
                  >
                    Receipt / Status
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {bookingsPage.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={bookingsPage.page <= 1}
              onClick={() => loadAccountData(bookingsPage.page - 1)}
              className="px-3 py-1.5 rounded border border-hairline text-xs disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-mono text-xs text-slate-muted">
              Page {bookingsPage.page} of {bookingsPage.totalPages}
            </span>
            <button
              type="button"
              disabled={bookingsPage.page >= bookingsPage.totalPages}
              onClick={() => loadAccountData(bookingsPage.page + 1)}
              className="px-3 py-1.5 rounded border border-hairline text-xs disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Saved Guest Modal */}
      <Modal
        open={guestModalOpen}
        onClose={() => setGuestModalOpen(false)}
        title={editingGuest ? 'Edit Saved Companion' : 'Add Saved Companion'}
        subtitle="Unique guest names per user account are enforced."
      >
        <form onSubmit={handleSaveGuest} className="space-y-4">
          <div>
            <label htmlFor="modal-guest-name" className="block text-xs font-medium text-slate-muted mb-1">
              Full Name
            </label>
            <input
              id="modal-guest-name"
              type="text"
              required
              value={guestForm.name}
              onChange={(e) => setGuestForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="modal-guest-age" className="block text-xs font-medium text-slate-muted mb-1">
                Age
              </label>
              <input
                id="modal-guest-age"
                type="number"
                min={1}
                max={120}
                required
                value={guestForm.age}
                onChange={(e) => setGuestForm((f) => ({ ...f, age: Number(e.target.value) }))}
                className="w-full rounded border border-hairline px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="modal-guest-gender" className="block text-xs font-medium text-slate-muted mb-1">
                Gender
              </label>
              <select
                id="modal-guest-gender"
                value={guestForm.gender}
                onChange={(e) => setGuestForm((f) => ({ ...f, gender: e.target.value }))}
                className="w-full rounded border border-hairline px-3 py-2 text-sm"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="modal-guest-id" className="block text-xs font-medium text-slate-muted mb-1">
              ID Document Type
            </label>
            <input
              id="modal-guest-id"
              type="text"
              value={guestForm.idType}
              onChange={(e) => setGuestForm((f) => ({ ...f, idType: e.target.value }))}
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          {guestError && (
            <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded p-2.5">
              {guestError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGuestModalOpen(false)}
              className="px-4 py-2 rounded border border-hairline text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-hover"
            >
              Save Companion
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Booking Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Confirm Booking Cancellation"
        subtitle={cancelTarget ? `${cancelTarget.id} · ${cancelTarget.hotel?.name}` : ''}
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-muted leading-relaxed">
              Cancelling this confirmed reservation will release{' '}
              <strong className="text-ink">{cancelTarget.roomsCount} room(s)</strong> back to inventory and initiate a full refund of{' '}
              <strong className="font-mono text-ink">{formatINR(cancelTarget.amount)}</strong>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded border border-hairline text-xs font-medium"
              >
                Keep Reservation
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-50"
              >
                {cancelling ? 'Processing Refund...' : 'Confirm Cancellation & Refund'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* 1-Time Verified Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Submit Verified Stay Review"
        subtitle={reviewTarget ? `${reviewTarget.hotel?.name} (${reviewTarget.id})` : ''}
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label htmlFor="review-rating" className="block text-xs font-medium text-slate-muted mb-1">
              Rating (1 to 5 Stars)
            </label>
            <select
              id="review-rating"
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full rounded border border-hairline px-3 py-2 text-sm font-mono"
            >
              <option value={5}>5.0 — Exceptional</option>
              <option value={4.5}>4.5 — Very Good</option>
              <option value={4}>4.0 — Good</option>
              <option value={3}>3.0 — Average</option>
              <option value={2}>2.0 — Below Expectations</option>
              <option value={1}>1.0 — Poor</option>
            </select>
          </div>
          <div>
            <label htmlFor="review-comment" className="block text-xs font-medium text-slate-muted mb-1">
              Review Notes
            </label>
            <textarea
              id="review-comment"
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share details on room architecture, hospitality, and dining..."
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="px-4 py-2 rounded border border-hairline text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className="px-4 py-2 rounded bg-forest text-white text-xs font-semibold hover:bg-forest-light disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Publish 1-Time Review'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
