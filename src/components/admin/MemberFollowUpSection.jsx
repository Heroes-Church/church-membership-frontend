import { useEffect, useId, useRef, useState } from 'react';
import {
  assignFollowUp, certifyCoverage, createDeferral, createFollowUp, followUpPermissions,
  listContactAttempts, listDeferrals, listFollowUps, listMonitoringPeriods, recordContactAttempt,
  referFollowUp, resolveFollowUp, updateFollowUpStatus,
} from '../../services/followUpApi';
import { displayDate, followUpError, manilaLocalInput, statusLabel } from './followUpDisplay';

const button = 'rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50';
const primary = 'rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50';

const reasons = {
  archived: 'This profile is deactivated.',
  not_recognized_active: 'Monitoring applies to recognized active members.',
  unknown_membership_start: 'The recognized membership start date is unavailable.',
  no_verified_attendance_since_joining: 'No verified attendance has been recorded since joining.',
  check_in_within_window: 'A verified check-in falls within the monitoring window.',
  membership_started_inside_window: 'Membership began during the monitoring window.',
  missing_certified_coverage: 'Certified attendance coverage is incomplete.',
  completed_months_without_check_in: 'No verified check-in falls within the completed monitoring months.',
};

const assignment = [
  { name: 'assigned_to', label: 'Authorized staff user ID', type: 'number' },
  { name: 'due_at', label: 'Due date and time (Manila)', type: 'datetime-local' },
];
const reason = { name: 'reason', label: 'Reason', type: 'textarea', required: true };
const actions = {
  start: { label: 'Start Follow-Up', save: createFollowUp, fields: assignment },
  assign: { label: 'Assign Follow-Up', save: assignFollowUp, fields: assignment },
  attempt: {
    label: 'Record Contact Attempt', save: recordContactAttempt,
    fields: [
      { name: 'contact_method', label: 'Contact method', options: ['phone', 'text', 'email', 'in_person', 'other'], required: true },
      { name: 'attempted_at', label: 'Attempt date and time (Manila)', type: 'datetime-local', required: true },
      { name: 'outcome', label: 'Outcome', options: ['contacted', 'no_response', 'requested_callback', 'invalid_contact'], required: true },
      { name: 'notes', label: 'Administrative notes', type: 'textarea' },
    ],
  },
  status: {
    label: 'Update Follow-Up Status', save: updateFollowUpStatus,
    fields: [{ name: 'status', label: 'Status', options: ['in_progress', 'contacted', 'unable_to_contact'], required: true }],
  },
  refer: { label: 'Refer for Membership Review', save: referFollowUp, fields: [reason] },
  resolve: {
    label: 'Resolve Follow-Up', save: resolveFollowUp,
    fields: [{ name: 'outcome', label: 'Resolution', options: ['membership_retained', 'unable_to_contact', 'referred_for_membership_review'], required: true }],
  },
  defer: {
    label: 'Record Exemption or Deferral', save: createDeferral,
    fields: [
      { name: 'kind', label: 'Type', options: ['exemption', 'deferral'], required: true },
      reason,
      { name: 'review_on', label: 'Review date (Manila)', type: 'date', required: true },
    ],
  },
  coverage: {
    label: 'Certify Coverage', save: (_, body) => certifyCoverage(body),
    fields: [
      { name: 'starts_on', label: 'First covered date (Manila)', type: 'date', required: true },
      { name: 'ends_before', label: 'End date, excluded (Manila)', type: 'date', required: true },
      reason,
    ],
  },
};

function ErrorText({ message }) {
  return message && <p className="my-2 text-sm text-red-700" role="alert">{message}</p>;
}

