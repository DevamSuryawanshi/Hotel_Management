import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSystemEval } from '../context/SystemEvalContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useSystemEval();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-lg border bg-surface shadow-md text-sm transition-ui ${
              isError
                ? 'border-rose-300 text-rose-900'
                : isSuccess
                ? 'border-emerald-300 text-emerald-950'
                : 'border-hairline text-ink'
            }`}
          >
            {isError ? (
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-forest shrink-0 mt-0.5" />
            )}
            <p className="flex-1 text-xs leading-relaxed font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
