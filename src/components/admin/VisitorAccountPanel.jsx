import { useState } from 'react';
import { enrollmentPermissions as access } from '../../services/membershipEnrollmentApi';
import { visitorAccountAction, visitorAccountPath } from '../../services/visitorIdentityApi';
import { EnrollmentButton, EnrollmentForm, EnrollmentPagination, RequestError } from './EnrollmentControls';
import { enrollmentDate, useEnrollmentRequest } from './useEnrollmentRequest';
import { statusLabel } from './followUpDisplay';
import Skeleton from '../common/Skeleton';

const consentFields = [
  { name: 'consent_source', label: 'How consent was given', required: true, options: [
    { value: 'in_person', text: 'In person' },
    { value: 'phone', text: 'By phone' },
    { value: 'written', text: 'In writing' },
  ] },
  { name: 'consent', label: 'Visitor explicitly consented to this operation', type: 'checkbox', required: true },
];

const deliveryMessages = {
  sent: 'An activation code was sent to the visitor.',
  failed: 'The account is pending, but email delivery failed. Ask an administrator to configure a working mail provider before resending the activation code.',
  retry_later: 'Please wait one minute before sending another code.',
  unavailable: 'Activation is currently unavailable for this visitor.',
};

function AccountLinkForm({ visitorId, onSaved, onCancel }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [candidate, setCandidate] = useState(null);
  const results = useEnrollmentRequest(search ? visitorAccountPath(visitorId, 'candidates') + '?' +
    new URLSearchParams({ q: search }) : null);

  return <>
    <form className="my-3 flex flex-wrap items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      setCandidate(null);
      setSearch(query.trim());
    }}>
      <label className="text-sm">Account name or exact email
        <input className="mt-1 block rounded border border-gray-300 p-2" required minLength={3} maxLength={255}
          value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <EnrollmentButton type="submit">Search Accounts</EnrollmentButton>
      <EnrollmentButton onClick={onCancel}>Cancel</EnrollmentButton>
    </form>
    {search && !results && <div role="status" aria-busy="true" className="my-3 space-y-2">
      <span className="sr-only">Searching accounts</span>
      <Skeleton className="h-8 w-full max-w-sm" />
      <Skeleton className="h-8 w-3/4 max-w-xs" />
    </div>}
    <RequestError error={results?.error} />
    {results?.response?.data.length === 0 && <p>No matching verified accounts.</p>}
    {results?.response?.data.map((account) => <div key={account.id} className="my-2 flex flex-wrap items-center gap-2 text-sm">
      <span>{account.name} (#{account.id}, {account.email_hint})</span>
      {account.already_linked ? <span>Linking conflict. Separate duplicate review required.</span> :
        <EnrollmentButton onClick={() => setCandidate(account)}>Select Account #{account.id}</EnrollmentButton>}
    </div>)}
    {candidate && <EnrollmentForm key={candidate.id} label="Request Account Link" fields={consentFields}
      save={(body) => visitorAccountAction(visitorId, 'links', { ...body, account_id: candidate.id })}
      onSaved={() => onSaved('Linking request sent. The account holder must confirm it when signed in.')}
      onCancel={() => setCandidate(null)}>
      <p className="text-sm">Request a link to {candidate.name} (#{candidate.id}).</p>
    </EnrollmentForm>}
  </>;
}

function IdentityHistory({ id }) {
  const [page, setPage] = useState(1);
  const result = useEnrollmentRequest(visitorAccountPath(id, 'history') + '?page=' + page);
  const response = result?.response;
  return <div className="mt-3 text-sm">
    {!result && <div role="status" aria-busy="true" className="space-y-2">
      <span className="sr-only">Loading account history</span>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>}
    <RequestError error={result?.error} />
    {response?.data.length === 0 && <p>No account identity history.</p>}
    <ul className="space-y-2">{response?.data.map((row) => <li key={row.id} className="rounded border border-gray-200 p-2">
      <p>{statusLabel(row.purpose)} for account #{row.account_id} <strong>{statusLabel(row.status)}</strong></p>
      <p>Consent {statusLabel(row.consent_source).toLowerCase()} on {enrollmentDate(row.consented_at, true)} by staff #{row.initiated_by}.</p>
      {row.confirmed_by && <p>Account #{row.confirmed_by} responded on {enrollmentDate(row.confirmed_at, true)}.</p>}
      {row.completed_at && <p>Closed on {enrollmentDate(row.completed_at, true)} by #{row.completed_by}.</p>}
    </li>)}</ul>
    <EnrollmentPagination meta={response} page={page} onPage={setPage} />
  </div>;
}

export default function VisitorAccountPanel({ visitor, permissions, onUpdate }) {
  const [mode, setMode] = useState(null);
  const [history, setHistory] = useState(false);
  const canProvision = permissions.includes(access.provisionAccount);
  const canLink = permissions.includes(access.linkAccount);
  const canHistory = permissions.includes(access.linkHistory);
  const { id, account_status: status, account_operation: operation } = visitor;
  const editable = !visitor.archived_at;
  const openLink = status === 'linking_pending' || status === 'linking_conflict';
  const pending = status === 'pending_activation';
  const cancelled = status === 'activation_cancelled';

  function saved(text) {
    setMode(null);
    onUpdate(text);
  }

  const actions = {
    resend: ['Resend Code', 'resend'],
    approve: ['Confirm Staff Approval', 'operations/' + operation?.id + '/approve'],
    cancel: ['Cancel Operation', 'operations/' + operation?.id + '/cancel'],
  };
  const confirmation = actions[mode];
  return <section className="mt-4 rounded-md border border-gray-200 p-3">
    <h3 className="font-semibold">Visitor Account Linking</h3>
    <p className="text-sm">{statusLabel(status)}</p>
    {status === 'linking_conflict' && <p className="text-sm">The requested account already has a visitor profile. Separate duplicate review is required.</p>}
    {openLink && operation?.status === 'requested' && <p className="text-sm">Waiting for the account holder to respond.</p>}
    {openLink && operation?.status === 'confirmed' && <p className="text-sm">Account holder confirmed. Awaiting staff approval.</p>}
    {editable && canProvision && status === 'no_account' && !visitor.can_verify_email &&
      <p className="text-sm">This visitor can remain accountless. Add a valid contact email before provisioning an account.</p>}
    {editable && canProvision && cancelled && !visitor.can_verify_email &&
      <p className="text-sm">To restart activation, restore the original contact email and record new consent.</p>}
    <div className="mt-2 flex flex-wrap gap-2">
      {!mode && editable && <>
        {(status === 'no_account' || cancelled) && canProvision && visitor.can_verify_email &&
          <EnrollmentButton onClick={() => setMode('provision')}>{cancelled ? 'Restart Activation' : 'Provision Account'}</EnrollmentButton>}
        {status === 'no_account' && canLink &&
          <EnrollmentButton onClick={() => setMode('link')}>Link Existing Account</EnrollmentButton>}
        {pending && canProvision && <EnrollmentButton onClick={() => setMode('resend')}>Resend Activation</EnrollmentButton>}
        {status === 'linking_pending' && canLink && operation?.status === 'confirmed' &&
          <EnrollmentButton onClick={() => setMode('approve')}>Approve Confirmed Link</EnrollmentButton>}
        {((openLink && canLink && operation?.purpose === 'link') || (pending && canProvision)) &&
          <EnrollmentButton onClick={() => setMode('cancel')}>Cancel Identity Operation</EnrollmentButton>}
      </>}
      {canHistory && <EnrollmentButton aria-expanded={history} onClick={() => setHistory(!history)}>Account Link History</EnrollmentButton>}
    </div>
    {mode === 'provision' && canProvision && <EnrollmentForm label="Confirm Account Provisioning" fields={consentFields}
      save={(body) => visitorAccountAction(id, 'provision', body)}
      onSaved={(result) => saved(deliveryMessages[result.delivery])} onCancel={() => setMode(null)}>
      <p className="text-sm">The visitor will verify their email and set their own password.</p>
    </EnrollmentForm>}
    {mode === 'link' && canLink && <AccountLinkForm visitorId={id} onSaved={saved} onCancel={() => setMode(null)} />}
    {confirmation && <EnrollmentForm label={confirmation[0]} fields={[]}
      save={() => visitorAccountAction(id, confirmation[1])} onCancel={() => setMode(null)}
      onSaved={(result) => saved(deliveryMessages[result.delivery] || (mode === 'approve' ? 'Account linked.' : 'Operation cancelled.'))}>
      <p className="text-sm">{mode === 'cancel' ? 'Cancel this operation and retain its history?' :
        mode === 'approve' ? 'Approve the confirmed request and link this account to the visitor?' : 'Send another activation code?'}</p>
    </EnrollmentForm>}
    {history && canHistory && <IdentityHistory id={id} />}
  </section>;
}
