import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { subscribeApiLogs } from '../services/apiClient';

const SystemEvalContext = createContext(null);

const INITIAL_HEURISTICS = [
  {
    id: 'H1',
    rule: '1. Strive for Consistency',
    status: 'PASS',
    evidence:
      'Shared StatusBadge tokens, hairline card system (#E5E2DC), uniform INR formatting, and consistent action buttons across Guest, Manager, and Admin portals.',
  },
  {
    id: 'H2',
    rule: '2. Enable Frequent Users to Use Shortcuts',
    status: 'PASS',
    evidence:
      'One-click date presets (Tonight, This Weekend, Next Month, 95+ Days), Esc-closable modals with focus trap, and instant top-bar Role Switcher.',
  },
  {
    id: 'H3',
    rule: '3. Offer Informative Feedback',
    status: 'PASS',
    evidence:
      '250ms skeleton loaders, live 15:00 hold countdown (aria-live), search path indicator (<90d vs >=90d), and explicit HTTP 400 validation errors.',
  },
  {
    id: 'H4',
    rule: '4. Design Dialogs to Yield Closure',
    status: 'PASS',
    evidence:
      '4-stage booking stepper (Room Hold -> Guest Details -> Stripe Checkout -> Verified Status) ending in authoritative receipt.',
  },
  {
    id: 'H5',
    rule: '5. Simple Error Handling & Prevention',
    status: 'PASS',
    evidence:
      'Client & service date guards prevent check-out <= check-in, in-flight button locks prevent double booking, and recovery UI handles EXPIRED holds.',
  },
  {
    id: 'H6',
    rule: '6. Permit Easy Reversal of Actions',
    status: 'PASS',
    evidence:
      'Step-back between Guest Details and Room Hold without losing draft state, 1-click filter reset, and CONFIRMED booking cancellation + refund.',
  },
  {
    id: 'H7',
    rule: '7. Support Internal Locus of Control',
    status: 'PASS',
    evidence:
      'Direct sorting, exact rating & price controls, saved companion CRUD, and interactive edge-case simulators (15m Expiry, Concurrent Row Lock).',
  },
  {
    id: 'H8',
    rule: '8. Reduce Short-Term Memory Load',
    status: 'PASS',
    evidence:
      'Sticky BookingSummary displays hotel, room, dates, nights, itemized GST breakdown, and live countdown across every checkout step.',
  },
];

const INITIAL_BENCHMARK = {
  targetMaxScreens: 6,
  actualScreens: 4,
  flowSteps: [
    { step: 1, screen: '/search', label: 'Hotel Search & Discovery' },
    { step: 2, screen: '/hotels/:id', label: 'Hotel Details & Room Selection' },
    { step: 3, screen: '/book/:bookingId', label: 'Room Hold + Guest Details + Stripe Modal' },
    { step: 4, screen: '/payments/:bookingId/status', label: 'Authoritative Payment Confirmation' },
  ],
};

const INITIAL_ISSUES = [
  {
    id: 'ISS-01',
    severity: 'Medium',
    observation: 'Users searching >90 days out wondered why prices differed slightly from near-term weekend rates.',
    resolution: 'Added explicit <90d Fast Path vs >=90d Full Inventory badge plus expandable Dynamic Pricing Formula breakdown per room.',
    status: 'Resolved',
  },
  {
    id: 'ISS-02',
    severity: 'High',
    observation: 'Duplicate companion names caused confusion during multi-guest checkout.',
    resolution: 'Added inline duplicate-name validation before submission matching the backend HTTP 400 constraint.',
    status: 'Resolved',
  },
];

export function SystemEvalProvider({ children }) {
  const [apiLogs, setApiLogs] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('architecture');
  const [toasts, setToasts] = useState([]);
  const [heuristics, setHeuristics] = useState(INITIAL_HEURISTICS);
  const [issues, setIssues] = useState(INITIAL_ISSUES);
  const [visitedScreens, setVisitedScreens] = useState(['/search']);

  useEffect(() => {
    return subscribeApiLogs((entry) => {
      setApiLogs((prev) => [entry, ...prev].slice(0, 40));
    });
  }, []);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const recordScreenVisit = useCallback((path) => {
    setVisitedScreens((prev) => (prev.includes(path) ? prev : [...prev, path]));
  }, []);

  const toggleHeuristicStatus = useCallback((id) => {
    setHeuristics((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, status: h.status === 'PASS' ? 'NEEDS_REVIEW' : 'PASS' }
          : h
      )
    );
  }, []);

  const addEvaluationIssue = useCallback(({ severity, observation, resolution }) => {
    const next = {
      id: `ISS-${String(Date.now()).slice(-3)}`,
      severity: severity || 'Medium',
      observation,
      resolution: resolution || 'Logged during jury usability session',
      status: resolution ? 'Resolved' : 'Open',
    };
    setIssues((prev) => [next, ...prev]);
  }, []);

  const clearApiLogs = useCallback(() => {
    setApiLogs([]);
  }, []);

  const value = useMemo(
    () => ({
      apiLogs,
      clearApiLogs,
      drawerOpen,
      setDrawerOpen,
      drawerTab,
      setDrawerTab,
      toasts,
      pushToast,
      dismissToast,
      heuristics,
      toggleHeuristicStatus,
      benchmark: INITIAL_BENCHMARK,
      issues,
      addEvaluationIssue,
      visitedScreens,
      recordScreenVisit,
    }),
    [
      apiLogs,
      clearApiLogs,
      drawerOpen,
      drawerTab,
      toasts,
      pushToast,
      dismissToast,
      heuristics,
      toggleHeuristicStatus,
      issues,
      addEvaluationIssue,
      visitedScreens,
      recordScreenVisit,
    ]
  );

  return (
    <SystemEvalContext.Provider value={value}>
      {children}
    </SystemEvalContext.Provider>
  );
}

export function useSystemEval() {
  const ctx = useContext(SystemEvalContext);
  if (!ctx) throw new Error('useSystemEval must be used inside SystemEvalProvider');
  return ctx;
}
