import React from 'react';

const STATUS_STYLES = {
  CONFIRMED: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  PASS: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  HOTEL_MANAGER: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  RESERVED: 'bg-amber-50 text-amber-900 border-amber-300',
  GUESTS_ADDED: 'bg-sky-50 text-sky-900 border-sky-200',
  PAYMENT_PENDING: 'bg-amber-100 text-amber-950 border-amber-300',
  PENDING_HOTEL_MANAGER: 'bg-amber-50 text-amber-900 border-amber-300',
  INACTIVE: 'bg-stone-100 text-stone-700 border-stone-300',
  EXPIRED: 'bg-stone-100 text-stone-700 border-stone-300',
  CANCELLED: 'bg-rose-50 text-rose-900 border-rose-200',
  NEEDS_REVIEW: 'bg-rose-50 text-rose-900 border-rose-200',
  ADMIN: 'bg-forest/10 text-forest border-forest/25',
  USER: 'bg-stone-100 text-ink border-hairline',
  GUEST: 'bg-stone-100 text-ink border-hairline',
};

const LABEL_OVERRIDES = {
  INACTIVE: 'INACTIVE (Pending Approval)',
  PENDING_HOTEL_MANAGER: 'PENDING MANAGER',
};

export function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toUpperCase();
  const style = STATUS_STYLES[key] || 'bg-stone-100 text-ink border-hairline';
  const display = label || LABEL_OVERRIDES[key] || key.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-mono font-medium border tracking-tight ${style} ${className}`}
    >
      {display}
    </span>
  );
}
