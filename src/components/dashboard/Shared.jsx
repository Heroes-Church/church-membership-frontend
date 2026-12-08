import { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import Skeleton from '../common/Skeleton';

export function useDashboardData(path, revision = 0) {
  const [state, setState] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/v1/' + path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setState({ path, revision, data }); })
      .catch(error => { if (!controller.signal.aborted) setState({ path, revision, error: error.message }); });
    return () => controller.abort();
  }, [path, revision]);
  return state.path === path && state.revision === revision ? state : {};
}

export function Card({ title, children, icon: Icon, wide = false, variant = 'default', className = '' }) {
  const dashboard = variant === 'dashboard';
  return <section className={`min-w-0 ${dashboard ? 'rounded-[var(--radius)] border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6' : 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6'} ${wide ? "md:col-span-2" : ""} ${className}`}>
    <h3 className={`mb-4 flex items-center gap-3 text-base font-semibold ${dashboard ? 'text-card-foreground' : 'text-gray-900'}`}>{Icon && <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${dashboard ? 'bg-heroes-light text-heroes-green' : 'bg-heroes-light text-heroes-dark'}`}><Icon size={18} aria-hidden="true"/></span>}{title}</h3>
    <div className={`space-y-3 text-sm ${dashboard ? 'text-muted-foreground' : 'text-gray-700'}`}>{children}</div>
  </section>;
}

export function Action({ children, variant = 'default', ...props }) {
  const dashboard = variant === 'dashboard';
  const className = dashboard
    ? 'mr-2 mb-1 inline-flex min-h-10 items-center rounded-[var(--radius)] border border-border bg-card px-3 py-2 text-left font-semibold text-card-foreground shadow-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
    : 'mr-2 mb-1 inline-flex min-h-10 items-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-left font-semibold text-heroes-dark shadow-sm hover:bg-heroes-light focus-visible:outline-2 focus-visible:outline-heroes-green disabled:opacity-50';
  return <button type="button" className={className} {...props}>{children}</button>;
}

export function date(value, zone, includeTime = false) {
  if (!value) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-PH', { timeZone: zone, dateStyle: 'medium', ...(includeTime ? {timeStyle:'short'} : {}) }).format(new Date(value));
}

export function Mutation({ label, path, body, after }) {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function run() {
    setBusy(true);
    try {
      const result = await apiRequest('/api/v1/' + path, { method:'POST', body });
      if (result?.data?.delivery && result.data.delivery !== 'sent') {
        setMessage('Activation delivery: ' + result.data.delivery.replaceAll('_',' '));
        return;
      }
      setMessage('Saved.');
      after?.();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <><Action disabled={busy} onClick={run}>{busy ? 'Saving…' : label}</Action><span role="status">{message}</span></>;
}

export function Status({ error }) {
  if (error) return <p role="alert">{error}</p>;
  return (
    <div role="status" aria-busy="true" className="space-y-2">
      <span className="sr-only">Loading data</span>
      <Skeleton className="h-4 w-40 max-w-full" />
      <Skeleton className="h-4 w-3/4 max-w-full" />
    </div>
  );
}
