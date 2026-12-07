import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ToastItem {
  id: string;
  kind: 'success' | 'warning' | 'error';
  title: string;
  detail: string;
}

export function ToastRegion({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex w-[min(370px,calc(100vw-2rem))] flex-col gap-2.5"
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const isError = t.kind === 'error';
          const isWarn = t.kind === 'warning';
          const duration = t.kind === 'success' ? 4 : 6;
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={
                isError
                  ? { opacity: 1, y: 0, scale: 1, x: [0, -4, 4, -2, 0] }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.28 }}
              role={isError ? 'alert' : 'status'}
              className="relative overflow-hidden rounded-xl border border-border bg-card p-3.5 shadow-elevated flex items-start gap-3"
            >
              <div
                className={cn(
                  'h-9 w-9 rounded-full grid place-items-center shrink-0',
                  t.kind === 'success' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
                  isWarn && 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
                  isError && 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                )}
              >
                {t.kind === 'success' && <CheckCircle2 className="h-5 w-5" />}
                {isWarn && <AlertTriangle className="h-5 w-5" />}
                {isError && <XCircle className="h-5 w-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-foreground">{t.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5 leading-snug">{t.detail}</div>
              </div>
              <button
                onClick={() => onDismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              {!isError ? (
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration, ease: 'linear' }}
                  style={{ originX: 0 }}
                  className={cn(
                    'absolute bottom-0 left-0 right-0 h-[3px]',
                    t.kind === 'success' ? 'bg-emerald-500' : 'bg-amber-500'
                  )}
                />
              ) : (
                <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-rose-500" />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
