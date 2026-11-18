import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Inbox, RefreshCw, X, XCircle } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import { toastVariants } from '../../motion/presets.js';

export function LoadingSkeleton({ variant = 'cards', count = 6 }) {
  if (variant === 'table') {
    return (
      <div className="stack-v" style={{ gap: 12 }} aria-busy="true" aria-label="Loading records">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="skeleton-box"
            style={{ height: 52, width: '100%', borderRadius: 'var(--radius-md)' }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid-events" aria-busy="true" aria-label="Loading events">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="event-card" style={{ padding: 0 }}>
          <div className="skeleton-box" style={{ aspectRatio: '16 / 9', borderRadius: 0 }} />
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="skeleton-box" style={{ height: 14, width: '42%' }} />
            <div className="skeleton-box" style={{ height: 22, width: '88%' }} />
            <div className="skeleton-box" style={{ height: 14, width: '70%' }} />
            <div className="skeleton-box" style={{ height: 36, width: '100%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, description, action, icon: Icon = Inbox }) {
  return (
    <div className="state-box">
      <div className="state-icon" aria-hidden="true">
        <Icon size={24} />
      </div>
      <div>
        <h3 style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>{title}</h3>
        {description && (
          <p style={{ color: 'var(--text-secondary)', marginTop: 6, maxWidth: '46ch' }}>
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  description = 'Something interrupted the request. Please try again.',
  onRetry,
}) {
  return (
    <div className="state-box" role="alert">
      <div
        className="state-icon"
        style={{
          background: 'var(--status-error-bg)',
          borderColor: 'var(--status-error-border)',
          color: 'var(--status-error)',
        }}
        aria-hidden="true"
      >
        <AlertTriangle size={24} />
      </div>
      <div>
        <h3 style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>{title}</h3>
        <p style={{ color: 'var(--text-secondary)', marginTop: 6, maxWidth: '46ch' }}>
          {description}
        </p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

const TOAST_ICONS = {
  success: { Icon: CheckCircle2, color: 'var(--status-success)' },
  warning: { Icon: AlertTriangle, color: 'var(--status-warning)' },
  error: { Icon: XCircle, color: 'var(--status-error)' },
  info: { Icon: Info, color: 'var(--status-info)' },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const cfg = TOAST_ICONS[toast.type] || TOAST_ICONS.info;
          const Icon = cfg.Icon;
          return (
            <motion.div
              key={toast.id}
              className={`toast-item toast-item--${toast.type}`}
              variants={toastVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              role="status"
            >
              <Icon size={19} style={{ color: cfg.color, flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div className="toast-content">
                <div className="toast-title">{toast.title}</div>
                {toast.description && <div className="toast-desc">{toast.description}</div>}
                {toast.emailSimulated && (
                  <div className="toast-email-note">{toast.emailSimulated}</div>
                )}
              </div>
              <button
                type="button"
                className="btn-icon"
                style={{ width: 28, height: 28, minHeight: 28 }}
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
