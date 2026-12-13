import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';

export function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, roles, hasRole, switchDemoRole } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16">
        <section className="card-surface p-8 space-y-4">
          <div className="flex items-center gap-3 text-rose-800">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h1 className="text-2xl font-serif font-semibold text-ink">
              Access Restricted (HTTP 403)
            </h1>
          </div>
          <p className="text-sm text-slate-muted leading-relaxed">
            Your current JWT token carries role claims:{' '}
            <span className="inline-flex flex-wrap gap-1 align-middle">
              {roles.map((r) => (
                <StatusBadge key={r} status={r} />
              ))}
            </span>
            . This route requires one of:{' '}
            <span className="font-mono text-xs font-semibold text-ink">
              {allowedRoles.join(', ')}
            </span>
            .
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/search"
              className="px-4 py-2 rounded border border-hairline text-sm font-medium text-ink hover:bg-alabaster transition-ui"
            >
              Return to Search
            </Link>
            {allowedRoles.includes('HOTEL_MANAGER') && (
              <button
                type="button"
                onClick={() => switchDemoRole('u-manager-1')}
                className="px-4 py-2 rounded bg-forest text-white text-sm font-medium hover:bg-forest-light transition-ui"
              >
                Switch to Hotel Manager Role
              </button>
            )}
            {allowedRoles.includes('ADMIN') && (
              <button
                type="button"
                onClick={() => switchDemoRole('u-admin-1')}
                className="px-4 py-2 rounded bg-terracotta text-white text-sm font-medium hover:bg-terracotta-hover transition-ui"
              >
                Switch to Platform Admin Role
              </button>
            )}
          </div>
        </section>
      </main>
    );
  }

  return children;
}
