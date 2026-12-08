import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../services/api';
import { followUpPermissions } from '../../services/followUpApi';
import AlertDialog from '../common/AlertDialog';
import SideDrawer from '../common/SideDrawer';
import StatusAlert from '../common/StatusAlert';
import { showToast } from '../common/toast';
import Skeleton from '../common/Skeleton';
import { AttendanceCoverage, MemberFollowUpSection } from './MemberFollowUpSection';
import { displayDate, statusLabel } from './followUpDisplay';
import {
  archiveMemberRecord, createMemberRecord, getFamilyGroup, getMemberRecord,
  listMemberRecords, restoreMemberRecord, updateMemberRecord,
} from '../../services/memberApi';

const fields = [
  ['first_name', 'First name', 'text', true, 100],
  ['middle_name', 'Middle name', 'text', false, 100],
  ['last_name', 'Last name', 'text', true, 100],
  ['date_of_birth', 'Date of birth', 'date', true],
  ['gender', 'Gender', 'select', true],
  ['phone_number', 'Phone number', 'tel', true, 30],
  ['province', 'Province', 'text', false, 100],
  ['city_municipality', 'City / Municipality', 'text', false, 100],
  ['barangay', 'Barangay', 'text', false, 100],
  ['street_address', 'Street address', 'text', false, 255],
  ['zip_code', 'ZIP code', 'text', false, 20],
];
const createFields = [
  ...fields,
  ['email', 'Email', 'email', false, 255],
  ['user_id', 'Existing account ID', 'number'],
  ['family_group_id', 'Family group ID', 'number'],
];
const genderOptions = ['Male', 'Female', 'Prefer not to say'];
const inputClass = 'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-heroes-green focus:outline-none focus:ring-2 focus:ring-heroes-green/20';
const buttonClass = 'rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50';
const primaryClass = 'rounded-lg bg-heroes-green px-4 py-2 text-sm font-semibold text-church-primary-foreground transition hover:opacity-90 disabled:opacity-50';

function memberName(member) {
  return [member.first_name, member.middle_name, member.last_name].filter(Boolean).join(' ') ||
    member.name || 'Unnamed member';
}

