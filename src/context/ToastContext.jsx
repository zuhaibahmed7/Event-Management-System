import React, { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

let toastCounter = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = '', type = 'info', emailSimulated = '', duration = 4500 }) => {
      const id = `toast-${toastCounter++}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, title, description, type, emailSimulated },
      ]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
