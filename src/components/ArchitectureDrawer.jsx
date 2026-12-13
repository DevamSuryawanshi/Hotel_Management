import React, { useState } from 'react';
import { CheckCircle2, Download, Layers, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSystemEval } from '../context/SystemEvalContext';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

const DESIGN_PATTERNS = [
  {
    name: 'Layered Architecture',
    detail: 'Pages -> Components -> Contexts -> /api/v1 Services -> Relational Store (9 tables).',
  },
  {
    name: 'CQRS Search Routing',
    detail: '<90d queries read precomputed hotel_min_price; >=90d scans full inventory.',
  },
  {
    name: 'Decorator / Strategy Pricing',
    detail: 'Price = BasePrice * s_d (surge) * o_d (1.2 if >80%) * u_d (1.15 if <=7d) * h_d (1.5 holiday).',
  },
  {
    name: 'Booking State Machine',
    detail: 'RESERVED (15m lock) -> GUESTS_ADDED -> PAYMENT_PENDING -> CONFIRMED / EXPIRED / CANCELLED.',
  },
  {
    name: 'Server-Authoritative Checkout',
    detail: 'PaymentStatusPage fetches bookingApi.getStatus(), never trusting URL query params.',
  },
];

const TRADE_OFFS = [
  'Assignment 2 Gap Mitigation: Search excludes guest-count filtering per backend contract (Section 4.3 & 14.1).',
  'Webhook Authority: Stripe redirects are untrusted; final state relies exclusively on /bookings/:id/status.',
  'Conscious Trade-off: <90d hotel_min_price sacrifices per-night room-count granularity on search cards for O(1) index speed, verified at HotelDetails.',
];

