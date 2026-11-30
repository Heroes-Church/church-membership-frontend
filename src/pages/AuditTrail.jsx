import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import './AuditTrail.css';

const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');
const label = value => String(value).replace(/[._]/g, ' ');
const actions = {
  'auth.login': 'Signed in', 'auth.logout': 'Signed out', 'auth.login_failed': 'Sign-in attempt failed',
  'auth.otp_rejected': 'Verification code rejected', 'account.created': 'Created an account',
  'attendance.opened': 'Opened attendance', 'attendance.closed': 'Closed attendance',
  'attendance.checked_in': 'Checked in a member', 'family.attached': 'Added a member to a family',
  'family.detached': 'Removed a member from a family', 'user.role_changed': 'Changed an account role',
  'user.permissions_changed': 'Changed an account’s direct permissions',
  'rbac.role_created': 'Created a role', 'rbac.role_updated': 'Changed a role’s permissions',
  'rbac.permission_created': 'Created a permission',
  'church.settings_updated': 'Updated church settings',
};
const explanations = {
  invalid_credentials: 'The email or password was incorrect.', inactive: 'The account was inactive.',
  unverified: 'The email address had not been verified.', invalid_or_expired: 'The code was incorrect or had expired.',
  password: 'Used a password.', verification_code: 'Used a verification code.', session: 'Ended the session.',
  guest_registration: 'Registered as a guest.', member_registration: 'Submitted a member registration.',
  administration: 'An administrator created the account.',
};
function EventRow({ entry }) {
  const context = entry.changes?.context;
  const registration = ['guest_registration', 'member_registration'].includes(context);
  const signedIn = entry.action === 'auth.login';
  const person = entry.actor_name?.trim() || ((registration || signedIn) && entry.account_name?.trim()) ||
    (entry.changes?.source === 'demo_seeder' ? 'Demo setup' : 'Identity unconfirmed');
  const fields = Object.keys({ ...entry.changes?.before, ...entry.changes?.after });
  return <article className="activity-row">
    <strong>{signedIn ? 'Sign-in' : person}</strong>
    <div><h3>{signedIn ? person + ' signed in' : actions[entry.action] || label(entry.action)}</h3>
      {entry.account_name && entry.account_name !== person && <p>Account: {entry.account_name}</p>}
      {explanations[context] && <p>{explanations[context]}</p>}
      {fields.length > 0 && <details><summary>View changes</summary>{fields.map(field =>
        <p key={field}>{label(field)}: {String(entry.changes.before?.[field] ?? 'None')} → {String(entry.changes.after?.[field] ?? 'None')}</p>
      )}</details>}
    </div><time>{entry.occurred_at}</time>
  </article>;
}
function Entries({ page, navigate }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const token = localStorage.getItem('token');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(base + '/api/v1/audit-logs?page=' + page, {
          headers: { Accept: 'application/json', Authorization: 'Bearer ' + token }, signal: controller.signal,
        });
        const data = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) setResult({ status: response.status, data });
      } catch {
        if (!controller.signal.aborted) setResult({ status: 0 });
      }
    }
    if (token) load();
    return () => controller.abort();
  }, [page, attempt, token]);
  if (!token || result?.status === 401) return <p><Link to="/">Sign in</Link> to view the audit trail.</p>;
  if (!result) return <p role="status">Loading audit entries…</p>;
  if (result.status === 403) return <p>Administrator access is required.</p>;
  if (!Array.isArray(result.data?.data)) return <p role="alert">Audit entries could not be loaded. <button onClick={() => { setResult(null); setAttempt(attempt + 1); }}>Try again</button></p>;
  const { data, current_page, last_page } = result.data;
  return <>
    {data.length === 0 && <p>No audit entries recorded on this page.</p>}
    {data.map(entry => <EventRow key={entry.id} entry={entry} />)}
    <footer><button disabled={page <= 1} onClick={() => navigate(page - 1)}>Previous</button>
      <span>Page {current_page} of {last_page}</span>
      <button disabled={page >= last_page} onClick={() => navigate(page + 1)}>Next</button></footer>
  </>;
}
export default function AuditTrail() {
  const [page, setPage] = useState(1);
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  if (isLoadingCurrentUser) return <p role="status">Checking access…</p>;
  if (!currentUser) return <p role="alert">Unable to verify your account. <Link to="/">Sign in</Link></p>;
  if (!currentUser.roles?.includes('Admin')) return <p role="alert">Administrator access is required.</p>;
  return <section className="audit-history" aria-label="Audit trail"><h2>Account and administrative activity</h2>
    <Entries key={page} page={page} navigate={setPage} /></section>;
}
