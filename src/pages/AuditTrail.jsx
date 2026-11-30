import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ApiError, apiRequest, getToken } from '../services/api';
import './AuditTrail.css';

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
  const [requestState, setRequestState] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const token = getToken();

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let isMounted = true;
    const controller = new AbortController();

    async function load() {
      try {
        const data = await apiRequest(`/api/v1/audit-logs?page=${page}`, {
          token,
          signal: controller.signal,
        });

        if (!Array.isArray(data?.data)) {
          throw new Error('The server returned audit data in an unexpected format.');
        }

        if (isMounted) {
          setRequestState({ page, data });
        }
      } catch (error) {
        if (!isMounted || controller.signal.aborted) {
          return;
        }

        let errorMessage;

        if (error instanceof ApiError && error.status === 401) {
          errorMessage = 'Your sign-in has expired. Please sign in again.';
        } else if (error instanceof ApiError && error.status === 403) {
          errorMessage = 'Administrator access is required.';
        } else if (error instanceof ApiError && error.status === 404) {
          errorMessage =
            'The audit log endpoint is not available in the backend yet.'
        } else if (error instanceof TypeError) {
          errorMessage =
            'Could not connect to the server. Check that the backend is running.'
        } else {
          errorMessage =
            error instanceof Error
              ? error.message
              : 'Unable to load audit entries.';
        }

        setRequestState({ page, errorMessage });
      }
    }

    void load();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [page, attempt, token]);

  if (!token) {
    return (
      <p>
        <Link to="/">Sign in</Link> to view the audit trail.
      </p>
    );
  }

  if (!requestState || requestState.page !== page) {
    return <p role="status">Loading audit entries…</p>;
  }

  if (requestState.errorMessage) {
    return (
      <div role="alert">
        <p>{requestState.errorMessage}</p>
        {requestState.errorMessage.includes('sign in') ? (
          <Link to="/">Go to sign in</Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setRequestState(null);
              setAttempt((current) => current + 1);
            }}
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  const { data, current_page: currentPage, last_page: lastPage } =
    requestState.data;

  return <>
    {data.length === 0 && <p>No audit entries recorded on this page.</p>}
    {data.map(entry => <EventRow key={entry.id} entry={entry} />)}
    <footer><button type="button" disabled={currentPage <= 1} onClick={() => navigate(currentPage - 1)}>Previous</button>
      <span>Page {currentPage} of {lastPage}</span>
      <button type="button" disabled={currentPage >= lastPage} onClick={() => navigate(currentPage + 1)}>Next</button></footer>
  </>;
}
export default function AuditTrail() {
  const [page, setPage] = useState(1);
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  if (isLoadingCurrentUser) return <p role="status">Checking access…</p>;
  if (!currentUser) return <p role="alert">Unable to verify your account. <Link to="/">Sign in</Link></p>;
  if (!currentUser.roles?.includes('Admin')) return <p role="alert">Administrator access is required.</p>;
  return <section className="audit-history" aria-label="Audit trail"><h2>Account and administrative activity</h2>
    <Entries page={page} navigate={setPage} /></section>;
}
