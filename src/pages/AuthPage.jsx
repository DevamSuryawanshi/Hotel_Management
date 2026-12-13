import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSystemEval } from '../context/SystemEvalContext';

const DEMO_ACCOUNTS = [
  { label: 'Guest (Aarav Kulkarni)', email: 'aarav.kulkarni@example.in' },
  { label: 'Pending Manager (Rohan)', email: 'rohan.malhotra@heritagehospitality.in' },
  { label: 'Hotel Manager (Ananya)', email: 'ananya.iyer@deccanhospitality.in' },
  { label: 'Platform Admin (Priya)', email: 'priya.nair@atithya.in' },
];

export function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup } = useAuth();
  const { pushToast, recordScreenVisit } = useSystemEval();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('aarav.kulkarni@example.in');
  const [phone, setPhone] = useState('+91 98220 41289');
  const [city, setCity] = useState('Pune');
  const [password, setPassword] = useState('Demo@123');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    recordScreenVisit(isSignup ? '/signup' : '/login');
  }, [isSignup, recordScreenVisit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const user = isSignup
        ? await signup({ name, email, phone, city, password })
        : await login({ email, password });

      pushToast(`Welcome, ${user.name}!`, 'success');
      const target = location.state?.from || (user.roles.includes('ADMIN') ? '/admin' : user.roles.includes('HOTEL_MANAGER') ? '/manager' : '/search');
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <section className="card-surface p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta">
            {isSignup ? <UserPlus className="w-3.5 h-3.5" /> : <KeyRound className="w-3.5 h-3.5" />}
            <span>{isSignup ? 'Create Guest Account' : 'JWT Session Sign In'}</span>
          </div>
          <h1 className="text-2xl font-serif font-semibold text-ink">
            {isSignup ? 'Register on Atithya' : 'Sign In to Atithya'}
          </h1>
          <p className="text-xs text-slate-muted">
            {isSignup
              ? 'New accounts start with USER and GUEST role claims.'
              : 'Authenticate to reserve rooms, manage companions, or access partner portals.'}
          </p>
        </div>

        {!isSignup && (
          <div className="p-3 rounded border border-hairline bg-alabaster space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-muted">
              Quick-Fill Demo Accounts (Password: <code className="font-mono">Demo@123</code>)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Demo@123');
                  }}
                  className="px-2 py-1 rounded border border-hairline bg-surface text-[11px] text-ink hover:border-forest transition-ui"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-muted mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aditya Deshpande"
                className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-muted mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm"
            />
          </div>

          {isSignup && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-medium text-slate-muted mb-1">
                  Phone
                </label>
                <input
                  id="auth-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="auth-city" className="block text-xs font-medium text-slate-muted mb-1">
                  City
                </label>
                <input
                  id="auth-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-muted mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm font-mono"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded p-2.5">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover disabled:opacity-50 transition-ui"
          >
            {submitting ? 'Authenticating...' : isSignup ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="pt-3 border-t border-hairline text-center text-xs text-slate-muted">
          {isSignup ? (
            <>
              Already have an account?{' '}
              <Link to="/login" className="text-forest font-semibold hover:underline">
                Sign In
              </Link>
            </>
          ) : (
            <>
              New to Atithya?{' '}
              <Link to="/signup" className="text-forest font-semibold hover:underline">
                Create an account
              </Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
