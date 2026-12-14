import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const borderTone =
            toast.tone === 'success'
              ? 'border-success/40'
              : toast.tone === 'error'
              ? 'border-error/40'
              : toast.tone === 'warning'
              ? 'border-warning/40'
              : 'border-secondary/40';

          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'error'
              ? AlertCircle
              : toast.tone === 'warning'
              ? AlertTriangle
              : Info;

          const iconColor =
            toast.tone === 'success'
              ? 'text-success'
              : toast.tone === 'error'
              ? 'text-error'
              : toast.tone === 'warning'
              ? 'text-warning'
              : 'text-secondary';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              role="status"
              className={`pointer-events-auto rounded-md bg-surface-container-high/95 backdrop-blur-md border ${borderTone} px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm shadow-xl`}
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                <span className="font-body text-body-sm text-on-surface truncate">
                  {toast.message}
                </span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-outline hover:text-on-surface transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