function memberInitials(member) {
  return memberName(member)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function errorMessage(error) {
  if (error.status === 401) return 'Your sign-in has expired. Please sign in again.';
  if (error.status === 403) return 'Your account does not have permission for this operation.';
  if (error.status === 404) return 'This record is unavailable. Refresh the directory and try again.';
  if (error instanceof TypeError) return 'Could not connect to the server.';
  return error.message || 'The member operation failed.';
}

function ErrorNotice({ message }) {
  if (!message) return null;
  return (
    <p className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
      {message}{' '}
      {message.includes('sign in') && <Link to="/" className="font-semibold underline">Sign in</Link>}
    </p>
  );
}

function MissingPermissions({ permissions, required }) {
  const missing = required.filter((permission) => !permissions.includes(permission));
  if (missing.length === 0) return null;
  return <p className="mt-3 text-xs text-gray-600">Permissions needed for additional actions: {missing.join(', ')}.</p>;
}

function Modal({ title, onClose, busy, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="member-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
      <header className="flex items-center justify-between border-b border-gray-200 p-5">
        <h2 id="member-dialog-title" className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close dialog">
          <X size={20} />
        </button>
      </header>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

function FormField({ spec, form, errors, onChange, creating }) {
  const [name, label, type, required, maxLength] = spec;
  const messages = errors[name];
  const props = {
    name,
    required: creating && required,
    value: form[name],
    onChange: (event) => onChange(name, event.target.value),
    'aria-invalid': Boolean(messages),
    'aria-describedby': messages ? `error-${name}` : undefined,
    className: inputClass,
  };
  return (
    <label className="text-sm font-medium text-gray-700">
      {label}{creating && required && ' *'}
      {type === 'select' ? (
        <select {...props}>
          <option value="">Select gender</option>
          {genderOptions.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : (
        <input {...props} type={type} maxLength={maxLength} min={type === 'number' ? 1 : undefined} />
      )}
      {messages && <span id={`error-${name}`} className="mt-1 block text-red-700">{messages.join(' ')}</span>}
    </label>
  );
}

function MemberAction({ action, member, onClose, onSuccess }) {
  const editing = action === 'edit';
  const creating = action === 'create';
  const archiving = action === 'archive';
  const specs = creating ? createFields : fields;
  const title = { create: 'Create Member', edit: 'Edit Member', archive: 'Deactivate Member', restore: 'Reactivate Member' }[action];
  const [form, setForm] = useState(() => Object.fromEntries(
    specs.map(([name]) => [name, String(editing ? member[name] ?? '' : '')])
  ));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmBody, setConfirmBody] = useState(null);

  async function save(body) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      let response;
      if (creating) response = await createMemberRecord(body);
      else if (editing) response = await updateMemberRecord(member.id, body);
      else if (archiving) response = await archiveMemberRecord(member.id, reason.trim());
      else response = await restoreMemberRecord(member.id);
      onSuccess(action, response.data);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.data?.errors) {
        setErrors(error.data.errors);
        setNotice('Check the highlighted fields and try again.');
      } else {
        setNotice(errorMessage(error));
      }
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const validation = {};
    const body = {};
    if (creating || editing) {
      for (const [name, label, type, required] of specs) {
        const value = form[name].trim();
        if (editing && value === String(member[name] ?? '')) continue;
        if (!value && required) validation[name] = [`${label} is required.`];
        body[name] = value ? (type === 'number' ? Number(value) : value) : null;
      }
      const today = new Date();
      const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      if (body.date_of_birth && body.date_of_birth >= localDate) {
        validation.date_of_birth = ['Date of birth must be before today.'];
      }
      if (editing && !Object.keys(body).length) {
        setNotice('Change a field before saving.');
        return;
      }
    }
    if (archiving && !reason.trim()) validation.reason = ['Enter a deactivation reason.'];
    setErrors(validation);
    setNotice('');
    if (Object.keys(validation).length) return;

    if (archiving || action === 'restore') {
      setConfirmBody(body);
      setConfirmOpen(true);
      return;
    }
    await save(body);
  }

  async function confirmAction() {
    const completed = await save(confirmBody || {});
    if (!completed) {
      setConfirmOpen(false);
      setConfirmBody(null);
      return true;
    }
    return completed;
  }

  return (
    <Modal title={title} busy={busy} onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorNotice message={notice} />
        {(creating || editing) && (
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            {specs.map((spec) => (
              <FormField key={spec[0]} spec={spec} form={form} errors={errors} creating={creating}
                onChange={(name, value) => setForm((current) => ({ ...current, [name]: value }))} />
            ))}
          </fieldset>
        )}
        {archiving && (
          <>
            <p className="mb-3 text-sm">Deactivate {memberName(member)}? Any linked account will be signed out and blocked from signing in.</p>
            <label className="text-sm font-medium">
              Deactivation reason *
              <textarea required maxLength={500} disabled={busy} value={reason} className={inputClass}
                aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'archive-error' : undefined}
                onChange={(event) => setReason(event.target.value)} />
              {errors.reason && <span id="archive-error" className="text-red-700">{errors.reason.join(' ')}</span>}
            </label>
          </>
        )}
        {action === 'restore' && <p className="text-sm">Reactivate {memberName(member)} and restore access to any linked account?</p>}
        <footer className="mt-5 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
          <button type="button" onClick={onClose} disabled={busy} className={buttonClass}>Cancel</button>
          <button type="submit" disabled={busy} className={primaryClass}>
            {busy ? 'Saving…' : editing ? 'Save profile' : title}
          </button>
        </footer>
      </form>
      {(archiving || action === 'restore') && <AlertDialog
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setConfirmBody(null);
        }}
        onConfirm={confirmAction}
        title={archiving ? 'Deactivate this member?' : 'Reactivate this member?'}
        description={archiving
          ? `This will deactivate ${memberName(member)}, sign out any linked account, and block future sign-ins.`
          : `This will reactivate ${memberName(member)} and restore access to any linked account.`}
        confirmLabel={archiving ? 'Deactivate member' : 'Reactivate member'}
        variant={archiving ? 'destructive' : 'info'}
      />}
    </Modal>
  );
}

