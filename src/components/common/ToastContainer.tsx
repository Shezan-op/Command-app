import React from 'react';
import { useToast } from '@/hooks/useToast';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-6 right-3 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const icon = {
          success: <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />,
          error: <AlertCircle size={16} className="text-red-400 shrink-0" />,
          warning: <AlertTriangle size={16} className="text-amber-400 shrink-0" />,
          info: <Info size={16} className="text-blue-400 shrink-0" />,
        }[t.type || 'info'];

        const border = {
          success: 'border-emerald-500/30 bg-bg-secondary/95',
          error: 'border-red-500/30 bg-bg-secondary/95',
          warning: 'border-amber-500/30 bg-bg-secondary/95',
          info: 'border-blue-500/30 bg-bg-secondary/95',
        }[t.type || 'info'];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-xl backdrop-blur-md text-xs sm:text-sm text-fg-primary ${border} animate-in slide-in-from-bottom-2 duration-150`}
          >
            <div className="flex items-center gap-2.5">
              {icon}
              <span className="font-medium">{t.text}</span>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="text-fg-muted hover:text-fg-primary p-1 rounded"
              aria-label="Dismiss toast"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
