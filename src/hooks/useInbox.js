import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchInbox,
  markAllInboxRead,
  markInboxItemRead,
  resolveInboxItem,
} from '../services/inboxApi';
import { inboxCounts } from '../services/inboxState';

export function useInbox(user, isAdmin) {
  const userKey = user?.id ? `${user.id}:${isAdmin ? 'admin' : 'member'}` : '';
  const [state, setState] = useState({ key: '', items: [], fallback: false, error: '' });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!userKey) return;
    let active = true;
    fetchInbox(isAdmin)
      .then(({ items, fallback }) => {
        if (!active) return;
        setState({ key: userKey, items, fallback, error: '' });
      })
      .catch((err) => {
        if (!active) return;
        setState({ key: userKey, items: [], fallback: false, error: err?.message || 'Unable to load inbox.' });
      });
    return () => { active = false; };
  }, [userKey, isAdmin, revision]);

  const items = useMemo(
    () => (state.key === userKey ? state.items : []),
    [state.key, state.items, userKey],
  );
  const loading = Boolean(userKey) && state.key !== userKey;
  const fallback = state.key === userKey ? state.fallback : false;
  const error = state.key === userKey ? state.error : '';
  const counts = useMemo(() => inboxCounts(items), [items]);

  const markRead = useCallback(async (id, read = true) => {
    const timestamp = read ? new Date().toISOString() : null;
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (String(item.id) === String(id) ? { ...item, read_at: timestamp } : item)),
    }));
    try {
      await markInboxItemRead(id, read);
    } catch {
      // Optimistic state kept; user can refresh if needed
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.read_at ? item : { ...item, read_at: nowIso })),
    }));
    try {
      await markAllInboxRead();
    } catch {
      // Optimistic state kept
    }
  }, []);

  const resolveItem = useCallback(async (id) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (
        String(item.id) === String(id)
          ? { ...item, resolved_at: nowIso, read_at: item.read_at || nowIso }
          : item
      )),
    }));
    try {
      await resolveInboxItem(id);
    } catch {
      // Optimistic state kept
    }
  }, []);

  const refresh = useCallback(() => setRevision((v) => v + 1), []);

  return {
    items,
    counts,
    loading,
    fallback,
    error,
    markRead,
    markAllRead,
    resolveItem,
    refresh,
  };
}