function MemberProfile({ member, permissions, currentUserId, onClose, onAction, onFollowUpChange, success }) {
  const familyId = member.family_group_id;
  const [family, setFamily] = useState(null);
  const [familyError, setFamilyError] = useState('');

  useEffect(() => {
    if (!familyId) return;
    const controller = new AbortController();
    getFamilyGroup(familyId, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setFamily(data);
    }).catch((error) => {
      if (!controller.signal.aborted && error.status !== 403) {
        setFamilyError(error.status === 404 ? 'The linked family group is unavailable.' : errorMessage(error));
      }
    });
    return () => controller.abort();
  }, [familyId]);

  return (
    <SideDrawer open title={memberName(member)} description="Member profile and activity details."
      onClose={onClose} size="wide">
      {success && <div className="mb-4"><StatusAlert variant="success" title={success} /></div>}
      {member.archived_at && permissions.some((permission) => ['members.archive', 'members.restore'].includes(permission)) && (
        <p className="mb-4 rounded-md bg-gray-100 p-3 text-sm">Deactivated. {member.archive_reason}</p>
      )}
      <dl className="grid gap-4 sm:grid-cols-2">
        {[...fields, ['email', 'Email']].map(([name, label]) => (
          <div key={name} className="min-w-0">
            <dt className="text-xs font-semibold text-gray-600">{label}</dt>
            <dd className="break-words text-sm">{member[name] || 'Not provided'}</dd>
          </div>
        ))}
        {family?.id === familyId && familyId && (
          <div><dt className="text-xs font-semibold text-gray-600">Family group</dt><dd className="text-sm">{family.name}</dd></div>
        )}
        {member.attendance_summary && (
          <>
            <div><dt className="text-xs font-semibold text-gray-600">Membership status</dt>
              <dd className="text-sm">{member.membership_status?.name || 'Unavailable'}</dd></div>
            <div><dt className="text-xs font-semibold text-gray-600">Account status</dt>
              <dd className="text-sm">{statusLabel(member.account_status) || 'Unavailable'}</dd></div>
            <div><dt className="text-xs font-semibold text-gray-600">Date joined</dt>
              <dd className="text-sm">{displayDate(member.date_joined?.slice(0, 10)) || 'Not provided'}</dd></div>
          </>
        )}
      </dl>
      <ErrorNotice message={familyError} />
      <MemberFollowUpSection member={member} permissions={permissions} currentUserId={currentUserId}
        onChange={onFollowUpChange} />
      <MissingPermissions permissions={permissions}
        required={member.archived_at ? ['members.restore'] : ['members.update', 'members.archive']} />
      <footer className="mt-5 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
        {!member.archived_at && permissions.includes('members.update') && (
          <button type="button" className={primaryClass} onClick={() => onAction('edit')}>Edit Member</button>
        )}
        {!member.archived_at && permissions.includes('members.archive') && (
          <button type="button" className={buttonClass} onClick={() => onAction('archive')}>Deactivate Member</button>
        )}
        {member.archived_at && permissions.includes('members.restore') && (
          <button type="button" className={primaryClass} onClick={() => onAction('restore')}>Reactivate Member</button>
        )}
      </footer>
    </SideDrawer>
  );
}

function DirectoryBadge({ code, label, fallback = 'Unavailable' }) {
  const color = code === 'follow_up_due' || code === 'insufficient_attendance_data'
    ? 'bg-amber-100 text-amber-900'
    : ['recently_attended', 'active', 'resolved'].includes(code)
      ? 'bg-emerald-100 text-emerald-900' : 'bg-gray-100 text-gray-800';
  return <span className={`inline-block rounded-full px-2 py-1 text-xs font-semibold ${color}`}>
    {label || statusLabel(code) || fallback}
  </span>;
}