function FollowUpForm({ action, target, record, onCancel, onSaved }) {
  const { label, fields, save } = actions[action];
  const fieldPrefix = useId();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const values = new FormData(event.currentTarget);
    const body = {};
    const invalid = {};
    for (const { name, label: fieldLabel, type, required } of fields) {
      const value = String(values.get(name) ?? '').trim();
      if (!value && required) invalid[name] = [`${fieldLabel} is required.`];
      if (value) body[name] = type === 'datetime-local' ? `${value}:00+08:00` : type === 'number' ? Number(value) : value;
      else if (action === 'assign') body[name] = null;
    }
    if (values.get('needs_further_follow_up') && body.status === 'in_progress') body.outcome = 'needs_further_follow_up';
    setErrors(invalid);
    setError('');
    if (Object.keys(invalid).length) return;
    pending.current = true;
    setBusy(true);
    try {
      await save(target, body);
      onSaved(label);
    } catch (requestError) {
      setErrors(requestError.data?.errors ?? {});
      setError(followUpError(requestError));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="mt-3 space-y-3 rounded-md border border-emerald-200 bg-white p-3" onSubmit={submit}>
      <h4 className="font-semibold">{label}</h4>
      {action === 'resolve' && <p className="text-sm text-gray-600">Record the documented outcome before closing this case.</p>}
      <ErrorText message={error} />
      <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
        {fields.map(({ name, label: fieldLabel, options, type, required }) => {
          const messages = errors[name];
          const props = {
            name, required,
            'aria-invalid': Boolean(messages),
            'aria-describedby': messages ? `${fieldPrefix}-${name}` : undefined,
            className: 'mt-1 block w-full rounded-md border border-gray-300 bg-white px-2 py-2',
          };
          const initial = name === 'attempted_at' ? manilaLocalInput() :
            name === 'due_at' && record?.due_at ? manilaLocalInput(record.due_at) : record?.[name] ?? '';
          return (
            <label key={name} className={type === 'textarea' ? 'text-sm sm:col-span-2' : 'text-sm'}>
              {fieldLabel}
              {options ? <select {...props} defaultValue={options.includes(initial) ? initial : ''}>
                <option value="">Select</option>
                {options.map((option) => <option key={option} value={option}>{statusLabel(option)}</option>)}
              </select> : type === 'textarea' ? <textarea {...props} maxLength={500} rows={2} /> :
                <input {...props} type={type} defaultValue={initial} min={type === 'number' ? 1 : undefined} />}
              {messages && <span className="text-red-700" id={`${fieldPrefix}-${name}`}>{messages.join(' ')}</span>}
            </label>
          );
        })}
      </fieldset>
      {action === 'status' && <label className="block text-sm">
        <input type="checkbox" name="needs_further_follow_up" disabled={busy} /> Mark as needing further follow-up when In Progress
      </label>}
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className={button} disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function History({ load, id, revision, empty, children }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const key = `${id}:${page}`;
  useEffect(() => {
    const controller = new AbortController();
    load(id, page, controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ key, error: followUpError(error) });
    });
    return () => controller.abort();
  }, [id, key, load, page, revision]);

  if (result?.key !== key) return <p role="status" className="text-sm">Loading history…</p>;
  if (result.error) return <ErrorText message={result.error} />;
  const { data, meta } = result.data;
  return (
    <>
      {data.length ? <ul className="space-y-2">{data.map(children)}</ul> : <p className="text-sm text-gray-600">{empty}</p>}
      {meta.last_page > 1 && <div className="my-2 flex items-center gap-2 text-sm">
        <button type="button" className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {meta.last_page}</span>
        <button type="button" className={button} disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </>
  );
}

function FollowUpCase({ record, permissions, currentUserId, revision, onSaved }) {
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState(null);
  const canReadAttempts = permissions.includes(followUpPermissions.details);
  const canManageAll = permissions.includes(followUpPermissions.all);
  const canWork = canReadAttempts && (canManageAll ||
    (permissions.includes(followUpPermissions.assigned) && record.assigned_to === currentUserId));
  return (
    <li className="rounded-md border border-gray-200 bg-white p-3 text-sm">
      <button type="button" className="font-semibold text-emerald-800" aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>
        Case #{record.id} · {statusLabel(record.status)}
      </button>
      <p className="text-gray-600">{record.assigned_to ? `Assigned to user #${record.assigned_to}` : 'Unassigned'} · {record.due_at ? `Due ${displayDate(record.due_at, true)} Manila` : 'No due date'}</p>
      {record.outcome && <p>Outcome: {statusLabel(record.outcome)}</p>}
      {expanded && <>
        <p>Opened {displayDate(record.triggered_at, true)} Manila</p>
        {record.referred_at && <p className="break-words">Referred for membership review · {displayDate(record.referred_at)} · {record.referral_reason}</p>}
        {canReadAttempts && <>
          <h5 className="mb-1 mt-3 font-semibold">Contact attempts</h5>
          <History load={listContactAttempts} id={record.id} revision={revision} empty="No contact attempts recorded.">
            {(attempt) => <li key={attempt.id} className="border-l-2 border-emerald-200 pl-2">
              <p>{displayDate(attempt.attempted_at, true)} Manila · {statusLabel(attempt.contact_method)} · {statusLabel(attempt.outcome)}</p>
              <p className="text-gray-600">Staff user #{attempt.contacted_by}</p>
              {attempt.notes && <p className="whitespace-pre-wrap break-words">{attempt.notes}</p>}
            </li>}
          </History>
        </>}
        {canWork && !record.resolved_at && <div className="mt-3 flex flex-wrap gap-2">
          {[...(canManageAll ? ['assign'] : []), 'attempt', 'status', ...(!record.referred_at ? ['refer'] : []), 'resolve'].map((name) =>
            <button key={name} type="button" className={button} onClick={() => setAction(name)}>{actions[name].label}</button>
          )}
        </div>}
        {action && canWork && !record.resolved_at && (
          <FollowUpForm key={action} action={action} target={record.id} record={action === 'assign' || action === 'status' ? record : null}
            onCancel={() => setAction(null)} onSaved={(label) => { setAction(null); onSaved(label); }} />
        )}
      </>}
    </li>
  );
}

