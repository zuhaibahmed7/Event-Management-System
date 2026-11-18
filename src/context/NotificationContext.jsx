import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, subscribeStore } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const NotificationContext = createContext(null);
const MAX_TIMEOUT_MS = 2147483647;

export function NotificationProvider({ children }) {
  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const checkDueReminders = useCallback(
    async (notifyToast = false) => {
      if (isGuest || !user?.id) return;
      const triggered = await api.processDueReminders(user.id);
      if (notifyToast && triggered.length > 0) {
        triggered.forEach((notif) => {
          showToast({
            title: notif.title,
            description: notif.message,
            type: 'info',
          });
        });
      }
    },
    [isGuest, user?.id, showToast]
  );

  const refresh = useCallback(async () => {
    if (isGuest || !user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    setLoading(true);
    try {
      await api.processDueReminders(user.id);
      const list = await api.getNotifications(user.id);
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.read).length);
    } finally {
      setLoading(false);
    }
  }, [isGuest, user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (isGuest || !user?.id) return undefined;

    let timerId = null;
    const scheduleNext = () => {
      if (timerId) clearTimeout(timerId);
      const nextDelta = api.getNextDueReminderMsSync(user.id);
      if (nextDelta !== null) {
        const waitMs = Math.min(MAX_TIMEOUT_MS, Math.max(250, nextDelta));
        timerId = setTimeout(() => {
          checkDueReminders(true);
        }, waitMs);
      }
    };

    scheduleNext();
    const intervalId = setInterval(() => {
      checkDueReminders(true);
    }, 30000);

    const unsub = subscribeStore(() => {
      setUnreadCount(api.getUnreadCountSync(user.id));
      api.getNotifications(user.id).then(setNotifications);
      scheduleNext();
    });

    return () => {
      if (timerId) clearTimeout(timerId);
      clearInterval(intervalId);
      unsub();
    };
  }, [isGuest, user?.id, checkDueReminders]);

  const markRead = useCallback(
    async (notifId) => {
      if (!user?.id) return;
      await api.markNotificationRead(user.id, notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    },
    [user?.id]
  );

  const markAllRead = useCallback(async () => {
    if (!user?.id) return;
    await api.markAllNotificationsRead(user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }, [user?.id]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        refresh,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
