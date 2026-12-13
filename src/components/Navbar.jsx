import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FlaskConical, LogIn, LogOut, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSystemEval } from '../context/SystemEvalContext';

const DEMO_ROLES = [
  {
    key: 'guest',
    label: 'Guest / User',
    userId: 'u-guest-1',
    matchRole: 'GUEST',
    defaultPath: '/search',
  },
  {
    key: 'manager',
    label: 'Hotel Manager',
    userId: 'u-manager-1',
    matchRole: 'HOTEL_MANAGER',
    defaultPath: '/manager',
  },
  {
    key: 'admin',
    label: 'Platform Admin',
    userId: 'u-admin-1',
    matchRole: 'ADMIN',
    defaultPath: '/admin',
  },
];

export function Navbar() {
  const { isAuthenticated, user, roles, switchDemoRole, logout } = useAuth();
  const { setDrawerOpen, pushToast } = useSystemEval();
  const navigate = useNavigate();
  const location = useLocation();

  const activeDemoKey = !isAuthenticated
    ? null
    : roles.includes('ADMIN')
    ? 'admin'
    : roles.includes('HOTEL_MANAGER')
    ? 'manager'
    : 'guest';

  const handleRoleSwitch = async (roleOption) => {
    try {
      const switched = await switchDemoRole(roleOption.userId);
      pushToast(`Active session: ${switched.name} (${roleOption.label})`, 'success');
      if (roleOption.key === 'manager' && !location.pathname.startsWith('/manager')) {
        navigate('/manager');
      } else if (roleOption.key === 'admin' && !location.pathname.startsWith('/admin')) {
        navigate('/admin');
      } else if (
        roleOption.key === 'guest' &&
        (location.pathname.startsWith('/manager') || location.pathname.startsWith('/admin'))
      ) {
        navigate('/search');
      }
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded text-sm font-medium transition-ui whitespace-nowrap ${
      isActive
        ? 'text-forest bg-forest/10 font-semibold'
        : 'text-slate-muted hover:text-ink hover:bg-alabaster'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-hairline">
      {/* Subtle Top Evaluation & Role Switcher Utility Strip */}
      <div className="bg-alabaster border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-muted font-medium hidden sm:inline">
              Quick Role Switcher:
            </span>
            <div
              className="inline-flex items-center rounded border border-hairline bg-surface p-0.5 gap-0.5"
              role="group"
              aria-label="Demo role switcher"
            >
              {DEMO_ROLES.map((opt) => {
                const active = activeDemoKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleRoleSwitch(opt)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-ui ${
                      active
                        ? 'bg-forest text-white'
                        : 'text-slate-muted hover:text-ink hover:bg-alabaster'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-muted">
                  <UserCheck className="w-3.5 h-3.5 text-forest" />
                  <span className="font-medium text-ink hidden md:inline">{user.name}</span>
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface border border-hairline text-forest">
                    {roles.filter((r) => r !== 'USER').join(' · ') || 'USER'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    pushToast('Signed out of session.', 'info');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline bg-surface text-slate-muted hover:text-ink transition-ui"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-terracotta text-white font-medium hover:bg-terracotta-hover transition-ui"
              >
                <LogIn className="w-3 h-3" />
                <span>Sign In / Register</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <Link to="/search" className="flex items-baseline gap-2 shrink-0 group">
            <span className="font-serif text-2xl font-semibold tracking-tight text-forest">
              Atithya
            </span>
            <span className="hidden sm:inline text-[11px] uppercase tracking-[0.18em] text-slate-muted font-medium">
              Indian Stays
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            <NavLink to="/search" className={navLinkClass}>
              Explore Stays
            </NavLink>
            <NavLink to="/account" className={navLinkClass}>
              My Account
            </NavLink>
            {(roles.includes('HOTEL_MANAGER') || roles.includes('ADMIN')) && (
              <NavLink to="/manager" className={navLinkClass}>
                Manager Portal
              </NavLink>
            )}
            {roles.includes('ADMIN') && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isAuthenticated && (
            <Link
              to="/signup"
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded border border-hairline text-xs font-medium text-ink hover:bg-alabaster transition-ui"
            >
              Register
            </Link>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-hairline bg-alabaster text-xs font-medium text-forest hover:bg-forest hover:text-white transition-ui"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Design & Usability Lab</span>
            <span className="sm:hidden">Lab</span>
          </button>
        </div>
      </div>
    </header>
  );
}
