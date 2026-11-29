import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Info, X, ChevronRight } from 'lucide-react';

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'error' | 'info';
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss?: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2.5 max-w-[95vw] sm:max-w-md pointer-events-none">
      {toasts.map((toast) => {
        const bgClass =
          toast.type === 'success'
            ? 'bg-white/86 dark:bg-zinc-950/88 border-white/90 dark:border-emerald-400/25 text-slate-900 dark:text-white shadow-slate-900/10 dark:shadow-black/50'
            : toast.type === 'warning'
            ? 'bg-white/86 dark:bg-zinc-950/88 border-white/90 dark:border-amber-400/25 text-slate-900 dark:text-white shadow-slate-900/10 dark:shadow-black/50'
            : toast.type === 'info'
            ? 'bg-white/86 dark:bg-zinc-950/88 border-white/90 dark:border-sky-400/25 text-slate-900 dark:text-white shadow-slate-900/10 dark:shadow-black/50'
            : 'bg-white/86 dark:bg-zinc-950/88 border-white/90 dark:border-rose-400/25 text-slate-900 dark:text-white shadow-slate-900/10 dark:shadow-black/50';

        const Icon =
          toast.type === 'success'
            ? CheckCircle
            : toast.type === 'warning'
            ? AlertTriangle
            : toast.type === 'info'
            ? Info
            : XCircle;

        const iconColor =
          toast.type === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : toast.type === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : toast.type === 'info'
            ? 'text-sky-600 dark:text-sky-400'
            : 'text-rose-600 dark:text-rose-400';

        return (
          <div
            key={toast.id}
            className={`p-3.5 sm:p-4 rounded-2xl border ${bgClass} shadow-xl backdrop-blur-2xl flex items-start gap-3 w-full pointer-events-auto transition-all duration-300 animate-in slide-in-from-right-8`}
          >
            <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-extrabold text-xs sm:text-sm tracking-tight">{toast.title}</h4>
                {onDismiss && (
                  <button
                    type="button"
                    onClick={() => onDismiss(toast.id)}
                    className="p-1 -mr-1 -mt-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition cursor-pointer"
                    title="Tutup Notifikasi"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-[11px] sm:text-xs mt-1 leading-relaxed text-slate-600 dark:text-slate-300 break-words font-medium">
                {toast.message}
              </p>

              {toast.action && (
                <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      toast.action?.onClick();
                      if (onDismiss) onDismiss(toast.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold text-white dark:text-slate-950 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 shadow-sm transition active:scale-95 cursor-pointer"
                  >
                    <span>{toast.action.label}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 italic">Klik untuk inspeksi</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
