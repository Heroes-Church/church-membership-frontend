import { useEffect, useRef, useState } from 'react';
import { Link2 } from 'lucide-react';
import SideDrawer from '../common/SideDrawer';
import StatusAlert from '../common/StatusAlert';
import { showToast } from '../common/toast';
import VisitorAccountPanel from './VisitorAccountPanel';
import './GuestsNewcomersPanel.css';
import {
  enrollmentPermissions as access, enrollVisitor, recordVisitorWillingness,
  changeVisitorArchive, findVisitorDuplicates, registerVisitor, updateVisitor, updateVisitorClassification, visitorListPath, visitorPath,
} from '../../services/membershipEnrollmentApi';
import { statusLabel } from './followUpDisplay';
import { enrollmentDate, useEnrollmentRequest } from './useEnrollmentRequest';
import {
  EnrollmentButton, EnrollmentDialog, EnrollmentForm, EnrollmentPagination, RequestError,
} from './EnrollmentControls';

const classifications = [
  { value: 'undetermined', text: 'Undetermined' },
  { value: 'visiting_guest', text: 'Visiting Guest' },
  { value: 'newcomer', text: 'Newcomer' },
];
const enrollmentFilters = [
  { value: 'any', text: 'Any enrollment status' },
  { value: 'enrolled', text: 'Enrolled' },
  { value: 'not_enrolled', text: 'Not enrolled' },
];
const eligibilityReasons = {
  visitor_archived: 'Restore this visitor before recording willingness or enrolling.',
  account_ineligible: 'This account is ineligible for enrollment.',
  profile_ineligible: 'This member profile is ineligible for enrollment.',
  open_enrollment_exists: 'This visitor already has an open enrollment.',
  approved_workflow_unavailable: 'Membership enrollment is awaiting church approval.',
  willingness_not_confirmed: 'Record the visitor’s confirmed willingness before enrolling.',
};
const reasonField = { name: 'reason', label: 'Administrative reason', type: 'textarea' };
const input = 'mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm';

function visitorFields(canContact, visitor = {}) {
  return [
    { name: 'name', label: 'Full name', required: true, maxLength: 160, initial: visitor.name ?? '' },
    ...(canContact ? [
      { name: 'contact_email', label: 'Contact email', type: 'email', maxLength: 255, initial: visitor.email ?? '' },
      { name: 'contact_number', label: 'Contact number', type: 'tel', maxLength: 30, initial: visitor.phone_number ?? '' },
    ] : []),
  ];
}

function RegistrationDialog({ canContact, keys, onClose, onSaved, onViewVisitor }) {
  const [review, setReview] = useState(null);
  const [values, setValues] = useState({});
  return <EnrollmentDialog title="Register Visitor" onClose={onClose}>
    {review ? <EnrollmentForm label="Confirm Registration" fields={[]} save={async () => {
      const signature = JSON.stringify(values);
      const key = keys.current.get(signature) || crypto.randomUUID();
      keys.current.set(signature, key);
      const response = await registerVisitor(values, key);
      keys.current.delete(signature);
      return response;
    }} onCancel={() => setReview(null)} onSaved={onSaved}>
      <p className="text-sm">Register {values.name} as an Undetermined visitor.</p>
      {review.data.length ? <>
        <p className="mt-2 text-sm font-semibold">Possible existing visitors ({review.meta.total})</p>
        <p className="text-sm text-gray-600">Review these records before registering a separate visitor.</p>
        <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto text-sm">
          {review.data.map((visitor) => <li key={visitor.id} className="flex items-center justify-between gap-2">
            <span>{visitor.name} · #{visitor.id} · {statusLabel(visitor.classification)}</span>
            <EnrollmentButton onClick={() => onViewVisitor(visitor.id)}>View Visitor</EnrollmentButton>
          </li>)}
        </ul>
        {review.meta.total > review.data.length && <p className="mt-2 text-sm">Use visitor search to review the remaining matches.</p>}
      </> : <p className="mt-2 text-sm text-gray-600">No potential matches found.</p>}
    </EnrollmentForm> : <EnrollmentForm label="Check for Existing Visitors"
      fields={visitorFields(canContact, { name: values.name, email: values.contact_email, phone_number: values.contact_number })}
      save={async (fields) => {
        const normalized = Object.fromEntries(Object.entries(fields).map(([field, value]) => [field, value.trim()]));
        if (normalized.contact_email) normalized.contact_email = normalized.contact_email.toLowerCase();
        const matches = await findVisitorDuplicates(Object.fromEntries(Object.entries(normalized).filter(([, value]) => value)));
        return { data: { normalized, matches } };
      }} onSaved={({ normalized, matches }) => { setValues(normalized); setReview(matches); }} onCancel={onClose}>
      <p className="text-sm">Register a visitor without creating a sign-in account or membership enrollment.</p>
    </EnrollmentForm>}
  </EnrollmentDialog>;
}