export default function MemberDirectoryPanel({
  permissions,
  currentUserId,
  showHeading = true,
  openCreateRequest = false,
}) {
  const canView = permissions.includes('members.view');
  const canCreate = permissions.includes('members.create');
  const canViewArchived = permissions.includes('members.archive') || permissions.includes('members.restore');
  const monitoring = canView && permissions.includes(followUpPermissions.status);
  const canCertifyCoverage = permissions.includes(followUpPermissions.coverage);
  const [directory, setDirectory] = useState(null);
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const [dueOnly, setDueOnly] = useState(false);
  const [showCoverage, setShowCoverage] = useState(false);
  const [profileRevision, setProfileRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [profileRequest, setProfileRequest] = useState(null);
  const [profileResult, setProfileResult] = useState(null);
  const [action, setAction] = useState(() => openCreateRequest && canCreate ? 'create' : null);
  const [success, setSuccess] = useState('');
  const query = search.trim();
  const waitingForSearch = query !== debouncedQuery;
  const directoryKey = JSON.stringify([page, archived, dueOnly, monitoring, revision, debouncedQuery]);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    if (!canView || waitingForSearch) return;
    const controller = new AbortController();
    listMemberRecords(page, archived, controller.signal, {
      monitoring, dueOnly: monitoring && dueOnly, query: debouncedQuery,
    }).then((response) => {
      if (controller.signal.aborted) return;
      if (page > response.meta.last_page) setPage(response.meta.last_page);
      else setDirectory({ key: directoryKey, response });
    }).catch((error) => {
      if (!controller.signal.aborted) setDirectory({ key: directoryKey, error: errorMessage(error) });
    });
    return () => controller.abort();
  }, [canView, page, archived, directoryKey, monitoring, dueOnly, debouncedQuery, waitingForSearch]);

  useEffect(() => {
    if (!canView || !profileRequest) return;
    const controller = new AbortController();
    getMemberRecord(profileRequest.id, controller.signal, monitoring).then(({ data }) => {
      if (!controller.signal.aborted) setProfileResult({ request: profileRequest, member: data });
    }).catch((error) => {
      if (!controller.signal.aborted) setProfileResult({ request: profileRequest, error: errorMessage(error) });
    });
    return () => controller.abort();
  }, [canView, profileRequest, monitoring, profileRevision]);

  const current = !waitingForSearch && directory?.key === directoryKey ? directory : null;
  const profile = profileResult?.request === profileRequest ? profileResult : null;
  const members = current?.response?.data ?? [];
  const lastPage = current?.response?.meta.last_page ?? 1;

  function closeProfile() {
    setProfileRequest(null);
    setProfileResult(null);
  }

  function openProfile(id) {
    setSuccess('');
    setProfileRequest({ id });
  }

  function onSuccess(operation, record) {
    setAction(null);
    const message = { create: 'Member record created.', edit: 'Member profile saved.',
      archive: 'Member deactivated.', restore: 'Member reactivated.' }[operation];
    setSuccess(message);
    showToast({ title: message, variant: 'success' });
    if (operation === 'create') {
      setArchived(false);
      setDueOnly(false);
      setSearch('');
      setPage(1);
    }
    if (operation === 'edit') {
      const request = { id: record.id };
      setProfileRequest(request);
      setProfileResult({ request, member: { ...profile?.member, ...record } });
    } else {
      closeProfile();
    }
    setRevision((value) => value + 1);
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby={showHeading ? 'member-directory-title' : undefined} aria-label={showHeading ? undefined : 'Member directory records'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showHeading && <div className="flex items-center gap-3">
          <h2 id="member-directory-title" className="text-lg font-semibold tracking-tight text-gray-900">Member Directory</h2>
          {current?.response && <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
            {current.response.meta?.total ?? members.length} members
          </span>}
        </div>}
        <div className="flex flex-wrap gap-2">
          {canCertifyCoverage && <button type="button" className={buttonClass}
            onClick={() => setShowCoverage(true)}>Attendance Coverage</button>}
          {canView && <button type="button" onClick={() => setRevision((value) => value + 1)} disabled={!current} className={buttonClass}>Refresh</button>}
          {canCreate && <button type="button" onClick={() => { setSuccess(''); setAction('create'); }} className={primaryClass}>Add Member</button>}
        </div>
      </div>

      {success && !profileRequest && <p className="mt-3 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{success}</p>}
      {!canView && <ErrorNotice message="Viewing the member directory requires members.view." />}
      <MissingPermissions permissions={permissions} required={['members.create', 'members.archive', 'members.restore']} />
      {canView && (
        <>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="relative min-w-48 flex-1">
              <Search size={16} aria-hidden="true" className="absolute bottom-3 left-3 text-gray-400" />
              <span className="text-sm font-medium">Search members</span>
              <input type="search" maxLength={120} value={search} onChange={(event) => {
                const next = event.target.value;
                if (next.trim() !== query) setPage(1);
                setSearch(next);
              }}
                placeholder="Name, ID, email, phone, or municipality" className={`${inputClass} pl-9`} />
            </label>
            {canViewArchived && (
              <label className="text-sm font-medium">
                Records
                <select value={archived ? 'archived' : 'active'} className={`${inputClass} block`}
                  onChange={(event) => { setArchived(event.target.value === 'archived'); setDueOnly(false); setPage(1); closeProfile(); }}>
                  <option value="active">Active</option>
                  <option value="archived">Deactivated</option>
                </select>
              </label>
            )}
            {monitoring && !archived && <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={dueOnly}
                onChange={(event) => { setDueOnly(event.target.checked); setPage(1); }} />
              Follow-Up Due only
            </label>}
          </div>
          {monitoring && <details className="mt-3 text-sm text-gray-600">
            <summary className="cursor-pointer font-medium">What the statuses mean</summary>
            <p className="mt-1">Membership describes church classification. Attendance reflects verified check-ins and certified coverage.
              Follow-up tracks staff contact. Account status describes linked sign-in access.</p>
          </details>}
          <ErrorNotice message={current?.error} />
          {!current && <div className="mt-4 space-y-4 rounded-lg border border-gray-100 p-4" role="status" aria-busy="true">
            <span className="sr-only">Loading members</span>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map(item => <Skeleton key={item} className="h-4 w-full max-w-28" />)}</div>
            {[0, 1, 2, 3, 4].map(row => <div key={row} className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-4">{[0, 1, 2, 3].map(cell => <Skeleton key={cell} className="h-4 w-full max-w-32" />)}</div>)}
          </div>}
          {current?.response && members.length === 0 && (
            <p className="py-10 text-center text-sm text-gray-500">
              {query ? 'No members match your search and filters.' : dueOnly ? 'No members are eligible to start a follow-up.' : archived ? 'No deactivated records found.' : 'No active records found.'}
            </p>
          )}
          {current?.response && (
            <div className="mt-4 max-w-full overflow-x-auto rounded-xl border border-gray-200 focus-visible:outline-2 focus-visible:outline-emerald-700"
              role="region" aria-label="Member directory table" tabIndex={0}>
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead><tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-500">
                  {['Member', 'Membership Status', 'Last Attendance', 'Attendance Status', 'Follow-Up Status', 'Account Status', 'Actions']
                    .map((label) => <th key={label} scope="col" className="whitespace-nowrap px-4 py-3">{label}</th>)}
                </tr></thead>
                <tbody>{members.map((member) => (
                  <tr key={member.id} className="border-b border-gray-100 transition-colors last:border-b-0 hover:bg-gray-50/70">
                    <th scope="row" className="px-4 py-3 font-medium">
                      <div className="flex items-center gap-3">
                        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-800">
                          {memberInitials(member)}
                        </span>
                        <span className="min-w-0">
                            <button type="button" className="block max-w-full truncate text-left text-sm font-semibold text-gray-900 hover:text-heroes-green hover:underline"
                              onClick={() => openProfile(member.id)}>{memberName(member)}</button>
                          <span className="mt-0.5 block text-xs font-normal text-gray-500">Member #{member.id}</span>
                        </span>
                      </div>
                    </th>
                    {monitoring ? <>
                      <td className="whitespace-nowrap px-4 py-3"><DirectoryBadge label={member.membership_status?.name} fallback="Not recorded" /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">{displayDate(member.attendance_summary?.last_verified_attendance_at) ||
                        (member.attendance_summary ? 'No recorded attendance' : 'Unavailable')}</td>
                      <td className="px-4 py-3"><DirectoryBadge code={member.attendance_summary?.attendance_status} /></td>
                      <td className="px-4 py-3"><DirectoryBadge code={member.follow_up_summary?.status}
                        fallback={member.follow_up_summary ? 'No case' : 'Unavailable'} />
                        {member.attendance_summary?.deferred_until && <span className="mt-1 block whitespace-nowrap text-xs text-gray-600">
                          Deferred until {displayDate(member.attendance_summary.deferred_until)}
                        </span>}
                      </td>
                      <td className="px-4 py-3"><DirectoryBadge code={member.account_status} /></td>
                    </> : Array.from({ length: 5 }, (_, index) => (
                      <td key={index} className="px-4 py-3"><DirectoryBadge label="Restricted" /></td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="rounded-md px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => openProfile(member.id)}>
                        View profile
                      </button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {current?.response && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
              <button type="button" disabled={page <= 1} className={`${buttonClass} rounded-lg`} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="text-xs text-gray-500">Page {page} of {lastPage}</span>
              <button type="button" disabled={page >= lastPage} className={`${buttonClass} rounded-lg`} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {profileRequest && !action && (
        profile?.member ? (
          <MemberProfile key={profile.member.id} member={profile.member} permissions={permissions} currentUserId={currentUserId}
            onFollowUpChange={() => { setProfileRevision((value) => value + 1); setRevision((value) => value + 1); }}
            onClose={closeProfile} success={success} onAction={(nextAction) => { setSuccess(''); setAction(nextAction); }} />
        ) : (
          <SideDrawer open title="Member profile" description="Member profile and activity details."
            onClose={closeProfile} size="wide">
            {profile?.error ? <ErrorNotice message={profile.error} /> : (
              <div role="status" aria-busy="true" className="space-y-3">
                <span className="sr-only">Loading member profile</span>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            )}
          </SideDrawer>
        )
      )}
      {showCoverage && canCertifyCoverage && <Modal title="Attendance Coverage" onClose={() => setShowCoverage(false)}>
        <AttendanceCoverage onChange={() => setRevision((value) => value + 1)} />
      </Modal>}
      {action && (
        <MemberAction key={action} action={action} member={profile?.member}
          onClose={() => setAction(null)} onSuccess={onSuccess} />
      )}
    </section>
  );
}
