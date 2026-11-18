import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_PRESETS, USER_ROLES } from '../config/brand.js';
import { api, subscribeStore } from '../services/api.js';

const AuthContext = createContext(null);

const GUEST_SESSION = {
  id: null,
  name: 'Guest Visitor',
  email: '',
  role: USER_ROLES.GUEST,
  department: 'Public Campus Access',
  organization: 'Visitor',
  active: true,
  organizerApproved: false,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(GUEST_SESSION);
  const [loading, setLoading] = useState(false);

  const syncCurrentUser = useCallback(async (userId) => {
    if (!userId) {
      setUser(GUEST_SESSION);
      return GUEST_SESSION;
    }
    const fresh = await api.getUserById(userId);
    if (fresh) {
      setUser(fresh);
      return fresh;
    }
    setUser(GUEST_SESSION);
    return GUEST_SESSION;
  }, []);

  // Keep user state synced if admin approves/updates current account
  useEffect(() => {
    const unsub = subscribeStore(() => {
      if (user?.id) {
        api.getUserById(user.id).then((fresh) => {
          if (fresh) setUser(fresh);
        });
      }
    });
    return unsub;
  }, [user?.id]);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const loggedIn = await api.login(credentials);
      setUser(loggedIn);
      return loggedIn;
    } finally {
      setLoading(false);
    }
  }, []);

  const signup = useCallback(async (payload) => {
    setLoading(true);
    try {
      const res = await api.signup(payload);
      setUser(res.user);
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(GUEST_SESSION);
  }, []);

  const switchDemoRole = useCallback(
    async (presetKey) => {
      const preset = DEMO_PRESETS.find((p) => p.key === presetKey);
      if (!preset) return GUEST_SESSION;
      if (!preset.userId) {
        setUser(GUEST_SESSION);
        return GUEST_SESSION;
      }
      setLoading(true);
      try {
        return await syncCurrentUser(preset.userId);
      } finally {
        setLoading(false);
      }
    },
    [syncCurrentUser]
  );

  const updateProfile = useCallback(
    async (updates) => {
      if (!user?.id) throw new Error('Sign in required.');
      const updated = await api.updateProfile(user.id, updates);
      setUser(updated);
      return updated;
    },
    [user?.id]
  );

  const isGuest = !user || user.role === USER_ROLES.GUEST;

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest,
        loading,
        login,
        signup,
        logout,
        switchDemoRole,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