export function ArchitectureDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    drawerTab,
    setDrawerTab,
    apiLogs,
    clearApiLogs,
    heuristics,
    toggleHeuristicStatus,
    benchmark,
    issues,
    addEvaluationIssue,
    visitedScreens,
    pushToast,
  } = useSystemEval();
  const { simulateExpiredToken, claims } = useAuth();

  const [newSeverity, setNewSeverity] = useState('Medium');
  const [newObservation, setNewObservation] = useState('');
  const [newResolution, setNewResolution] = useState('');

  const handleAddIssue = (e) => {
    e.preventDefault();
    if (!newObservation.trim()) return;
    addEvaluationIssue({
      severity: newSeverity,
      observation: newObservation.trim(),
      resolution: newResolution.trim(),
    });
    setNewObservation('');
    setNewResolution('');
    pushToast('Usability observation logged.', 'success');
  };

  const exportEvaluation = (format) => {
    const payload = {
      exportedAt: new Date().toISOString(),
      benchmark,
      visitedScreens,
      heuristics,
      issues,
    };

    let content = '';
    let filename = '';
    let mime = '';

    if (format === 'json') {
      content = JSON.stringify(payload, null, 2);
      filename = 'atithya-usability-evaluation.json';
      mime = 'application/json';
    } else {
      const lines = [
        '# Atithya — CO3 Usability & Architecture Evaluation Report',
        `Exported: ${payload.exportedAt}`,
        '',
        '## 1. Task Completion & Screen-Count Benchmark (NFR15)',
        `- Target Max Screens: <= ${benchmark.targetMaxScreens}`,
        `- Actual Flow Screens: ${benchmark.actualScreens} (Search -> Details -> Booking -> Payment Status)`,
        `- Visited Routes This Session: ${visitedScreens.join(', ')}`,
        '',
        "## 2. Heuristic Evaluation (Shneiderman's 8 Golden Rules)",
        ...heuristics.map((h) => `- [${h.status}] **${h.rule}**: ${h.evidence}`),
        '',
        '## 3. Issue & Improvement Log',
        ...issues.map(
          (i) => `- **${i.id}** (${i.severity} | ${i.status}): ${i.observation} -> *${i.resolution}*`
        ),
      ];
      content = lines.join('\n');
      filename = 'atithya-usability-evaluation.md';
      mime = 'text/markdown';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Exported ${filename}`, 'success');
  };

  return (
    <Modal
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      title="Design & Usability Lab"
      subtitle="Assignment 2 Architecture Inspector & CO3 Heuristic Evaluation Suite"
      variant="drawer"
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col h-full">
        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-hairline flex gap-2 bg-surface">
          <button
            type="button"
            onClick={() => setDrawerTab('architecture')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-ui ${
              drawerTab === 'architecture'
                ? 'border-terracotta text-ink'
                : 'border-transparent text-slate-muted hover:text-ink'
            }`}
          >
            1. Architecture & Pattern Inspector
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('usability')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-ui ${
              drawerTab === 'usability'
                ? 'border-terracotta text-ink'
                : 'border-transparent text-slate-muted hover:text-ink'
            }`}
          >
            2. Usability Testing & Tracker (CO3)
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
          {drawerTab === 'architecture' ? (
            <>
              {/* 3-Tier Layered Flow Diagram */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-forest" />
                    3-Tier Layered Frontend Architecture
                  </h3>
                  {claims && (
                    <button
                      type="button"
                      onClick={() => {
                        simulateExpiredToken();
                        pushToast(
                          'JWT marked expired — next API call will trigger automatic silent refresh!',
                          'info'
                        );
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline text-[11px] font-mono text-terracotta hover:bg-alabaster transition-ui"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Test JWT Refresh
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-3 rounded border border-hairline bg-alabaster">
                    <p className="font-semibold text-forest">1. Presentation Layer</p>
                    <p className="text-slate-muted mt-1">
                      `src/pages/*` & `src/components/*` (One-way props down, callbacks up)
                    </p>
                  </div>
                  <div className="p-3 rounded border border-hairline bg-alabaster">
                    <p className="font-semibold text-forest">2. State & /api/v1 Client</p>
                    <p className="text-slate-muted mt-1">
                      `AuthContext` JWT claims + `apiClient.js` envelope unwrap & 401 refresh
                    </p>
                  </div>
                  <div className="p-3 rounded border border-hairline bg-alabaster">
                    <p className="font-semibold text-forest">3. Relational Mock DB</p>
                    <p className="text-slate-muted mt-1">
                      9 PostgreSQL-mirrored entities (`hotel`, `room`, `inventory`, `booking`, etc.)
                    </p>
                  </div>
                </div>
              </section>

              {/* Design Patterns */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                  Implemented Design Patterns
                </h3>
                <div className="divide-y divide-hairline border border-hairline rounded">
                  {DESIGN_PATTERNS.map((p) => (
                    <div key={p.name} className="p-3 bg-surface">
                      <p className="text-xs font-semibold text-ink">{p.name}</p>
                      <p className="text-xs text-slate-muted mt-0.5">{p.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Trade-offs */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                  Assignment 2 Architectural Trade-offs & Gaps
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-muted bg-alabaster border border-hairline rounded p-3">
                  {TRADE_OFFS.map((t, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-terracotta font-mono">•</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Live API Request Log */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                    Live `/api/v1` Request & Envelope Log ({apiLogs.length})
                  </h3>
                  <button
                    type="button"
                    onClick={clearApiLogs}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-muted hover:text-ink"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                </div>

                {apiLogs.length === 0 ? (
                  <p className="text-xs text-slate-muted p-4 border border-hairline rounded text-center">
                    Perform any search, booking, or role switch to inspect live REST envelopes.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {apiLogs.map((log) => (
                      <details
                        key={log.id}
                        className="border border-hairline rounded bg-surface overflow-hidden"
                      >
                        <summary className="px-3 py-2 cursor-pointer flex items-center justify-between gap-2 text-xs hover:bg-alabaster">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-mono font-semibold px-1.5 py-0.5 rounded text-[11px] ${
                                log.status >= 400
                                  ? 'bg-rose-50 text-rose-800'
                                  : 'bg-emerald-50 text-emerald-900'
                              }`}
                            >
                              {log.status}
                            </span>
                            <span className="font-mono font-semibold text-forest">
                              {log.method}
                            </span>
                            <span className="font-mono text-ink truncate">
                              {log.endpoint}
                            </span>
                            {log.tokenRefreshed && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                REFRESHED
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] text-slate-muted shrink-0">
                            {log.durationMs}ms
                          </span>
                        </summary>
                        <div className="p-3 border-t border-hairline bg-alabaster space-y-2 text-[11px]">
                          {log.patternNote && (
                            <p className="text-forest font-medium">
                              Pattern: {log.patternNote}
                            </p>
                          )}
                          <pre className="font-mono overflow-x-auto p-2 rounded bg-surface border border-hairline text-[11px] leading-relaxed text-ink">
                            {JSON.stringify(
                              {
                                timestamp: log.envelope.timestamp,
                                msg: log.envelope.msg,
                                dataPreview: Array.isArray(log.envelope.data)
                                  ? `[Array(${log.envelope.data.length})]`
                                  : log.envelope.data,
                              },
                              null,
                              2
                            )}
                          </pre>
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              {/* Export Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded border border-hairline bg-alabaster">
                <div className="text-xs">
                  <p className="font-semibold text-ink">CO3 Evaluation Artifact Export</p>
                  <p className="text-slate-muted">
                    Download heuristic sheet, NFR15 benchmark, & issue log.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => exportEvaluation('json')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-hairline bg-surface text-xs font-medium text-ink hover:bg-alabaster transition-ui"
                  >
                    <Download className="w-3.5 h-3.5" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => exportEvaluation('md')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-forest text-white text-xs font-medium hover:bg-forest-light transition-ui"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Markdown
                  </button>
                </div>
              </div>

              {/* Method 2: NFR15 Benchmark */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                  Method 1: Task Completion & Screen-Count Benchmark (NFR15)
                </h3>
                <div className="p-4 rounded border border-hairline bg-surface space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-muted">
                      Search-to-Confirmed-Payment Screen Count
                    </span>
                    <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-900 border border-emerald-200">
                      {benchmark.actualScreens} Screens (Target &lt;= {benchmark.targetMaxScreens})
                    </span>
                  </div>
                  <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {benchmark.flowSteps.map((s) => (
                      <li
                        key={s.step}
                        className="p-2.5 rounded border border-hairline bg-alabaster text-xs"
                      >
                        <span className="font-mono font-semibold text-terracotta">
                          Screen {s.step}:
                        </span>{' '}
                        <span className="font-medium text-ink">{s.label}</span>
                        <div className="font-mono text-[11px] text-slate-muted mt-0.5">
                          {s.screen}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>

              {/* Method 1: Shneiderman's 8 Golden Rules */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                  Method 2: Heuristic Evaluation (Shneiderman&apos;s 8 Golden Rules)
                </h3>
                <div className="divide-y divide-hairline border border-hairline rounded">
                  {heuristics.map((h) => (
                    <div key={h.id} className="p-3 bg-surface flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-ink">{h.rule}</p>
                        <p className="text-xs text-slate-muted leading-relaxed">{h.evidence}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleHeuristicStatus(h.id)}
                        title="Click to toggle status during jury review"
                        className="shrink-0"
                      >
                        <StatusBadge status={h.status} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Issue & Improvement Log */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                  Usability Feedback & Issue Log
                </h3>
                <div className="space-y-2">
                  {issues.map((issue) => (
                    <div
                      key={issue.id}
                      className="p-3 rounded border border-hairline bg-surface text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-ink">
                          {issue.id} · {issue.severity}
                        </span>
                        <StatusBadge status={issue.status === 'Resolved' ? 'CONFIRMED' : 'RESERVED'} label={issue.status} />
                      </div>
                      <p className="text-ink">{issue.observation}</p>
                      <p className="text-slate-muted">Resolution: {issue.resolution}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddIssue} className="p-3 rounded border border-hairline bg-alabaster space-y-2">
                  <p className="text-xs font-semibold text-ink">Log New Jury Observation</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <label className="block">
                      <span className="text-[11px] text-slate-muted">Severity</span>
                      <select
                        value={newSeverity}
                        onChange={(e) => setNewSeverity(e.target.value)}
                        className="mt-1 w-full rounded border border-hairline bg-surface px-2.5 py-1.5 text-xs"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-[11px] text-slate-muted">Observation</span>
                      <input
                        type="text"
                        value={newObservation}
                        onChange={(e) => setNewObservation(e.target.value)}
                        placeholder="e.g., Timer readability on mobile viewport..."
                        className="mt-1 w-full rounded border border-hairline bg-surface px-2.5 py-1.5 text-xs"
                      />
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-[11px] text-slate-muted">Action / Resolution (optional)</span>
                    <input
                      type="text"
                      value={newResolution}
                      onChange={(e) => setNewResolution(e.target.value)}
                      placeholder="Proposed improvement..."
                      className="mt-1 w-full rounded border border-hairline bg-surface px-2.5 py-1.5 text-xs"
                    />
                  </label>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-terracotta text-white text-xs font-medium hover:bg-terracotta-hover transition-ui"
                  >
                    Add Observation
                  </button>
                </form>
              </section>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