export function MemberFollowUpSection({ member, permissions, currentUserId, onChange }) {
  const [action, setAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [showDeferrals, setShowDeferrals] = useState(false);
  const summary = member.attendance_summary;
  const canSeeHistory = permissions.includes(followUpPermissions.review) ||
    (permissions.includes(followUpPermissions.details) &&
      [followUpPermissions.all, followUpPermissions.assigned].some((name) => permissions.includes(name)));
  const canManage = permissions.includes(followUpPermissions.all) && permissions.includes(followUpPermissions.details);
  if (!summary && !canSeeHistory && !canManage) return null;

  function onSaved(label) {
    setAction(null);
    setNotice(`${label} saved.`);
    setRevision((value) => value + 1);
    onChange();
  }

  return (
    <section className="mt-5 space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
      <h3 className="font-semibold text-gray-900">Attendance &amp; Follow-Up</h3>
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
      {summary && <div className="space-y-1 text-sm">
        <p>Last verified attendance: {displayDate(summary.last_verified_attendance_at) || 'No recorded attendance'}</p>
        <p>Attendance status: {statusLabel(summary.attendance_status)}</p>
        <p>Follow-up status: {statusLabel(member.follow_up_summary?.status) || 'No case'}</p>
        <p className="text-gray-600">{reasons[summary.eligibility_reason]}</p>
        {summary.deferred_until && <p>Deferred until {displayDate(summary.deferred_until)} (Manila).</p>}
        {summary.case_already_recorded && <p>A case has already been recorded for this attendance episode.</p>}
      </div>}
      {canManage && <div className="flex flex-wrap gap-2">
        {summary?.may_start_follow_up && <button type="button" className={primary} onClick={() => setAction('start')}>Start Follow-Up</button>}
        {!member.archived_at && <button type="button" className={button} onClick={() => setAction('defer')}>Record Exemption or Deferral</button>}
        <button type="button" className={button} aria-expanded={showDeferrals} onClick={() => setShowDeferrals(!showDeferrals)}>Deferral history</button>
      </div>}
      {action && canManage && <FollowUpForm key={action} action={action} target={member.id}
        onCancel={() => setAction(null)} onSaved={onSaved} />}
      {canManage && showDeferrals && <History load={listDeferrals} id={member.id} revision={revision} empty="No exemptions or deferrals recorded.">
        {(entry) => <li key={entry.id} className="rounded-md bg-white p-2 text-sm break-words">
          {statusLabel(entry.kind)} · Review {displayDate(entry.review_on)} · Staff user #{entry.recorded_by}
          <p>{entry.reason}</p>
        </li>}
      </History>}
      {canSeeHistory && <>
        <h4 className="font-semibold text-gray-800">Case history</h4>
        <History load={listFollowUps} id={member.id} revision={revision} empty="No accessible follow-up cases.">
          {(record) => <FollowUpCase key={record.id} record={record} permissions={permissions}
            currentUserId={currentUserId} revision={revision} onSaved={onSaved} />}
        </History>
      </>}
    </section>
  );
}

const loadCoverage = (_, page, signal) => listMonitoringPeriods(page, signal);

export function AttendanceCoverage({ onChange }) {
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">Certify only dates with reliable individual attendance records. The end date is excluded.</p>
      {revision > 0 && <p role="status" className="text-sm text-emerald-800">Coverage certified.</p>}
      {editing ? <FollowUpForm action="coverage" onCancel={() => setEditing(false)}
        onSaved={() => { setEditing(false); setRevision((value) => value + 1); onChange(); }} /> :
        <button className={primary} type="button" onClick={() => setEditing(true)}>Certify Coverage</button>}
      <History load={loadCoverage} revision={revision} empty="No certified monitoring periods.">
        {(period) => <li key={period.id} className="rounded-md border border-gray-200 p-2 text-sm break-words">
          <p>{displayDate(period.starts_on)} until {displayDate(period.ends_before)} (exclusive) · Staff user #{period.certified_by}</p>
          <p>{period.reason}</p>
        </li>}
      </History>
    </div>
  );
}
