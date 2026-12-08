import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Info,
  MapPin,
  Megaphone,
  Search,
  UserRound,
  UsersRound,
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
  getMyLighthouseData,
  requestJoinLighthouse,
  submitLighthouseRsvp,
} from '../services/memberLifeApi';
import { lighthouseState } from '../services/memberLifeState';

export default function MyLighthouse() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const [rsvp, setRsvp] = useState(null);
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpNotice, setRsvpNotice] = useState('');
  const [search, setSearch] = useState('');
  const [requestedGroupIds, setRequestedGroupIds] = useState(() => new Set());
  const [joiningId, setJoiningId] = useState(null);
  const [joinNotice, setJoinNotice] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    getMyLighthouseData()
      .then((data) => {
        if (!active) return;
        setState({ loading: false, data, error: '' });
        setRsvp(data.rsvp);
        setRequestedGroupIds(new Set(data.pendingJoinRequestGroupIds ?? []));
      })
      .catch((err) => {
        if (!active) return;
        setState({ loading: false, data: null, error: err?.message || 'Unable to load your Lighthouse details.' });
      });
    return () => { active = false; };
  }, [currentUser]);

  const availableGroups = useMemo(
    () => state.data?.availableGroups ?? [],
    [state.data],
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return availableGroups;
    return availableGroups.filter((g) =>
      `${g.name || ''} ${g.description || ''} ${g.schedule || ''} ${g.area || ''}`.toLowerCase().includes(q),
    );
  }, [availableGroups, search]);

  async function handleRsvp(choice) {
    if (rsvpBusy) return;
    setRsvpBusy(true);
    setRsvpNotice('');
    try {
      const result = await submitLighthouseRsvp(state.data?.gathering?.id, choice);
      setRsvp(result.status);
      setRsvpNotice(choice === 'going' ? 'You are marked as Going.' : 'Marked as unable to attend.');
    } catch (err) {
      setRsvpNotice(err?.message || 'Unable to save your RSVP right now.');
    } finally {
      setRsvpBusy(false);
    }
  }

  async function handleRequestJoin(group) {
    if (joiningId !== null || requestedGroupIds.has(group.id)) return;
    setJoiningId(group.id);
    setJoinNotice('');
    try {
      await requestJoinLighthouse(group);
      setRequestedGroupIds((prev) => new Set(prev).add(group.id));
      setJoinNotice(`Join request sent for ${group.name}. A Lighthouse leader will follow up with you.`);
    } catch (err) {
      setJoinNotice(err?.message || 'Unable to send join request right now.');
    } finally {
      setJoiningId(null);
    }
  }

  if (isLoadingCurrentUser || state.loading) {
    return <PageSkeleton label="Loading My Lighthouse" variant="content" />;
  }
  if (!currentUser) {
    return <PageShell><PageError><Link className="font-semibold underline" to="/">Sign in</Link> to view your Lighthouse.</PageError></PageShell>;
  }
  if (state.error) {
    return <PageShell><PageError>{state.error}</PageError></PageShell>;
  }

  const groups = state.data?.groups ?? [];
  const gathering = state.data?.gathering ?? null;
  const announcements = state.data?.announcements ?? [];
  const roster = state.data?.roster ?? [];
  const assigned = lighthouseState(groups, gathering) === 'assigned';
  const primaryGroup = groups[0] ?? null;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        title="My Lighthouse"
        description="Your small group for fellowship, prayer, and weekly gatherings."
      />

      {state.data?.fallback && (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
          <span>Showing your live Lighthouse details from the dashboard with preview RSVP and join controls until dedicated member Lighthouse endpoints are enabled.</span>
        </p>
      )}

      {assigned && primaryGroup ? (
        <div className="space-y-6">
          {/* Group Header Card */}
          <section className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-0.5 text-xs font-semibold text-emerald-800">
                  <UsersRound size={13} aria-hidden="true" />
                  Assigned Lighthouse
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-gray-900">{primaryGroup.name}</h2>
                {primaryGroup.description && (
                  <p className="max-w-2xl text-sm leading-6 text-gray-700">{primaryGroup.description}</p>
                )}
              </div>
              <div className="shrink-0 space-y-1.5 rounded-xl border border-emerald-200/80 bg-white/85 px-4 py-3 text-xs text-gray-700">
                <p className="flex items-center gap-1.5 font-semibold text-gray-900">
                  <UserRound size={14} aria-hidden="true" className="text-emerald-700" />
                  Leader: {primaryGroup.leader_name || 'Lighthouse Leader'}
                </p>
                {primaryGroup.schedule && (
                  <p className="flex items-center gap-1.5">
                    <CalendarClock size={14} aria-hidden="true" className="text-emerald-700" />
                    {primaryGroup.schedule}
                  </p>
                )}
                {primaryGroup.area && (
                  <p className="flex items-center gap-1.5">
                    <MapPin size={14} aria-hidden="true" className="text-emerald-700" />
                    {primaryGroup.area}
                  </p>
                )}
              </div>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)]">
            <div className="space-y-5">
              {/* Next Gathering Card */}
              <PageCard className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-heroes-light text-heroes-green">
                    <CalendarClock size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Next Gathering</h3>
                    <p className="text-xs text-gray-500">Confirm your attendance for this week</p>
                  </div>
                </div>
                {gathering ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                      <p className="text-base font-semibold text-gray-900">{gathering.title}</p>
                      <p className="mt-1 text-sm text-gray-600">
                        {displayDate(gathering.confirmed_gathering_at, true)} (Manila)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Gathering RSVP">
                      <button
                        type="button"
                        disabled={rsvpBusy}
                        aria-pressed={rsvp === 'going'}
                        onClick={() => handleRsvp('going')}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                          rsvp === 'going'
                            ? 'bg-heroes-green text-white shadow-sm'
                            : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        Going
                      </button>
                      <button
                        type="button"
                        disabled={rsvpBusy}
                        aria-pressed={rsvp === 'cant_make_it'}
                        onClick={() => handleRsvp('cant_make_it')}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                          rsvp === 'cant_make_it'
                            ? 'bg-gray-800 text-white shadow-sm'
                            : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        Can&apos;t make it
                      </button>
                      {rsvpNotice && (
                        <span role="status" className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 size={14} aria-hidden="true" />
                          {rsvpNotice}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 p-5 text-center text-sm text-gray-500">
                    No upcoming gathering scheduled yet.
                  </p>
                )}
              </PageCard>

              {/* Group Announcements */}
              <PageCard className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-heroes-light text-heroes-green">
                    <Megaphone size={16} aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-semibold text-gray-900">Group Announcements</h3>
                </div>
                {announcements.length > 0 ? (
                  <div className="space-y-3">
                    {announcements.map((item) => (
                      <article key={item.id} className="rounded-r-xl border-l-4 border-heroes-green bg-heroes-light/40 p-4">
                        <h4 className="text-sm font-semibold text-gray-900">{item.title}</h4>
                        <p className="mt-1 text-xs text-gray-500">{displayDate(item.published_at)}</p>
                        <p className="mt-1.5 text-sm leading-6 text-gray-700">{item.body}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 p-5 text-center text-sm text-gray-500">
                    No group announcements posted yet.
                  </p>
                )}
              </PageCard>
            </div>

            {/* Fellowship Roster (first names + initials only) */}
            <PageCard className="h-fit space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-heroes-light text-heroes-green">
                  <UsersRound size={16} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Fellowship Roster</h3>
                  <p className="text-xs text-gray-500">First names only for member privacy</p>
                </div>
              </div>
              {roster.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {roster.map((person) => {
                    const first = (person.first_name || 'Member').trim();
                    const initial = first[0]?.toUpperCase() || '?';
                    return (
                      <li key={person.id} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 py-1 pl-1 pr-3 text-xs font-medium text-gray-800">
                        <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-800">
                          {initial}
                        </span>
                        {first}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">Group members will appear here once synced.</p>
              )}
            </PageCard>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Card for Unassigned Members */}
          <section className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900">Join a Lighthouse Small Group</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-700">
              Small groups meet weekly for fellowship, prayer, and encouragement. Browse the Lighthouses below to find one that fits your area and schedule.
            </p>
          </section>

          {joinNotice && (
            <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />
              {joinNotice}
            </p>
          )}

          {/* Find a Lighthouse */}
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-gray-900">Find a Lighthouse</h2>
              <label className="relative block w-full sm:w-72">
                <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <span className="sr-only">Filter Lighthouses by day or area</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by day, area, or name…"
                  className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-800 focus:border-emerald-700 focus:outline-none"
                />
              </label>
            </div>

            {filteredGroups.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGroups.map((group) => {
                  const requested = requestedGroupIds.has(group.id);
                  return (
                    <PageCard key={group.id} className="flex flex-col justify-between gap-4 p-5">
                      <div className="space-y-2">
                        <h3 className="text-base font-semibold text-gray-900">{group.name}</h3>
                        <p className="text-sm leading-6 text-gray-600">{group.description}</p>
                        <div className="space-y-1 pt-1 text-xs text-gray-500">
                          {group.schedule && (
                            <p className="flex items-center gap-1.5">
                              <CalendarClock size={13} aria-hidden="true" className="text-heroes-green" />
                              {group.schedule}
                            </p>
                          )}
                          {group.area && (
                            <p className="flex items-center gap-1.5">
                              <MapPin size={13} aria-hidden="true" className="text-heroes-green" />
                              {group.area}
                            </p>
                          )}
                        </div>
                      </div>
                      <div>
                        <button
                          type="button"
                          disabled={requested || joiningId === group.id}
                          onClick={() => handleRequestJoin(group)}
                          className={requested
                            ? 'inline-flex min-h-9 cursor-not-allowed items-center rounded-lg border border-gray-200 bg-gray-100 px-3.5 text-xs font-semibold text-gray-500'
                            : 'inline-flex min-h-9 items-center rounded-lg bg-heroes-green px-3.5 text-xs font-semibold text-church-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50'}
                        >
                          {requested ? 'Request Sent' : joiningId === group.id ? 'Requesting…' : 'Request to Join'}
                        </button>
                      </div>
                    </PageCard>
                  );
                })}
              </div>
            ) : (
              <PageCard className="border-dashed bg-gray-50/70 py-8 text-center text-sm text-gray-500">
                No Lighthouses match your search. Try a different day or area.
              </PageCard>
            )}
          </section>
        </div>
      )}
    </PageShell>
  );
}
