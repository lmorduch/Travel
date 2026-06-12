// ABOUTME: Auth state hook — fetches current user and exposes login/logout
// ABOUTME: Uses Google Identity Services for the sign-in flow

import { useState, useEffect, useCallback } from 'react';
import { api } from '../api.js';

export function useAuth() {
  const [user, setUser] = useState(undefined); // undefined = loading, null = logged out

  const fetchMe = useCallback(async () => {
    try {
      const me = await api.auth.me();
      setUser(me);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  const loginWithGoogle = useCallback(async (idToken) => {
    const { user } = await api.auth.google(idToken);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
  }, []);

  return { user, loginWithGoogle, logout, refetch: fetchMe };
}
