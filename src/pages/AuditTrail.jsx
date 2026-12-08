import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import Skeleton from '../components/common/Skeleton';
import SideDrawer from '../components/common/SideDrawer';
import StatusAlert from '../components/common/StatusAlert';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import { ApiError, apiRequest, getToken } from '../services/api';
import './AuditTrail.css';

const label = value => String(value).replace(/[._]/g, ' ');
const actions = {
  'member.created': 'Added a member', 'member.updated': 'Updated a member profile',
  'member.archived': 'Archived a member profile', 'member.restored': 'Restored a member profile',
  'visitor.created': 'Registered a visitor', 'visitor.details_updated': 'Updated visitor details',
  'visitor.archived': 'Archived a visitor', 'visitor.restored': 'Restored a visitor',
  'attendance.credential_issued': 'Issued an attendance QR', 'attendance.credential_replaced': 'Replaced an attendance QR',
  'attendance.credential_revoked': 'Revoked an attendance QR', 'attendance.identity_created': 'Created an attendance ID',
  'attendance.identity_associated': 'Linked an attendance ID', 'member_follow_up.created': 'Opened a follow-up',
  'member_follow_up.attempt_recorded': 'Recorded a contact attempt',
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
const categoryOptions = [
  ['', 'All activity'], ['accounts', 'Accounts & access'], ['attendance', 'Attendance'],
  ['membership', 'Membership & groups'], ['settings', 'Church settings'],
];
const resources = {
  users: 'Account', members: 'Member profile', attendance_sessions: 'Attendance session',
  attendance_credentials: 'Attendance QR credential', attendance_identities: 'Attendance identity',
  attendance_records: 'Attendance entry', family_groups: 'Family group', ministries: 'Ministry',
  roles: 'Access role', permissions: 'Permission', visitor_profiles: 'Visitor profile', churches: 'Church',
};
const manilaTime = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short',
});
function timestamp(raw) {
  if (!raw) return 'Time unavailable';
  const iso = /^\d{4}-\d\d-\d\d \d\d:/.test(raw) ? raw.replace(' ', 'T')+'Z' : raw;
  const instant = new Date(iso);
  return Number.isNaN(instant.getTime()) ? raw : manilaTime.format(instant);
}
function displayValue(value) {
  if (value == null || value === '') return 'None';
  if (value === '[REDACTED]') return 'Hidden for privacy';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(displayValue).join(', ') || 'None';
  if (typeof value === 'object') return Object.entries(value).map(([k,v])=>label(k)+' — '+displayValue(v)).join(', ') || 'None';
  return String(value);
}
function actorName(entry) {
  const { context, source } = entry.changes || {};
  const selfAction = entry.action === 'auth.login' || ['guest_registration','member_registration'].includes(context);
  return entry.actor_name?.trim() || (selfAction && entry.account_name?.trim()) ||
    (source === 'demo_seeder' ? 'Demo setup' : source === 'cli_rbac_reconcile' ? 'System maintenance' : 'Identity unconfirmed');
}
function changedFields(entry) {
  const { before = {}, after = {} } = entry.changes || {};
  return Object.keys({ ...before, ...after })
    .filter(key => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]));
}
function EventRow({ entry, onSelect }) {
  const {context, before = {}, after = {}} = entry.changes || {};
  const person = actorName(entry);
  const fields = changedFields(entry);
  const resource = resources[entry.subject_type] || label(entry.subject_type || 'Record');
  const failure = ['auth.login_failed','auth.otp_rejected'].includes(entry.action);
  return <tr>
    <td data-label="When"><time>{timestamp(entry.occurred_at)}</time></td>
    <td data-label="Who"><button type="button" className="audit-person-button" onClick={() => onSelect(entry)}>{person}</button></td>
    <td data-label="Action"><span className={failure ? 'audit-action warning' : 'audit-action'}>{actions[entry.action] || label(entry.action)}</span></td>
    <td data-label="Affected record"><strong>{entry.account_name || after?.name || before?.name || resource}</strong>
      <small>{entry.account_name || after?.name || before?.name ? resource : ''}{entry.subject_id != null && ' #'+entry.subject_id}</small></td>
    <td data-label="What changed">{explanations[context] && <p>{explanations[context]}</p>}
      {fields.length > 0 ? <details><summary>{fields.length===1 ? label(fields[0]) : fields.length+' fields changed'}</summary>
        {fields.map(key=><div className="audit-change" key={key}><strong>{label(key)}</strong>
          {Object.hasOwn(before || {},key) && <p>Before · {displayValue(before[key])}</p>}
          <p>After · {Object.hasOwn(after || {},key) ? displayValue(after[key]) : 'No value recorded'}</p>
        </div>)}</details> : !explanations[context] && <span>No field changes recorded</span>}
    </td>
  </tr>;
}
function Entries({ page, navigate, category }) {
  const [requestState, setRequestState] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const token = getToken();

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let isMounted = true;
    const controller = new AbortController();

    async function load() {
      try {
        const data = await apiRequest(`/api/v1/audit-logs?page=${page}${category ? "&category="+category : ""}`, {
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
  }, [page, category, attempt, token]);

  if (!token) {
    return <PageError><Link to="/">Sign in</Link> to view the audit trail.</PageError>;
  }

  if (!requestState || requestState.page !== page) {
    return (
      <div className="space-y-4" role="status" aria-busy="true">
        <span className="sr-only">Loading audit entries</span>
        <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-3 sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map(item => <Skeleton key={item} className="h-4 w-full max-w-28" />)}
        </div>
        {[0, 1, 2, 3, 4].map(row => (
          <div key={row} className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-4 sm:grid-cols-5">
            {[0, 1, 2, 3, 4].map(cell => <Skeleton key={cell} className="h-4 w-full max-w-32" />)}
          </div>
        ))}
      </div>
    );
  }

  if (requestState.errorMessage) {
    return (
      <StatusAlert
        variant="error"
        title="Audit logs are unavailable"
        description={requestState.errorMessage}
        action={requestState.errorMessage.includes('sign in') ? (
          <Link to="/" className="audit-alert-action">Go to sign in</Link>
        ) : (
          <button
            className="audit-alert-action"
            type="button"
            onClick={() => {
              setRequestState(null);
              setAttempt((current) => current + 1);
            }}
          >
            Try again
          </button>
        )}
      />
    );
  }

  const { data, current_page: currentPage, last_page: lastPage } =
    requestState.data;

  return <>
    {data.length === 0 && <StatusAlert variant="info" title="No audit activity found"
      description="There are no entries for this page and category." />}
    {data.length > 0 && <div className="audit-table-wrap" role="region" aria-label="Audit activity table" tabIndex={0}>
      <table className="audit-table"><caption className="sr-only">Audit activity in Manila time</caption>
        <thead><tr>{['When (Manila)','Who','Action','Affected record','What changed'].map(title=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{data.map(entry => <EventRow key={entry.id} entry={entry} onSelect={setSelectedEntry} />)}</tbody>
      </table>
    </div>}
    <footer className="mt-4"><button type="button" disabled={currentPage <= 1} onClick={() => navigate(currentPage - 1)}>Previous</button>
      <span>Page {currentPage} of {lastPage}</span>
      <button type="button" disabled={currentPage >= lastPage} onClick={() => navigate(currentPage + 1)}>Next</button></footer>
    <SideDrawer
      open={Boolean(selectedEntry)}
      title={selectedEntry ? actorName(selectedEntry) : 'Audit event'}
      description={selectedEntry ? actions[selectedEntry.action] || label(selectedEntry.action) : ''}
      onClose={() => setSelectedEntry(null)}
      size="wide"
    >
      {selectedEntry && (() => {
        const changes = selectedEntry.changes || {};
        const before = changes.before || {};
        const after = changes.after || {};
        const fields = changedFields(selectedEntry);
        const resource = resources[selectedEntry.subject_type] || label(selectedEntry.subject_type || 'Record');
        return <>
          <dl className="audit-detail-summary">
            <div><dt>When</dt><dd>{timestamp(selectedEntry.occurred_at)} (Manila)</dd></div>
            <div><dt>Account</dt><dd>{selectedEntry.account_name || 'Not associated with an account'}</dd></div>
            <div><dt>Affected record</dt><dd>{resource}{selectedEntry.subject_id != null && ` #${selectedEntry.subject_id}`}</dd></div>
            <div><dt>Context</dt><dd>{changes.context ? label(changes.context) : 'Not recorded'}</dd></div>
          </dl>
          {explanations[changes.context] && <StatusAlert variant="info" title="Event details" description={explanations[changes.context]} />}
          <section className="audit-detail-changes" aria-labelledby="audit-event-changes-title">
            <h3 id="audit-event-changes-title">Changed fields</h3>
            {fields.length ? fields.map(key => <div className="audit-change" key={key}>
              <strong>{label(key)}</strong>
              {Object.hasOwn(before, key) && <p>Before · {displayValue(before[key])}</p>}
              <p>After · {Object.hasOwn(after, key) ? displayValue(after[key]) : 'No value recorded'}</p>
            </div>) : <p className="audit-no-changes">No field changes were recorded for this event.</p>}
          </section>
        </>;
      })()}
    </SideDrawer>
  </>;
}
export default function AuditTrail() {
  const [page, setPage] = useState(1);
  const [category,setCategory] = useState('');
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  if (isLoadingCurrentUser) return <PageSkeleton label="Checking audit log access" variant="table" />;
  if (!currentUser) return <PageShell><PageError>Unable to verify your account. <Link to="/">Sign in</Link></PageError></PageShell>;
  if (currentUser.modules?.audit !== true) return <p role="alert">Administrator access is required.</p>;
  return <PageShell className="audit-history">
    <PageHeader
      title="Audit logs"
      description="Review account and administrative activity."
      eyebrow="System"
      icon={ClipboardList}
    />
    <PageCard>
      <h3 className="mb-4 text-base font-semibold text-gray-900">Account and administrative activity</h3>
      <div className="audit-filters" role="group" aria-label="Filter audit activity">{categoryOptions.map(([value,title])=>
        <button key={value} type="button" aria-pressed={category===value} onClick={()=>{setCategory(value);setPage(1);}}>{title}</button>)}</div>
      <Entries key={category} page={page} navigate={setPage} category={category} />
    </PageCard>
  </PageShell>;
}