function VisitorDialog({ id, initialAction, permissions, onClose, onUpdate, onViewEnrollment }) {
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState(initialAction);
  const [notice, setNotice] = useState('');
  const [savedWillingnessId, setSavedWillingnessId] = useState(null);
  const result = useEnrollmentRequest(visitorPath(id), revision);
  const visitor = result?.response?.data;
  const canClassify = permissions.includes(access.classify);
  const canCreate = permissions.includes(access.create);
  const canViewEnrollment = permissions.includes(access.view);
  const eventId = visitor?.willingness?.id;
  const eligible = canCreate && visitor?.eligibility?.can_enroll && visitor.willingness?.willing && Boolean(eventId);
  const archived = Boolean(visitor?.archived_at);
  const canEdit = !archived && permissions.includes(access.visitorUpdate);
  const archiveAction = archived ? 'restore' : 'archive';
  const canChangeArchive = permissions.includes(archived ? access.visitorRestore : access.visitorArchive);
  const archiveLabel = archived ? 'Restore Visitor' : 'Archive Visitor';

  function saved(message) {
    setForm(null);
    setNotice(message);
    setRevision((value) => value + 1);
    showToast({ title: message, variant: 'success' });
    onUpdate();
  }

  return <SideDrawer title={visitor?.name || 'Visitor'} description="Visitor details and membership progress."
    onClose={onClose} open>
    <RequestError error={result?.error} />
    {!result && <p role="status" className="text-sm">Loading visitor…</p>}
    {notice && <div className="mb-4"><StatusAlert variant="success" title={notice} /></div>}
    {visitor && <>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Visitor ID</dt><dd>#{visitor.id}</dd></div>
        <div><dt className="font-semibold">Classification</dt><dd>{statusLabel(visitor.classification)}</dd></div>
        <div><dt className="font-semibold">Registered</dt><dd>{enrollmentDate(visitor.registered_at) || 'Not recorded'}</dd></div>
        <div><dt className="font-semibold">Enrollment</dt><dd>{statusLabel(visitor.enrollment?.status) || 'Not enrolled'}</dd></div>
        {archived && <div><dt className="font-semibold">Archived</dt><dd>{enrollmentDate(visitor.archived_at)}</dd></div>}
        {visitor.enrollment && <div><dt className="font-semibold">Current stage</dt>
          <dd>{visitor.enrollment.current_stage_label || 'Unavailable'}</dd></div>}
        {permissions.includes(access.contact) && <>
          <div><dt className="font-semibold">Email</dt><dd className="break-words">{visitor.email || 'Not recorded'}</dd></div>
          <div><dt className="font-semibold">Phone</dt><dd>{visitor.phone_number || 'Not recorded'}</dd></div>
        </>}
      </dl>
      <VisitorAccountPanel visitor={visitor} permissions={permissions} onUpdate={saved} />
      {canCreate && <div className="mt-4 rounded-md bg-gray-50 p-3 text-sm">
        <p><strong>Willingness</strong> {visitor.willingness ? visitor.willingness.willing ? 'Confirmed willing' : 'Declined' : 'Not recorded'}</p>
        {form === 'enroll' && !eligible && !visitor.eligibility?.reason && <p role="status" className="mt-1 text-gray-600">
          Enrollment is currently unavailable.
        </p>}
        {visitor.eligibility?.reason && <p className="mt-1 text-gray-600">
          {eligibilityReasons[visitor.eligibility.reason] || 'Enrollment is unavailable.'}
        </p>}
      </div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {canEdit && !form && <EnrollmentButton onClick={() => setForm('edit')}>Edit Visitor</EnrollmentButton>}
        {canChangeArchive && !form && <EnrollmentButton onClick={() => setForm(archiveAction)}>{archiveLabel}</EnrollmentButton>}
        {!archived && canClassify && !form && <EnrollmentButton onClick={() => setForm('classification')}>Update Classification</EnrollmentButton>}
        {!archived && canCreate && !form && <EnrollmentButton onClick={() => setForm('willingness')}>Record Willingness</EnrollmentButton>}
        {eligible && !form && <EnrollmentButton primaryAction
          onClick={() => setForm('enroll')}>Enroll in Membership Process</EnrollmentButton>}
        {form === 'enroll' && !eligible && <EnrollmentButton onClick={() => setForm(null)}>Back to Visitor</EnrollmentButton>}
        {canViewEnrollment && visitor.enrollment && !form && <EnrollmentButton
          onClick={() => onViewEnrollment(visitor.enrollment.id)}>View Enrollment</EnrollmentButton>}
      </div>
      {form === 'edit' && canEdit && <EnrollmentForm label="Save Visitor Details"
        fields={visitorFields(permissions.includes(access.contact), visitor)}
        save={(values) => updateVisitor(id, values)}
        onCancel={() => setForm(null)} onSaved={() => saved('Visitor details updated.')} />}
      {form === archiveAction && canChangeArchive && <EnrollmentForm label={archiveLabel}
        fields={[{ ...reasonField, required: true }]}
        save={(values) => changeVisitorArchive(id, archiveAction, values)}
        onCancel={() => setForm(null)} onSaved={() => saved(archived ? 'Visitor restored.' : 'Visitor archived.')}
        confirmation={{
          title: archived ? 'Restore this visitor?' : 'Archive this visitor?',
          description: archived
            ? 'This visitor will return to the active directory. Their existing history will remain available.'
            : 'This visitor will be removed from the active directory, but their history and any linked account will be retained.',
          confirmLabel: archiveLabel,
          variant: archived ? 'info' : 'destructive',
        }}>
        <p className="text-sm">{archived ? 'Return this visitor to the active directory.' :
          'Archive this visitor and retain their history and any linked account.'}</p>
      </EnrollmentForm>}
      {form === 'classification' && canClassify && <EnrollmentForm
        fields={[{ name: 'classification', label: 'Classification', options: classifications, initial: visitor.classification, required: true }, reasonField]}
        save={(values) => updateVisitorClassification(id, values)}
        onCancel={() => setForm(null)} onSaved={() => saved('Classification updated.')} />}
      {form === 'willingness' && canCreate && <EnrollmentForm label="Record Willingness"
        fields={[{ name: 'willing', label: 'Visitor’s response', required: true, options: [
          { value: 'yes', text: 'Confirmed willing' }, { value: 'no', text: 'Declined' },
        ] }, reasonField]}
        save={(values) => recordVisitorWillingness(id, {
          willing: values.willing === 'yes', confirmed_at: new Date().toISOString().slice(0, 19) + '+00:00', reason: values.reason,
        })}
        onCancel={() => setForm(null)} onSaved={(event) => {
          setSavedWillingnessId(event.id);
          saved('Willingness recorded.');
        }}>
        <p className="text-sm">Record the response the visitor explicitly gave you.</p>
      </EnrollmentForm>}
      {form === 'enroll' && eligible && <EnrollmentForm
        label="Confirm Enrollment" fields={[{ name: 'assigned_to', label: 'Authorized staff user ID (optional)', type: 'number' }]}
        save={({ assigned_to }) => enrollVisitor(id, {
          willingness_event_id: savedWillingnessId === eventId ? savedWillingnessId : eventId,
          ...(assigned_to ? { assigned_to: Number(assigned_to) } : {}),
        })}
        onCancel={() => setForm(null)} onSaved={() => saved('Visitor enrolled in the membership process.')}>
        <p className="text-sm">The visitor will start at the first approved stage. Membership approval is a separate decision.</p>
      </EnrollmentForm>}
    </>}
  </SideDrawer>;
}

export default function GuestsNewcomersPanel({ permissions, revision, onUpdate, onViewEnrollment }) {
  const canView = permissions.includes(access.visitors);
  const canContact = permissions.includes(access.contact);
  const canEnroll = permissions.includes(access.create);
  const canViewEnrollment = permissions.includes(access.view);
  const canRegister = canView && permissions.includes(access.visitorCreate);
  const canViewArchived = permissions.includes(access.visitorArchive) || permissions.includes(access.visitorRestore);
  const canLinkAccounts = permissions.includes(access.linkAccount);
  const canProvisionAccounts = permissions.includes(access.provisionAccount);
  const canViewLinkHistory = permissions.includes(access.linkHistory);
  const canManageAccounts = canLinkAccounts || canProvisionAccounts || canViewLinkHistory;
  const visitorSearch = useRef(null);
  const [q, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [classification, setClassification] = useState('');
  const [enrollment, setEnrollment] = useState('any');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [archived, setArchived] = useState(false);
  const [notice, setNotice] = useState('');
  const registrationKeys = useRef(new Map());
  const search = q.trim();
  const path = canView && debounced === search
    ? visitorListPath({ q: debounced, classification, enrollment, page, archived: canViewArchived && archived }) : null;
  const result = useEnrollmentRequest(path, revision);
  const response = result?.response;

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  return <section className="guests-directory rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Guests &amp; Newcomers</h2>
      <div className="flex flex-wrap gap-2">
        {canView && <EnrollmentButton onClick={onUpdate}>Refresh</EnrollmentButton>}
        {canRegister && <EnrollmentButton primaryAction onClick={() => { setNotice(''); setRegistering(true); }}>Register Visitor</EnrollmentButton>}
      </div>
    </div>
    {!canView ? <p role="status" className="mt-3 text-sm">Viewing visitors requires visitors.view.</p> : <>
      {canManageAccounts ? (
        <section aria-labelledby="staff-account-linking" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-emerald-100 bg-emerald-50/60 p-3">
          <Link2 size={18} className="mt-0.5 shrink-0 text-heroes-green" aria-hidden="true" />
          <div className="min-w-48 flex-1">
            <h3 id="staff-account-linking" className="text-sm font-semibold text-gray-900">Account Linking</h3>
            <p className="mt-1 text-sm text-gray-700">
              Find a visitor and open <strong>View Visitor</strong> to access account actions.
            </p>
          </div>
          <EnrollmentButton onClick={() => visitorSearch.current?.focus()}>Find a Visitor</EnrollmentButton>
        </section>
      ) : <p className="mt-4 text-sm text-gray-600">
        Account Linking is unavailable for this account. Ask your administrator for visitor account permissions.
      </p>}
      <div className="my-4 flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1 text-sm">Search visitors
          <input ref={visitorSearch} className={input} type="search" value={q} maxLength={120}
            placeholder={canContact ? 'Name, ID, email, or phone' : 'Name or visitor ID'}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        </label>
        <label className="text-sm">Classification
          <select className={input} value={classification} onChange={(event) => { setClassification(event.target.value); setPage(1); }}>
            <option value="">All visitors</option>
            {classifications.map(({ value, text }) => <option value={value} key={value}>{text}</option>)}
          </select>
        </label>
        <label className="text-sm">Enrollment
          <select className={input} value={enrollment} onChange={(event) => { setEnrollment(event.target.value); setPage(1); }}>
            {enrollmentFilters.map(({ value, text }) => <option value={value} key={value}>{text}</option>)}
          </select>
        </label>
        {canViewArchived && <label className="text-sm">Visitor records
          <select className={input} value={archived ? 'archived' : 'active'}
            onChange={(event) => { setArchived(event.target.value === 'archived'); setPage(1); }}>
            <option value="active">Active Visitors</option><option value="archived">Archived Visitors</option>
          </select>
        </label>}
      </div>
      {notice && <div className="mb-3"><StatusAlert variant="success" title={notice} /></div>}
      <RequestError error={result?.error} />
      {!result && <p className="py-6 text-center text-sm" role="status">Loading visitors…</p>}
      <div role="region" tabIndex={0} aria-label="Visitor table" className="guests-table-wrap">
        <table className="guests-table">
          <thead><tr>
            {['Visitor Name / ID', ...(canContact ? ['Contact'] : []), 'Visitor Classification', 'Registration Date', 'Enrollment Status', 'Current Stage', 'Actions']
              .map((title) => <th scope="col" key={title}>{title}</th>)}
          </tr></thead>
          <tbody>
          {response?.data.length === 0 && <tr><td colSpan={canContact ? 7 : 6} className="py-6 text-center text-sm text-gray-600">
            {search || classification || enrollment !== 'any' ? 'No visitors match your search and filters.' :
              archived ? 'No archived visitors.' : 'No visitor records yet.'}
          </td></tr>}
          {response?.data.map((visitor) => <tr key={visitor.id}>
            <th scope="row"><button type="button" className="guests-name" onClick={() => setSelected({ id: visitor.id, action: null })}>
              {visitor.name || 'Unnamed visitor'}<span>#{visitor.id}</span>
            </button></th>
            {canContact && <td><span className="block break-words">{visitor.email || 'Email not recorded'}</span>
              <span className="block">{visitor.phone_number || 'Phone not recorded'}</span></td>}
            <td>{statusLabel(visitor.classification)}</td>
            <td>{enrollmentDate(visitor.registered_at) || 'Not recorded'}</td>
            <td>{statusLabel(visitor.enrollment?.status) || 'Not enrolled'}</td>
            <td>{visitor.enrollment ? visitor.enrollment.current_stage_label || 'Unavailable' : '—'}</td>
            <td><div className="flex flex-wrap gap-2">
              <EnrollmentButton onClick={() => setSelected({ id: visitor.id, action: null })}>View Visitor</EnrollmentButton>
              {canEnroll && visitor.eligibility?.can_enroll && visitor.willingness?.willing && visitor.willingness.id &&
                <EnrollmentButton onClick={() => setSelected({ id: visitor.id, action: 'enroll' })}>
                  Enroll in Membership Process
                </EnrollmentButton>}
              {canViewEnrollment && visitor.enrollment && <EnrollmentButton onClick={() => onViewEnrollment(visitor.enrollment.id)}>
                View Enrollment
              </EnrollmentButton>}
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>
      <EnrollmentPagination meta={response?.meta} page={page} onPage={setPage} />
    </>}
    {registering && canRegister && <RegistrationDialog canContact={canContact} keys={registrationKeys}
      onClose={() => setRegistering(false)} onViewVisitor={(id) => { setRegistering(false); setSelected({ id, action: null }); }}
      onSaved={(record) => {
        setRegistering(false);
        setArchived(false);
        setQuery('');
        setClassification('');
        setEnrollment('any');
        setPage(1);
        setNotice('Visitor registered.');
        showToast({ title: 'Visitor registered', description: `${record.name} was added to the visitor directory.` });
        if (permissions.includes(access.provisionAccount)) setSelected({ id: record.id, action: null });
        onUpdate();
      }} />}
    {selected && canView && <VisitorDialog id={selected.id} initialAction={selected.action} permissions={permissions} onUpdate={onUpdate}
      onClose={() => setSelected(null)} onViewEnrollment={(id) => { setSelected(null); onViewEnrollment(id); }} />}
  </section>;
}
