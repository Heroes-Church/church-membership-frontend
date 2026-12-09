import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Inbox,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  UserRoundPlus,
  UsersRound,
  X,
} from 'lucide-react';
import {
  MetricCard,
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import { displayDate } from '../components/admin/followUpDisplay';
import { ViewToggle } from '../components/admin/MinistryViews';
import {
  addLighthouseMember,
  createLighthouse,
  getLighthouse,
  lighthousePermissions as access,
  listEligibleLighthouseMembers,
  listLighthouses,
  publishLighthouseAnnouncement,
  removeLighthouseMember,
  reviewLighthouseJoinRequest,
  updateLighthouse,
  updateLighthouseMemberRole,
  updateLighthouseStatus,
} from '../services/lighthouseApi';

const ROLES = ['Member', 'Co-Leader', 'Leader'];

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lighthouse-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="lighthouse-modal-title" className="text-lg font-semibold text-gray-900">{title}</h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function LighthouseFormModal({ title, initial, onClose, onSave }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [area, setArea] = useState(initial?.area ?? '');
  const [schedule, setSchedule] = useState(initial?.schedule ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await onSave({
        name: name.trim(),
        area: area.trim() || null,
        schedule: schedule.trim() || null,
        description: description.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save Lighthouse.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <PageError>{error}</PageError>}
        <label className="block text-sm font-medium text-gray-700">
          Lighthouse name *
          <input
            required
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Lighthouse North — Hope Group"
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-gray-700">
            Area / Location
            <input
              maxLength={120}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Quezon City"
              className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Regular schedule
            <input
              maxLength={120}
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="e.g. Wednesdays · 7:00 PM"
              className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-gray-700">
          Description
          <textarea
            maxLength={1000}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of this small group…"
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
          />
        </label>
        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={busy || !name.trim()} className="rounded-lg bg-heroes-green px-4 py-2 text-sm font-semibold text-church-primary-foreground hover:opacity-90 disabled:opacity-50">
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AddMemberModal({ lighthouseId, onClose, onAdded }) {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('Member');
  const [result, setResult] = useState({ key: '', items: [] });
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      listEligibleLighthouseMembers(lighthouseId, query)
        .then((res) => { if (active) setResult({ key: query, items: res.data ?? [] }); })
        .catch(() => { if (active) setResult({ key: query, items: [] }); });
    }, 200);
    return () => { active = false; clearTimeout(timer); };
  }, [lighthouseId, query]);

  async function handleAdd(member) {
    if (busyId !== null) return;
    setBusyId(member.id);
    setError('');
    try {
      await addLighthouseMember(lighthouseId, { member_id: member.id, role });
      onAdded(`${member.name} added as ${role}.`);
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to add member.');
    } finally {
      setBusyId(null);
    }
  }

  const loading = result.key !== query;

  return (
    <Modal title="Add Member to Lighthouse" onClose={onClose}>
      <div className="space-y-4">
        {error && <PageError>{error}</PageError>}
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
          <label className="relative block">
            <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <span className="sr-only">Search eligible members</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search member name or email…"
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </label>
          <select
            aria-label="Role in Lighthouse"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800"
          >
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-gray-500">Searching eligible members…</p>
        ) : result.items.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">No eligible members found.</p>
        ) : (
          <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-100 px-3">
            {result.items.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="truncate text-sm font-medium text-gray-900">{member.name}</span>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => handleAdd(member)}
                  className="rounded-lg bg-heroes-green px-3 py-1.5 text-xs font-semibold text-church-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {busyId === member.id ? 'Adding…' : 'Add'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

export default function LighthouseManagement() {
  const { lighthouseId } = useParams();
  const navigate = useNavigate();
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const permissions = useMemo(
    () => (Array.isArray(currentUser?.effectivePermissions) ? currentUser.effectivePermissions : []),
    [currentUser],
  );

  const canView = permissions.includes(access.view);
  const canCreate = permissions.includes(access.create);
  const canUpdate = permissions.includes(access.update);
  const canDeactivate = permissions.includes(access.deactivate);
  const canViewMembers = permissions.includes(access.membersView);
  const canManageMembers = permissions.includes(access.membersManage);
  const canManageAnnouncements = permissions.includes(access.announcementsManage);

  // List state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [page, setPage] = useState(1);
  const [listRevision, setListRevision] = useState(0);
  const [listState, setListState] = useState({ key: '', response: null, error: '' });
  const [createOpen, setCreateOpen] = useState(false);
  const [view, setView] = useState(() => localStorage.getItem('heroes-lighthouse-view') === 'list' ? 'list' : 'grid');

  function changeView(mode) {
    localStorage.setItem('heroes-lighthouse-view', mode);
    setView(mode);
  }

  // Detail state
  const [detailRevision, setDetailRevision] = useState(0);
  const [detailState, setDetailState] = useState({ key: '', data: null, error: '' });
  const [detailTab, setDetailTab] = useState('roster');
  const [rosterSearch, setRosterSearch] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [gatheringAt, setGatheringAt] = useState('');
  const [mutating, setMutating] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const listKey = `${page}|${statusFilter}|${search.trim()}|${listRevision}`;
  const detailKey = `${lighthouseId || ''}|${detailRevision}`;

  useEffect(() => {
    if (!canView || lighthouseId) return;
    let active = true;
    const timer = setTimeout(() => {
      listLighthouses({ page, q: search, status: statusFilter })
        .then((response) => { if (active) setListState({ key: listKey, response, error: '' }); })
        .catch((err) => { if (active) setListState({ key: listKey, response: null, error: err?.message || 'Unable to load Lighthouses.' }); });
    }, 200);
    return () => { active = false; clearTimeout(timer); };
  }, [canView, lighthouseId, listKey, page, search, statusFilter]);

  useEffect(() => {
    if (!canView || !lighthouseId) return;
    let active = true;
    getLighthouse(lighthouseId)
      .then((res) => { if (active) setDetailState({ key: detailKey, data: res.data, error: '' }); })
      .catch((err) => { if (active) setDetailState({ key: detailKey, data: null, error: err?.message || 'Unable to load Lighthouse details.' }); });
    return () => { active = false; };
  }, [canView, lighthouseId, detailKey]);

  if (isLoadingCurrentUser) return <PageSkeleton label="Checking Lighthouse access" variant="table" />;
  if (!currentUser) {
    return <PageShell><PageError><Link className="font-semibold underline" to="/">Sign in</Link> to manage Lighthouses.</PageError></PageShell>;
  }
  if (!canView && !canCreate) {
    return <PageShell><PageError>Your account does not have permission to manage Lighthouses.</PageError></PageShell>;
  }

  async function handleCreate(body) {
    const res = await createLighthouse(body);
    setNotice(`${res.data.name} created.`);
    setListRevision((v) => v + 1);
    navigate(`/admin/lighthouses/${res.data.id}`);
  }

  async function handleUpdate(body) {
    await updateLighthouse(lighthouseId, body);
    setNotice('Lighthouse details updated.');
    setDetailRevision((v) => v + 1);
  }

  async function handleToggleStatus(group) {
    if (mutating) return;
    setMutating(true);
    setActionError('');
    try {
      await updateLighthouseStatus(group.id, !group.is_active);
      setNotice(group.is_active ? `${group.name} deactivated.` : `${group.name} reactivated.`);
      setDetailRevision((v) => v + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to update status.');
    } finally {
      setMutating(false);
    }
  }

  async function handleRoleChange(membershipId, role) {
    if (mutating) return;
    setMutating(true);
    setActionError('');
    try {
      await updateLighthouseMemberRole(lighthouseId, membershipId, role);
      setNotice('Member role updated.');
      setDetailRevision((v) => v + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to update member role.');
    } finally {
      setMutating(false);
    }
  }

  async function handleConfirmRemove() {
    if (!removeTarget || mutating) return;
    setMutating(true);
    setActionError('');
    try {
      await removeLighthouseMember(lighthouseId, removeTarget.id);
      setNotice(`${removeTarget.name} removed from this Lighthouse.`);
      setRemoveTarget(null);
      setDetailRevision((v) => v + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to remove member.');
    } finally {
      setMutating(false);
    }
  }

  async function handleReviewJoinRequest(request, decision) {
    if (mutating) return;
    setMutating(true);
    setActionError('');
    try {
      await reviewLighthouseJoinRequest(lighthouseId, request.id, { decision });
      setNotice(
        decision === 'approve'
          ? `${request.member_name} approved and added to the Lighthouse roster.`
          : `Join request from ${request.member_name} declined.`,
      );
      setDetailRevision((v) => v + 1);
      setListRevision((v) => v + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to process join request.');
    } finally {
      setMutating(false);
    }
  }

  async function handlePublishAnnouncement(event) {
    event.preventDefault();
    if (!announcementTitle.trim() || !announcementBody.trim() || mutating) return;
    setMutating(true);
    setActionError('');
    try {
      await publishLighthouseAnnouncement(lighthouseId, {
        title: announcementTitle.trim(),
        body: announcementBody.trim(),
        ...(gatheringAt ? { confirmed_gathering_at: gatheringAt } : {}),
      });
      setAnnouncementTitle('');
      setAnnouncementBody('');
      setGatheringAt('');
      setNotice('Lighthouse announcement published.');
      setDetailRevision((v) => v + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to publish announcement.');
    } finally {
      setMutating(false);
    }
  }

  // DETAIL VIEW
  if (lighthouseId) {
    const group = detailState.data;
    const loadingDetail = detailState.key !== detailKey && !group;
    const filteredRoster = (group?.roster ?? []).filter((m) =>
      !rosterSearch.trim() || `${m.name || ''} ${m.role || ''}`.toLowerCase().includes(rosterSearch.trim().toLowerCase()),
    );

    return (
      <PageShell className="space-y-6">
        <header className="space-y-4 border-b border-gray-200 pb-5">
          <Link
            to="/admin/lighthouses"
            onClick={() => { setNotice(''); setActionError(''); }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Lighthouses
          </Link>

          {loadingDetail && <PageSkeleton label="Loading Lighthouse" variant="content" />}
          {detailState.error && <PageError>{detailState.error}</PageError>}

          {group && (
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">{group.name}</h1>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${group.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                    {group.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {group.description && <p className="mt-1 max-w-3xl text-sm text-gray-600">{group.description}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1"><UserRound size={13} />Leader: {group.leader_name || 'Unassigned'}</span>
                  {group.area && <span className="inline-flex items-center gap-1"><MapPin size={13} />{group.area}</span>}
                  {group.schedule && <span className="inline-flex items-center gap-1"><CalendarClock size={13} />{group.schedule}</span>}
                  <span className="inline-flex items-center gap-1"><UsersRound size={13} />{group.active_members_count} members</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
                {canManageMembers && group.is_active && (
                  <button
                    type="button"
                    onClick={() => setAddMemberOpen(true)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-heroes-green px-3.5 text-sm font-semibold text-church-primary-foreground hover:opacity-90"
                  >
                    <UserRoundPlus size={15} />Add Member
                  </button>
                )}
                {canUpdate && (
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <Pencil size={14} />Edit Details
                  </button>
                )}
                {canDeactivate && (
                  <button
                    type="button"
                    disabled={mutating}
                    onClick={() => handleToggleStatus(group)}
                    className="inline-flex min-h-9 items-center rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {group.is_active ? 'Deactivate' : 'Reactivate'}
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {notice && (
          <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />{notice}
          </p>
        )}
        {actionError && <PageError>{actionError}</PageError>}

        {group && (
          <>
            <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={detailTab === 'roster'}
                onClick={() => setDetailTab('roster')}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold ${
                  detailTab === 'roster' ? 'bg-heroes-green text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <UsersRound size={15} />Members Roster ({group.active_members_count})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={detailTab === 'requests'}
                onClick={() => setDetailTab('requests')}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold ${
                  detailTab === 'requests' ? 'bg-heroes-green text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Inbox size={15} />
                Join Requests
                {(group.pending_join_requests_count ?? 0) > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    detailTab === 'requests' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {group.pending_join_requests_count}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={detailTab === 'announcements'}
                onClick={() => setDetailTab('announcements')}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold ${
                  detailTab === 'announcements' ? 'bg-heroes-green text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Megaphone size={15} />Gatherings &amp; Announcements
              </button>
            </div>

            {detailTab === 'roster' && (
              <PageCard className="p-0 overflow-hidden">
                {!canViewMembers ? (
                  <p className="p-6 text-sm text-gray-500">Your account does not have permission to view this Lighthouse roster.</p>
                ) : (
                  <>
                    <div className="border-b border-gray-100 p-4">
                      <label className="relative block max-w-sm">
                        <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <span className="sr-only">Search roster</span>
                        <input
                          type="search"
                          value={rosterSearch}
                          onChange={(e) => setRosterSearch(e.target.value)}
                          placeholder="Search roster…"
                          className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none"
                        />
                      </label>
                    </div>
                    {filteredRoster.length === 0 ? (
                      <p className="py-10 text-center text-sm text-gray-500">No members in this Lighthouse yet.</p>
                    ) : (
                      <ul className="divide-y divide-gray-100">
                        {filteredRoster.map((m) => (
                          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900">{m.name || `Member #${m.member_id}`}</p>
                              <p className="text-xs text-gray-500">Joined {displayDate(m.joined_at) || '—'}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              {canManageMembers ? (
                                <>
                                  <select
                                    aria-label={`Role for ${m.name}`}
                                    value={m.role}
                                    disabled={mutating}
                                    onChange={(e) => handleRoleChange(m.id, e.target.value)}
                                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800"
                                  >
                                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => setRemoveTarget(m)}
                                    aria-label={`Remove ${m.name}`}
                                    className="rounded-md p-2 text-red-500 hover:bg-red-50"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              ) : (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{m.role}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </PageCard>
            )}

            {detailTab === 'requests' && (
              <PageCard className="p-0 overflow-hidden">
                {!canViewMembers ? (
                  <p className="p-6 text-sm text-gray-500">Your account does not have permission to view join requests.</p>
                ) : !(group.join_requests?.length) ? (
                  <p className="py-10 text-center text-sm text-gray-500">No join requests for this Lighthouse yet.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {group.join_requests.map((req) => (
                      <li key={req.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-gray-900">{req.member_name}</p>
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              req.status === 'pending'
                                ? 'bg-amber-50 text-amber-800'
                                : req.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-gray-100 text-gray-600'
                            }`}>
                              {req.status}
                            </span>
                          </div>
                          {req.notes && <p className="text-xs text-gray-600">{req.notes}</p>}
                          <p className="text-xs text-gray-500">
                            Requested {displayDate(req.created_at) || '—'}
                            {req.reviewed_at ? ` · Reviewed ${displayDate(req.reviewed_at)}${req.reviewer_name ? ` by ${req.reviewer_name}` : ''}` : ''}
                          </p>
                        </div>
                        {req.status === 'pending' && canManageMembers && group.is_active && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={mutating}
                              onClick={() => handleReviewJoinRequest(req, 'approve')}
                              className="inline-flex items-center gap-1 rounded-lg bg-heroes-green px-3 py-1.5 text-xs font-semibold text-church-primary-foreground hover:opacity-90 disabled:opacity-50"
                            >
                              <Check size={14} />Approve
                            </button>
                            <button
                              type="button"
                              disabled={mutating}
                              onClick={() => handleReviewJoinRequest(req, 'decline')}
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                              <X size={14} />Decline
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </PageCard>
            )}

            {detailTab === 'announcements' && (
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,1fr)]">
                <PageCard className="space-y-4">
                  <h2 className="text-sm font-semibold text-gray-900">Published Notices &amp; Gatherings</h2>
                  {group.upcoming_gathering && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Next Scheduled Gathering</p>
                          <p className="mt-1 text-base font-semibold text-gray-900">{group.upcoming_gathering.title}</p>
                          <p className="mt-0.5 text-xs text-gray-700">{displayDate(group.upcoming_gathering.confirmed_gathering_at, true)} (Manila)</p>
                        </div>
                        {group.upcoming_gathering.rsvp_summary && (
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <span className="rounded-full bg-emerald-700 px-2.5 py-1 text-white">
                              {group.upcoming_gathering.rsvp_summary.going} Going
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-1 text-gray-700 border border-emerald-200">
                              {group.upcoming_gathering.rsvp_summary.cant_make_it} Can&apos;t make it
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {group.announcements?.length ? (
                    <div className="space-y-3">
                      {group.announcements.map((a) => (
                        <article key={a.id} className="rounded-r-xl border-l-4 border-heroes-green bg-heroes-light/40 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-gray-900">{a.title}</h3>
                            {a.rsvp_summary && (
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                                {a.rsvp_summary.going} Going · {a.rsvp_summary.cant_make_it} Can&apos;t make it
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-gray-500">
                            Posted {displayDate(a.published_at)}
                            {a.confirmed_gathering_at ? ` · Gathering ${displayDate(a.confirmed_gathering_at, true)}` : ''}
                          </p>
                          <p className="mt-1.5 text-sm text-gray-700">{a.body}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="py-6 text-center text-sm text-gray-500">No announcements published for this Lighthouse yet.</p>
                  )}
                </PageCard>

                {canManageAnnouncements && group.is_active && (
                  <PageCard className="h-fit space-y-4">
                    <h2 className="text-sm font-semibold text-gray-900">Schedule Gathering / Post Notice</h2>
                    <form onSubmit={handlePublishAnnouncement} className="space-y-3">
                      <label className="block text-xs font-medium text-gray-700">
                        Title *
                        <input
                          required
                          maxLength={150}
                          value={announcementTitle}
                          onChange={(e) => setAnnouncementTitle(e.target.value)}
                          placeholder="e.g. Wednesday Fellowship & Prayer"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </label>
                      <label className="block text-xs font-medium text-gray-700">
                        Message *
                        <textarea
                          required
                          maxLength={2000}
                          rows={3}
                          value={announcementBody}
                          onChange={(e) => setAnnouncementBody(e.target.value)}
                          placeholder="Details for group members…"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </label>
                      <label className="block text-xs font-medium text-gray-700">
                        Gathering date &amp; time (optional, Manila)
                        <input
                          type="datetime-local"
                          value={gatheringAt}
                          onChange={(e) => setGatheringAt(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={mutating || !announcementTitle.trim() || !announcementBody.trim()}
                        className="w-full rounded-lg bg-heroes-green px-4 py-2 text-sm font-semibold text-church-primary-foreground hover:opacity-90 disabled:opacity-50"
                      >
                        {mutating ? 'Publishing…' : 'Publish to Lighthouse'}
                      </button>
                    </form>
                  </PageCard>
                )}
              </div>
            )}
          </>
        )}

        {editOpen && group && (
          <LighthouseFormModal
            title="Edit Lighthouse Details"
            initial={group}
            onClose={() => setEditOpen(false)}
            onSave={handleUpdate}
          />
        )}
        {addMemberOpen && group && (
          <AddMemberModal
            lighthouseId={group.id}
            onClose={() => setAddMemberOpen(false)}
            onAdded={(msg) => { setNotice(msg); setDetailRevision((v) => v + 1); }}
          />
        )}
        {removeTarget && (
          <Modal title="Remove member from Lighthouse?" onClose={() => setRemoveTarget(null)}>
            <p className="text-sm text-gray-600">
              End <strong>{removeTarget.name}</strong>&apos;s active membership in this Lighthouse? Past history will be retained.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setRemoveTarget(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">
                Cancel
              </button>
              <button type="button" disabled={mutating} onClick={handleConfirmRemove} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                {mutating ? 'Removing…' : 'Remove Member'}
              </button>
            </div>
          </Modal>
        )}
      </PageShell>
    );
  }

  // OVERVIEW LIST VIEW
  const groups = listState.response?.data ?? [];
  const summary = listState.response?.summary;
  const meta = listState.response?.meta;
  const listLoading = listState.key !== listKey && !listState.response;
  const connectedRate = summary && summary.active_members > 0
    ? Math.round((summary.connected_members / summary.active_members) * 100)
    : 0;

  return (
    <PageShell className="space-y-6">
      <PageHeader
        title="Lighthouse Management"
        description="Manage church small groups, leaders, rosters, and weekly gatherings."
        actions={canCreate && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-heroes-green px-4 text-sm font-semibold text-church-primary-foreground shadow-sm hover:opacity-90"
          >
            <Plus size={16} aria-hidden="true" />New Lighthouse
          </button>
        )}
      />

      {summary && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Active Lighthouses" value={summary.active_lighthouses} detail="Small groups currently active" delay={0} />
          <MetricCard label="Connected members" value={`${connectedRate}%`} detail={`${summary.connected_members} of ${summary.active_members} active members`} delay={60} />
          <MetricCard label="Unassigned members" value={summary.unassigned_members} detail="Active members not yet in a Lighthouse" delay={120} />
          <MetricCard label="Pending join requests" value={summary.pending_join_requests ?? 0} detail="Members awaiting group approval" delay={180} />
        </section>
      )}

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />{notice}
        </p>
      )}
      {listState.error && <PageError>{listState.error}</PageError>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block flex-1 max-w-md">
          <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <span className="sr-only">Search Lighthouses</span>
          <input
            type="search"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            placeholder="Search by name, area, schedule, or leader…"
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Filter Lighthouses">
            {[['active', 'Active'], ['inactive', 'Inactive']].map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="radio"
                aria-checked={statusFilter === val}
                onClick={() => { setPage(1); setStatusFilter(val); }}
                className={statusFilter === val
                  ? 'rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white'
                  : 'rounded-full border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50'}
              >
                {label}
              </button>
            ))}
          </div>
          <ViewToggle view={view} onChange={changeView} />
        </div>
      </div>

      {listLoading ? (
        <PageSkeleton label="Loading Lighthouses" variant="table" />
      ) : groups.length === 0 ? (
        <PageCard className="border-dashed bg-gray-50/70 py-12 text-center">
          <UsersRound size={28} aria-hidden="true" className="mx-auto text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-700">
            {search.trim() ? 'No Lighthouses match your search.' : `No ${statusFilter} Lighthouses found.`}
          </p>
        </PageCard>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <Link
              key={group.id}
              to={`/admin/lighthouses/${group.id}`}
              className="group flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold text-gray-900 group-hover:text-heroes-green">{group.name}</h2>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {(group.pending_join_requests_count ?? 0) > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {group.pending_join_requests_count} pending
                      </span>
                    )}
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${group.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                      {group.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                {group.description && <p className="line-clamp-2 text-xs leading-5 text-gray-600">{group.description}</p>}
                <div className="space-y-1 pt-1 text-xs text-gray-500">
                  <p className="flex items-center gap-1.5"><UserRound size={13} className="text-heroes-green" />Leader: {group.leader_name || 'Unassigned'}</p>
                  {group.area && <p className="flex items-center gap-1.5"><MapPin size={13} className="text-heroes-green" />{group.area}</p>}
                  {group.schedule && <p className="flex items-center gap-1.5"><CalendarClock size={13} className="text-heroes-green" />{group.schedule}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-600">
                <span className="font-semibold text-gray-900">{group.active_members_count} {group.active_members_count === 1 ? 'member' : 'members'}</span>
                <span className="truncate text-gray-500">
                  {group.next_gathering ? `Next: ${displayDate(group.next_gathering.confirmed_gathering_at)}` : 'No gathering scheduled'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <PageCard className="overflow-x-auto p-0">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th scope="col" className="px-4 py-3">Lighthouse</th>
                <th scope="col" className="px-4 py-3">Leader</th>
                <th scope="col" className="px-4 py-3">Schedule &amp; Area</th>
                <th scope="col" className="px-4 py-3">Members</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {groups.map((group) => (
                <tr key={group.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-gray-900">{group.name}</div>
                    {group.description && (
                      <div className="mt-0.5 line-clamp-1 text-xs text-gray-500">{group.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{group.leader_name || 'Unassigned'}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {[group.schedule, group.area].filter(Boolean).join(' · ') || 'Not specified'}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {group.active_members_count}
                    {(group.pending_join_requests_count ?? 0) > 0 && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {group.pending_join_requests_count} pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${group.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                      {group.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/admin/lighthouses/${group.id}`}
                      aria-label={`View details for ${group.name}`}
                      className="inline-flex items-center rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-heroes-green hover:bg-emerald-50"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PageCard>
      )}

      {meta?.last_page > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <button type="button" disabled={page >= meta.last_page} onClick={() => setPage(page + 1)} className="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}

      {createOpen && (
        <LighthouseFormModal
          title="New Lighthouse"
          onClose={() => setCreateOpen(false)}
          onSave={handleCreate}
        />
      )}
    </PageShell>
  );
}
