import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Link2 } from 'lucide-react';
import Skeleton from '../components/common/Skeleton';
import { EnrollmentButton, EnrollmentForm, EnrollmentPagination, RequestError } from '../components/admin/EnrollmentControls';
import { enrollmentDate, useEnrollmentRequest } from '../components/admin/useEnrollmentRequest';
import { respondToVisitorLink, visitorLinkInbox } from '../services/visitorIdentityApi';

export default function VisitorLinkRequests() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [choice, setChoice] = useState(null);
  const [notice, setNotice] = useState('');
  const canViewRequests = Boolean(currentUser?.email_verified_at);
  const result = useEnrollmentRequest(canViewRequests ? visitorLinkInbox + '?page=' + page : null, revision);
  const response = result?.response;

  return <section aria-labelledby="account-link-requests" className="max-w-2xl rounded-lg border border-gray-200 bg-white p-4 sm:p-6">
    <h2 id="account-link-requests" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
      <Link2 size={20} className="shrink-0 text-heroes-green" aria-hidden="true" />
      Account Link Requests
    </h2>
    <p className="mb-3 mt-2 text-sm text-gray-700">
      Confirm a request only if the visitor record is yours and you agreed to link it. Staff review your confirmation before completing the link.
    </p>
    {(isLoadingCurrentUser || (canViewRequests && !result)) && <div role="status" aria-busy="true" className="my-4 space-y-3">
      <span className="sr-only">Loading link requests</span>
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>}
    {!currentUser && !isLoadingCurrentUser && <p><Link to="/" className="font-semibold text-heroes-green underline">Sign in</Link> with your verified account to view requests.</p>}
    {currentUser && !canViewRequests && <p>Verify your email before viewing account link requests.</p>}
    <RequestError error={result?.error} />
    {notice && <p role="status" className="my-2 text-emerald-800">{notice}</p>}
    {response?.data.length === 0 && <p className="mt-3">No pending requests.</p>}
    <ul className="mt-3 space-y-2">{response?.data.map((request) => <li key={request.id} className="rounded border border-gray-200 p-3">
      <p className="font-semibold">{request.visitor_name}</p>
      <p className="text-sm">Visitor registered {enrollmentDate(request.registered_at)}. Request expires {enrollmentDate(request.expires_at)}.</p>
      {request.status === 'confirmed' ? <p className="text-sm">Confirmed. Waiting for staff approval.</p> :
        choice?.id === request.id ? <EnrollmentForm label={choice.confirm ? 'Confirm Account Link' : 'Decline Account Link'} fields={[]}
          save={() => respondToVisitorLink(request.id, choice.confirm)} onCancel={() => setChoice(null)}
          onSaved={() => {
            setNotice(choice.confirm ? 'Link confirmed. Staff must still approve it.' : 'Link declined.');
            setChoice(null);
            setRevision((value) => value + 1);
          }} /> :
          <div className="mt-2 flex gap-2">
            <EnrollmentButton onClick={() => setChoice({ id: request.id, confirm: true })}>Confirm</EnrollmentButton>
            <EnrollmentButton onClick={() => setChoice({ id: request.id, confirm: false })}>Decline</EnrollmentButton>
          </div>}
    </li>)}</ul>
    <EnrollmentPagination meta={response} page={page} onPage={setPage} />
  </section>;
}
