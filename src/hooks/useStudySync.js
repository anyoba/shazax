import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { getAuthHeaders } from '../services/apiClient';
import { enqueue, readCache, reconcile, studyAction } from '../utils/studyCache.mjs';
import { validId } from '../utils/studyChanges.mjs';

const legacyKey = 'learn_completed_resources';
function legacyIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(legacyKey));
    return Array.isArray(ids) ? [...new Set(ids.filter(validId))] : [];
  } catch { return []; }
}

export function useStudySync(account, userId) {
  const { getToken } = useAuth();
  const token = useRef(getToken);
  token.current = getToken;
  const load = useCallback(() => readCache(localStorage.getItem(account)), [account]);
  const [state, setState] = useState(() => {
    try { return load(); } catch { return readCache(null); }
  });
  const [status, setStatus] = useState('loading');
  const [legacy, setLegacy] = useState(legacyIds);
  const trigger = useRef(() => {});
  const save = useCallback(next => {
    localStorage.setItem(account, JSON.stringify(next));
    setState(next);
  }, [account]);

  const dispatch = useCallback(action => {
    if (!account) return;
    try {
      const previous = load();
      const next = studyAction(previous, action);
      if (next === previous) return;
      save(next);
      if (next.pending.length) trigger.current(250);
    } catch { setStatus('storage'); }
  }, [account, load, save]);

  function importProgress() {
    try {
      const ids = legacyIds();
      if (!account || !ids.length) return;
      save(enqueue(load(), ids.map(resourceId => ({ kind: 'done', resourceId, active: true }))));
      localStorage.removeItem(legacyKey);
      setLegacy([]);
      trigger.current(0);
    } catch { setStatus('storage'); }
  }

  useEffect(() => {
    if (!account || !userId) return;
    let closed = false;
    let timer, retry, busy = false, again = false;
    const controller = new AbortController();
    async function exchange() {
      if (closed) return;
      do {
        const sent = load().pending.slice(0, 60);
        const headers = await getAuthHeaders(token.current);
        if (closed) return;
        const response = await fetch('/api/study', {
          method: sent.length ? 'POST' : 'GET',
          headers: { ...headers, 'X-Study-Account': userId, 'Content-Type': 'application/json' },
          body: sent.length ? JSON.stringify(sent.map(op => op.change)) : undefined,
          signal: typeof AbortSignal.any === 'function'
            ? AbortSignal.any([controller.signal, AbortSignal.timeout(20000)])
            : controller.signal, cache: 'no-store', credentials: 'omit',
        });
        if (!response.ok) throw new Error(response.status === 503 ? 'Unavailable' : 'Sync failed');
        const remote = await response.json();
        if (closed) return;
        const next = reconcile(load(), remote, sent);
        save(next);
        if (!next.pending.length) break;
      } while (!closed);
    }

    async function run() {
      if (closed) return;
      if (busy) { again = true; return; }
      busy = true;
      clearTimeout(retry);
      setStatus('loading');
      try {
        if (navigator.locks) await navigator.locks.request(account, exchange);
        else await exchange();
        if (!closed) setStatus('ok');
      } catch (error) {
        if (!closed) {
          setStatus('offline');
          retry = setTimeout(() => {
            if (document.visibilityState === 'visible') run();
          }, error?.message === 'Unavailable' ? 300000 : 60000);
        }
      } finally {
        busy = false;
        if (again && !closed) { again = false; schedule(400); }
      }
    }
    function schedule(delay = 0) {
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    }
    function refresh() {
      if (document.visibilityState === 'visible') schedule(100);
    }
    function changed(event) {
      if (event.key === legacyKey || !event.key) setLegacy(legacyIds());
      if (event.key === account || !event.key) {
        try {
          const next = load();
          setState(next);
          if (next.pending.length) schedule(1200);
          else if (!event.newValue) schedule();
          else setStatus('ok');
        } catch { setStatus('storage'); }
      }
    }
    trigger.current = schedule;
    schedule();
    window.addEventListener('storage', changed);
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      closed = true;
      controller.abort();
      clearTimeout(timer);
      clearTimeout(retry);
      window.removeEventListener('storage', changed);
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [account, userId, load, save]);

  return { state, dispatch, status, legacy, importProgress, refresh: () => trigger.current(0) };
}
