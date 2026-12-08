import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  HandHeart,
  Info,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import { displayDate } from '../components/admin/followUpDisplay';
import {
  getMyMinistriesData,
  submitServingRequest,
  withdrawServingRequest,
} from '../services/memberLifeApi';
import {
  canRequestMinistry,
  servingRequestBadge,
} from '../services/memberLifeState';

const badgeTones = {
  amber: 'bg-amber-100 text-amber-900',
  emerald: 'bg-emerald-100 text-emerald-900',
  gray: 'bg-gray-100 text-gray-700',
};

function StatusPill({ status }) {
  const badge = servingRequestBadge(status);
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[badge.tone] || badgeTones.gray}`}>
      {badge.label}
    </span>
  );
}

export default function MyMinistries() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const [requests, setRequests] = useState([]);
  const [selectedMinistry, setSelectedMinistry] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [confirmWithdrawId, setConfirmWithdrawId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    getMyMinistriesData()
      .then((data) => {
        if (!active) return;
        setState({ loading: false, data, error: '' });
        setRequests(data.requests);
      })
      .catch((err) => {
        if (!active) return;
        setState({ loading: false, data: null, error: err?.message || 'Unable to load your ministries.' });
      });
    return () => { active = false; };
  }, [currentUser]);

  async function handleSubmitRequest(event) {
    event.preventDefault();
    if (!selectedMinistry || submitting) return;
    setSubmitting(true);
    setActionError('');
    setFeedback('');
    try {
      const result = await submitServingRequest(selectedMinistry, notes);
      setRequests((prev) => [result.request, ...prev]);
      setFeedback(`Serving request for ${selectedMinistry.name} submitted.`);
      setSelectedMinistry(null);
      setNotes('');
    } catch (err) {
      setActionError(err?.message || 'Could not submit your serving request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWithdraw(requestId) {
    if (withdrawingId !== null) return;
    setWithdrawingId(requestId);
    setActionError('');
    setFeedback('');
    try {
      await withdrawServingRequest(requestId);
      setRequests((prev) => prev.map((r) => (r.id === requestId ? { ...r, status: 'withdrawn' } : r)));
      setConfirmWithdrawId(null);
      setFeedback('Serving request withdrawn.');
    } catch (err) {
      setActionError(err?.message || 'Could not withdraw your serving request.');
    } finally {
      setWithdrawingId(null);
    }
  }

  if (isLoadingCurrentUser || state.loading) {
    return <PageSkeleton label="Loading My Ministries" variant="content" />;
  }
  if (!currentUser) {
    return <PageShell><PageError><Link className="font-semibold underline" to="/">Sign in</Link> to view your ministries.</PageError></PageShell>;
  }
  if (state.error) {
    return <PageShell><PageError>{state.error}</PageError></PageShell>;
  }

  const activeMinistries = state.data?.activeMinistries ?? [];
  const openMinistries = (state.data?.openMinistries ?? []).filter((m) => m.is_active !== false);
  const isFallback = Boolean(state.data?.fallback);

  return (
    <PageShell className="space-y-6">
      <PageHeader
        title="My Ministries"
        description="Your serving teams, requests, and open opportunities."
      />

      {isFallback && (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
          <span>Showing your live dashboard ministries with preview serving request controls until dedicated member ministry endpoints are enabled.</span>
        </p>
      )}

      {feedback && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />
          {feedback}
        </p>
      )}
      {actionError && <PageError>{actionError}</PageError>}

      {/* Section 1 — My Active Teams */}
      <section className="space-y-3" aria-labelledby="active-teams-heading">
        <div className="flex items-center gap-2">
          <HandHeart size={18} aria-hidden="true" className="text-heroes-green" />
          <h2 id="active-teams-heading" className="text-base font-semibold text-gray-900">My Active Teams</h2>
        </div>
        {activeMinistries.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeMinistries.map((team) => (
              <PageCard key={team.id} className="flex flex-col justify-between gap-3 p-5">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-gray-900">{team.name}</h3>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      {team.role || 'Team Member'}
                    </span>
                  </div>
                  {team.leader_name && (
                    <p className="flex items-center gap-1.5 text-xs text-gray-600">
                      <UserRound size={13} aria-hidden="true" className="text-gray-400" />
                      Leader: {team.leader_name}
                    </p>
                  )}
                </div>
                <p className="flex items-center gap-1.5 border-t border-gray-100 pt-3 text-xs text-gray-500">
                  <CalendarDays size={13} aria-hidden="true" className="text-heroes-green" />
                  {team.next_serving_date
                    ? `Next serving · ${displayDate(team.next_serving_date)}`
                    : 'No upcoming schedule posted'}
                </p>
              </PageCard>
            ))}
          </div>
        ) : (
          <PageCard className="border-dashed bg-gray-50/70 py-8 text-center">
            <p className="text-sm text-gray-600">
              You&apos;re not serving in a ministry yet. Explore open teams below to get involved.
            </p>
          </PageCard>
        )}
      </section>

      {/* Section 2 — My Serving Requests */}
      <section className="space-y-3" aria-labelledby="serving-requests-heading">
        <div className="flex items-center gap-2">
          <ClipboardList size={18} aria-hidden="true" className="text-heroes-green" />
          <h2 id="serving-requests-heading" className="text-base font-semibold text-gray-900">My Serving Requests</h2>
        </div>
        <PageCard className="p-0 overflow-hidden">
          {requests.length > 0 ? (
            <ul className="divide-y divide-gray-100">
              {requests.map((req) => (
                <li key={req.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-gray-900">
                        {req.ministry_name || req.ministry?.name || `Ministry #${req.ministry_id}`}
                      </span>
                      <StatusPill status={req.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Submitted {displayDate(req.expressed_at || req.created_at) || 'recently'}
                    </p>
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      {confirmWithdrawId === req.id ? (
                        <>
                          <button
                            type="button"
                            disabled={withdrawingId === req.id}
                            onClick={() => handleWithdraw(req.id)}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {withdrawingId === req.id ? 'Withdrawing…' : 'Confirm Withdraw'}
                          </button>
                          <button
                            type="button"
                            disabled={withdrawingId === req.id}
                            onClick={() => setConfirmWithdrawId(null)}
                            className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmWithdrawId(req.id)}
                          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-center text-sm text-gray-500">No serving requests submitted.</p>
          )}
        </PageCard>
      </section>

      {/* Section 3 — Explore & Request to Serve */}
      <section className="space-y-3" aria-labelledby="explore-ministries-heading">
        <div className="flex items-center gap-2">
          <Sparkles size={18} aria-hidden="true" className="text-heroes-green" />
          <h2 id="explore-ministries-heading" className="text-base font-semibold text-gray-900">Explore &amp; Request to Serve</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {openMinistries.map((ministry) => {
            const eligibility = canRequestMinistry(ministry.id, activeMinistries, requests);
            return (
              <PageCard key={ministry.id} className="flex flex-col justify-between gap-4 p-5">
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-gray-900">{ministry.name}</h3>
                  <p className="text-sm leading-6 text-gray-600">{ministry.description || 'Serve alongside our church family.'}</p>
                </div>
                <div>
                  <button
                    type="button"
                    disabled={!eligibility.allowed}
                    onClick={() => { setSelectedMinistry(ministry); setNotes(''); setActionError(''); }}
                    className={eligibility.allowed
                      ? 'inline-flex min-h-9 items-center rounded-lg bg-heroes-green px-3.5 text-xs font-semibold text-church-primary-foreground shadow-sm transition hover:opacity-90'
                      : 'inline-flex min-h-9 cursor-not-allowed items-center rounded-lg border border-gray-200 bg-gray-100 px-3.5 text-xs font-semibold text-gray-500'}
                  >
                    {eligibility.allowed ? 'Request to Serve' : eligibility.reason}
                  </button>
                </div>
              </PageCard>
            );
          })}
        </div>
      </section>

      {/* Request to Serve Modal */}
      {selectedMinistry && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-ministry-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="request-ministry-title" className="text-lg font-semibold text-gray-900">
                  Request to Serve · {selectedMinistry.name}
                </h2>
                <p className="mt-1 text-sm text-gray-600">{selectedMinistry.description}</p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setSelectedMinistry(null)}
                className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitRequest} className="mt-4 space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Availability / Notes (optional)
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="Share which Sunday service you attend or any experience…"
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
                />
                <span className="mt-1 block text-right text-xs text-gray-400">{notes.length}/300</span>
              </label>
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setSelectedMinistry(null)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-heroes-green px-4 py-2 text-sm font-semibold text-church-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? 'Submitting…' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
}
