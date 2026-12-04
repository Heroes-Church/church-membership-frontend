import { useEffect, useRef, useState } from 'react';
import { apiRequest, clearToken, getJson, getToken } from '../services/api';
import { normalizeUser } from '../services/authorization';
import { serializeRefresh } from '../services/authorizationRefresh';

export function useAuthorization(pathname) {
  const [token, setToken] = useState(getToken);
  const [snapshot, setSnapshot] = useState(null);
  const latestRefresh = useRef(0);

  useEffect(() => {
    const syncToken = () => {
      const next = getToken();
      setToken(next);
      setSnapshot(previous => previous?.token === next ? previous : null);
    };
    window.addEventListener('heroes-session-changed', syncToken);
    window.addEventListener('storage', syncToken);
    return () => {
      window.removeEventListener('heroes-session-changed', syncToken);
      window.removeEventListener('storage', syncToken);
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    let reviewedDenial = false;

    const refresh = serializeRefresh(async (force) => {
      if (!active || getToken() !== token) return;
      if (!force && Date.now() - latestRefresh.current < 3000) return;
      latestRefresh.current = Date.now();
      try {
        const user = normalizeUser(await getJson('/api/v1/auth/me', { token }));
        if (!user) throw new Error('The server did not return an account.');
        if (active && getToken() === token) {
          setSnapshot(previous => ({
            token, pathname, status: 'authenticated',
            user: JSON.stringify(previous?.user) === JSON.stringify(user) ? previous.user : user,
          }));
        }
      } catch (error) {
        if (active && getToken() === token) {
          setSnapshot({ token, pathname, status: error.status === 403 ? 'unauthorized' : 'error', error });
        }
      }
    });

    const onFocus = () => { void refresh(); };
    const onChange = () => { void refresh(true); };
    const onDenied = () => {
      if (reviewedDenial) return;
      reviewedDenial = true;
      void refresh(true);
    };
    void refresh(true);
    window.addEventListener('focus', onFocus);
    window.addEventListener('heroes-access-denied', onDenied);
    window.addEventListener('heroes-access-changed', onChange);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('heroes-access-denied', onDenied);
      window.removeEventListener('heroes-access-changed', onChange);
    };
  }, [pathname, token]);

  async function signOut() {
    const signedOutToken = getToken();
    clearToken();
    if (signedOutToken) {
      await apiRequest('/api/v1/auth/logout', { method: 'POST', token: signedOutToken });
    }
  }

  const status = !token ? 'unauthenticated'
    : snapshot?.token === token && snapshot.pathname === pathname ? snapshot.status : 'loading';
  const workspaceUser = token && snapshot?.token === token && snapshot.status === 'authenticated' ? snapshot.user : null;
  return { status, user: status === 'authenticated' ? snapshot.user : null, workspaceUser, signOut,
    retry: () => window.dispatchEvent(new Event('heroes-access-changed')) };
}
