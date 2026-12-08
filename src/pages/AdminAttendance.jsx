import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  Eye,
  LoaderCircle,
  LockKeyhole,
  Plus,
  QrCode,
  Repeat2,
  Search,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';
import { ApiError } from '../services/api';
import AttendanceQrModal from '../components/attendance/AttendanceQrModal';
import RecurringAttendanceTab from '../components/attendance/RecurringAttendanceTab';
import {
  MetricCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import {
  checkInMember,
  closeAttendanceSession,
  createAttendanceSession,
  deleteAttendanceRecord,
  deleteAttendanceSession,
  getPublicAttendanceLink,
  listAttendanceRecords,
  listAttendanceSessions,
  listEligibleMembers,
  updateAttendanceSessionClassification,
} from '../services/attendanceApi';

const pageItems = (response) => (Array.isArray(response?.data) ? response.data : []);

const errorMessageFor = (error, fallback) => {
  if (error instanceof ApiError && error.status === 401) return 'Your sign-in has expired. Please sign in again.';
  if (error instanceof ApiError && error.status === 403) return 'Your account does not have permission for this attendance operation.';
  if (error instanceof TypeError) return 'Could not connect to the server. Check that the backend is running.';
  return error instanceof Error ? error.message : fallback;
};

const formatSessionDate = (value) => {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};

const formatTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

const recordName = (record) => record?.user?.name
  || record?.member_name
  || record?.member?.user?.name
  || [record?.guest_first_name, record?.guest_last_name].filter(Boolean).join(' ')
  || 'Unnamed attendee';

const recordUserId = (record) => record?.user_id ?? record?.user?.id ?? record?.member?.user_id;

const sessionTypeLabel = (session) => {
  if (session?.session_type === 'event') return 'Event';
  if (session?.congregation === 'tagalog') return 'Tagalog Congregation';
  if (session?.congregation === 'english') return 'English Congregation';
  return 'Sunday Service';
};

function Skeleton({ label = 'Loading attendance data…' }) {
  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="flex items-center justify-between gap-4">
        <span className="h-5 w-40 animate-pulse rounded bg-gray-200 motion-reduce:animate-none" />
        <span className="h-9 w-28 animate-pulse rounded-lg bg-gray-200 motion-reduce:animate-none" />
      </div>
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-4 border-t border-gray-100 pt-4">
          <span className="size-10 animate-pulse rounded-xl bg-gray-200 motion-reduce:animate-none" />
          <span className="h-4 flex-1 animate-pulse rounded bg-gray-200 motion-reduce:animate-none" />
          <span className="h-4 w-20 animate-pulse rounded bg-gray-200 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

function Dialog({ title, children, onClose, labelledBy = 'attendance-dialog-title' }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <section className="w-full max-w-lg rounded-xl border border-gray-100 bg-white p-6 shadow-2xl">
        <header className="mb-5 flex items-start justify-between gap-4">
          <h2 id={labelledBy} className="text-xl font-semibold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100"><X size={19} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}

function Notice({ notice, onDismiss }) {
  if (!notice) return null;
  return (
    <div className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${notice.success ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`} role={notice.success ? 'status' : 'alert'}>
      {notice.success ? <Check size={17} /> : <CircleAlert size={17} />}
      <span>{notice.message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="ml-auto"><X size={16} /></button>
    </div>
  );
}

export default function AdminAttendance() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const permissions = Array.isArray(currentUser?.effectivePermissions)
    ? currentUser.effectivePermissions
    : [];
  const canManageAttendance = permissions.includes('attendance.sessions.manage');
  const canViewAttendance = permissions.includes('attendance.sessions.view');
  const canCheckIn = currentUser?.modules?.attendance_member_picker === true;
  const canIssueQr = canManageAttendance;
  const canViewRecords = permissions.includes('attendance.reports.view');
  const canCorrectRecords = canManageAttendance;
  const [activeTab, setActiveTab] = useState('sessions');
  const [sessions, setSessions] = useState([]);
  const [summary, setSummary] = useState({
    total_sessions: 0,
    last_session_attendance: 0,
    average_attendance: 0,
    recurring_schedules: 0,
  });
  const [sessionQuery, setSessionQuery] = useState('');
  const [sessionPage, setSessionPage] = useState(1);
  const [sessionPagination, setSessionPagination] = useState(null);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [detailSession, setDetailSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [recordQuery, setRecordQuery] = useState('');
  const [recordPage, setRecordPage] = useState(1);
  const [recordPagination, setRecordPagination] = useState(null);
  const [recordReload, setRecordReload] = useState(0);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberPage, setMemberPage] = useState(1);
  const [memberPagination, setMemberPagination] = useState(null);
  const [membersLoading, setMembersLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('Sunday Service');
  const [newSessionType, setNewSessionType] = useState('sunday_service');
  const [newCongregation, setNewCongregation] = useState('english');
  const [newVenue, setNewVenue] = useState('');
  const [classificationOpen, setClassificationOpen] = useState(false);
  const [classificationType, setClassificationType] = useState('sunday_service');
  const [classificationCongregation, setClassificationCongregation] = useState('english');
  const [classificationVenue, setClassificationVenue] = useState('');
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [closeConfirm, setCloseConfirm] = useState(false);
  const [deleteConfirmSession, setDeleteConfirmSession] = useState(null);
  const [deleteConfirmRecord, setDeleteConfirmRecord] = useState(null);
  const [qrModal, setQrModal] = useState(null);
  const [qrLoadingId, setQrLoadingId] = useState(null);
  const [pendingCheckIns, setPendingCheckIns] = useState(() => new Set());
  const checkInLocks = useRef(new Set());

  useEffect(() => {
    if (isLoadingCurrentUser || !currentUser || !canViewAttendance) return undefined;
    let active = true;
    listAttendanceSessions(sessionPage, sessionQuery)
      .then((response) => {
        if (!active) return;
        setSessions(pageItems(response));
        setSessionPagination(response.meta || response);
        setSummary((current) => ({ ...current, ...(response.summary || {}) }));
        setError('');
      })
      .catch((loadError) => {
        if (active) setError(errorMessageFor(loadError, 'Unable to load attendance sessions.'));
      })
      .finally(() => {
        if (active) setSessionsLoading(false);
      });
    return () => { active = false; };
  }, [canViewAttendance, currentUser, isLoadingCurrentUser, refreshKey, sessionPage, sessionQuery]);

  useEffect(() => {
    if (!detailSession?.id || !canViewRecords) return undefined;
    let active = true;
    listAttendanceRecords(detailSession.id, recordPage, recordQuery)
      .then((response) => {
        if (!active) return;
        setRecords(pageItems(response.records));
        setRecordPagination(response.records?.meta || response.records || null);
        setDetailSession((current) => current?.id === detailSession.id
          ? {
            ...current,
            ...(response.status ? { status: response.status } : {}),
            records_count: response.total_checked_in,
          }
          : current);
        setError('');
      })
      .catch((loadError) => {
        if (active) setError(errorMessageFor(loadError, 'Unable to load attendee records.'));
      })
      .finally(() => {
        if (active) setRecordsLoading(false);
      });
    return () => { active = false; };
  }, [canViewRecords, detailSession?.id, recordPage, recordQuery, recordReload]);

  useEffect(() => {
    if (!addMemberOpen || !canCheckIn) return undefined;
    let active = true;
    listEligibleMembers(memberPage)
      .then((response) => {
        if (!active) return;
        setMembers(pageItems(response));
        setMemberPagination(response.meta || response);
      })
      .catch((loadError) => {
        if (active) setError(errorMessageFor(loadError, 'Unable to load eligible members.'));
      })
      .finally(() => {
        if (active) setMembersLoading(false);
      });
    return () => { active = false; };
  }, [addMemberOpen, canCheckIn, memberPage]);

  const checkedInIds = useMemo(
    () => new Set(records.map(recordUserId).filter((id) => id != null)),
    [records],
  );
  const filteredMembers = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();
    if (!query) return members;
    return members.filter((member) => `${member.name || ''} ${member.email || ''}`.toLowerCase().includes(query));
  }, [members, memberSearch]);

  function viewSession(session) {
    setDetailSession(session);
    setRecords([]);
    setRecordQuery('');
    setRecordPage(1);
    setRecordsLoading(true);
    setRecordReload((value) => value + 1);
    setNotice(null);
  }

  function refreshRecords() {
    setRecordsLoading(true);
    setRecordReload((value) => value + 1);
    setRefreshKey((value) => value + 1);
  }

  async function handleCreateSession(event) {
    event.preventDefault();
    if (mutating || !newTitle.trim()) return;
    setMutating(true);
    setError('');
    setNotice(null);
    try {
      const response = await createAttendanceSession({
        title: newTitle.trim(),
        sessionType: newSessionType,
        congregation: newSessionType === 'sunday_service' ? newCongregation : null,
        venue: newSessionType === 'event' ? newVenue.trim() : null,
      });
      setCreateOpen(false);
      setNewTitle('Sunday Service');
      setNewVenue('');
      setSessionQuery('');
      setSessionPage(1);
      viewSession(response.session);
      setRefreshKey((value) => value + 1);
      setNotice({ success: true, message: 'Attendance session created.' });
    } catch (createError) {
      setNotice({ success: false, message: errorMessageFor(createError, 'Unable to create the session.') });
    } finally {
      setMutating(false);
    }
  }

  function openClassification() {
    setClassificationType(detailSession?.session_type || 'sunday_service');
    setClassificationCongregation(detailSession?.congregation || 'english');
    setClassificationVenue(detailSession?.venue || '');
    setClassificationOpen(true);
  }

  async function saveClassification(event) {
    event.preventDefault();
    if (!detailSession || mutating) return;
    setMutating(true);
    setNotice(null);
    try {
      const response = await updateAttendanceSessionClassification(
        detailSession.id,
        classificationType,
        classificationType === 'sunday_service' ? classificationCongregation : null,
        classificationType === 'event' ? classificationVenue.trim() : null,
      );
      setDetailSession((current) => ({ ...current, ...response.session }));
      setSessions((current) => current.map((session) => session.id === detailSession.id
        ? { ...session, ...response.session }
        : session));
      setClassificationOpen(false);
      setNotice({ success: true, message: 'Session type updated.' });
    } catch (saveError) {
      setNotice({ success: false, message: errorMessageFor(saveError, 'Unable to update the session type.') });
    } finally {
      setMutating(false);
    }
  }

  async function handleCloseSession() {
    if (!detailSession || mutating) return;
    setMutating(true);
    try {
      const response = await closeAttendanceSession(detailSession.id);
      setDetailSession((current) => ({ ...current, ...response.session }));
      setSessions((current) => current.map((session) => session.id === detailSession.id
        ? { ...session, ...response.session }
        : session));
      setCloseConfirm(false);
      setNotice({ success: true, message: 'Attendance session closed.' });
      setRefreshKey((value) => value + 1);
    } catch (closeError) {
      setCloseConfirm(false);
      setNotice({ success: false, message: errorMessageFor(closeError, 'Unable to close this session.') });
    } finally {
      setMutating(false);
    }
  }

  async function handleOpenQr(session) {
    setQrLoadingId(session.id);
    setNotice(null);
    try {
      const response = await getPublicAttendanceLink(session.id);
      setQrModal({
        title: `${session.title || 'Attendance Session'} QR Code`,
        subtitle: formatSessionDate(session.started_at),
        path: response.path,
      });
    } catch (linkError) {
      setNotice({ success: false, message: errorMessageFor(linkError, 'Unable to create the check-in QR code.') });
    } finally {
      setQrLoadingId(null);
    }
  }

  async function handleDeleteSession() {
    if (!deleteConfirmSession || mutating) return;
    const deletingId = deleteConfirmSession.id;
    setMutating(true);
    try {
      await deleteAttendanceSession(deletingId);
      setSessions((current) => current.filter((session) => session.id !== deletingId));
      setDeleteConfirmSession(null);
      setNotice({ success: true, message: 'Empty session deleted.' });
      setRefreshKey((value) => value + 1);
    } catch (deleteError) {
      setDeleteConfirmSession(null);
      setNotice({ success: false, message: errorMessageFor(deleteError, 'Unable to delete the session.') });
    } finally {
      setMutating(false);
    }
  }

  async function handleCheckIn(member) {
    if (!detailSession || detailSession.status !== 'open') return;
    if (checkedInIds.has(member.id) || checkInLocks.current.has(member.id)) return;
    checkInLocks.current.add(member.id);
    setPendingCheckIns((current) => new Set(current).add(member.id));
    setMutating(true);
    try {
      await checkInMember(detailSession.id, member.id);
      setAddMemberOpen(false);
      setNotice({ success: true, message: `${member.name} was checked in.` });
      refreshRecords();
    } catch (checkInError) {
      setNotice({ success: false, message: errorMessageFor(checkInError, 'Unable to check in this member.') });
    } finally {
      checkInLocks.current.delete(member.id);
      setPendingCheckIns((current) => {
        const next = new Set(current);
        next.delete(member.id);
        return next;
      });
      setMutating(false);
    }
  }

  async function handleDeleteRecord() {
    if (!detailSession || !deleteConfirmRecord || mutating) return;
    setMutating(true);
    try {
      await deleteAttendanceRecord(detailSession.id, deleteConfirmRecord.id);
      setDeleteConfirmRecord(null);
      setNotice({ success: true, message: `${recordName(deleteConfirmRecord)} was removed from attendance.` });
      refreshRecords();
    } catch (deleteError) {
      setDeleteConfirmRecord(null);
      setNotice({ success: false, message: errorMessageFor(deleteError, 'Unable to remove the attendance record.') });
    } finally {
      setMutating(false);
    }
  }

  if (isLoadingCurrentUser) return <PageSkeleton label="Checking attendance access" variant="table" />;
  if (!currentUser) {
    return <PageShell><PageError><Link className="font-semibold underline" to="/">Sign in</Link> to view attendance.</PageError></PageShell>;
  }

  if (!canViewAttendance) {
    return <PageShell><PageError>Your account does not have permission to view attendance.</PageError></PageShell>;
  }

  const tabs = [
    { key: 'sessions', label: 'Sessions', icon: CalendarDays },
    { key: 'recurring', label: `Recurring${summary.recurring_schedules ? ` (${summary.recurring_schedules})` : ''}`, icon: Repeat2 },
  ];

  const summaryCards = [
    { label: 'Total Sessions', value: summary.total_sessions, detail: 'Recorded attendance sessions' },
    { label: 'Last Session', value: summary.last_session_attendance, detail: 'Check-ins in the latest session' },
    { label: 'Avg. Attendance', value: Number(summary.average_attendance || 0).toLocaleString(), detail: 'Average check-ins per session' },
  ];
  const isOpen = detailSession?.status === 'open';
  const detailCount = detailSession?.records_count ?? recordPagination?.total ?? records.length;

  return (
    <PageShell className="attendance-page">
      {detailSession ? (
        <section className="space-y-5">
          <PageHeader
            title={detailSession.title || 'Attendance Session'}
            eyebrow="Attendance session"
            icon={CalendarDays}
            description={
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{formatSessionDate(detailSession.started_at)}</span>
                {detailSession.venue && <span>Venue: {detailSession.venue}</span>}
                <button type="button" onClick={openClassification} disabled={!canManageAttendance || Boolean(detailSession.recurring_schedule_id)} className="font-medium attendance-primary-text hover:underline disabled:cursor-default disabled:no-underline">{sessionTypeLabel(detailSession)}{detailSession.recurring_schedule_id ? ' · Managed by recurring schedule' : canManageAttendance ? ' · Edit details' : ''}</button>
              </div>
            }
            actions={
              <>
              <button type="button" onClick={() => { setDetailSession(null); setRecords([]); setRecordQuery(''); setRecordPage(1); setNotice(null); }} aria-label="Back to sessions" className="mt-1 rounded-full p-2 text-gray-600 hover:bg-gray-100"><ArrowLeft size={19} /></button>
              {canIssueQr && <button type="button" onClick={() => void handleOpenQr(detailSession)} disabled={!isOpen || qrLoadingId === detailSession.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"><QrCode size={16} />QR Code</button>}
              {canCheckIn && <button type="button" onClick={() => { setMembersLoading(true); setMemberSearch(''); setMemberPage(1); setAddMemberOpen(true); }} disabled={!isOpen} className="attendance-primary-button inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50"><Plus size={16} />Add Member</button>}
              {canManageAttendance && isOpen && <button type="button" onClick={() => setCloseConfirm(true)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"><LockKeyhole size={15} />Close session</button>}
              </>
            }
          />

          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}

          <article className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <span className="attendance-primary-surface grid size-12 place-items-center rounded-xl"><UsersRound size={23} /></span>
            <div><p className="text-3xl font-bold text-gray-900">{recordsLoading ? '—' : detailCount}</p><p className="text-sm text-gray-500">Total Attendees</p></div>
            <span className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{isOpen ? 'Open' : 'Closed'}</span>
          </article>

          <section className="overflow-hidden rounded-[var(--radius,0.75rem)] border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-4">
              <label className="relative block">
                <Search aria-hidden="true" size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <span className="sr-only">Search attendees</span>
                <input value={recordQuery} onChange={(event) => { setRecordsLoading(true); setRecordPage(1); setRecordQuery(event.target.value); }} className="attendance-primary-focus min-h-11 w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-3 text-sm outline-none transition" placeholder="Search attendees..." />
              </label>
            </div>
            {recordsLoading ? <Skeleton label="Loading attendees…" /> : records.length === 0 ? <p className="py-12 text-center text-sm text-gray-500">{recordQuery ? 'No attendees match this search.' : 'No attendees have checked in yet.'}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead><tr className="border-b border-gray-100 text-xs font-semibold text-gray-500"><th className="px-5 py-3">Name</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Checked in</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>{records.map((record) => <tr key={record.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/70">
                    <td className="px-5 py-4 font-medium text-gray-800">{recordName(record)}</td>
                    <td className="px-5 py-4"><span className="attendance-primary-surface rounded-full px-2.5 py-1 text-xs font-semibold">{record.attendance_mode === 'online' ? 'Online' : 'In Person'}</span></td>
                    <td className="px-5 py-4 text-gray-600">{formatTime(record.checked_in_at)}</td>
                    <td className="px-4 py-4 text-right">{canCorrectRecords && <button type="button" onClick={() => setDeleteConfirmRecord(record)} aria-label={`Remove ${recordName(record)} from attendance`} className="rounded-md p-2 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button>}</td>
                  </tr>)}</tbody>
                </table>
              </div>
            )}
            {recordPagination?.last_page > 1 && <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm text-gray-600"><button type="button" disabled={recordPage <= 1} onClick={() => { setRecordsLoading(true); setRecordPage((page) => page - 1); }} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Previous</button><span>Page {recordPagination.current_page || recordPage} of {recordPagination.last_page}</span><button type="button" disabled={recordPage >= recordPagination.last_page} onClick={() => { setRecordsLoading(true); setRecordPage((page) => page + 1); }} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Next</button></div>}
          </section>
        </section>
      ) : (
        <>
          <PageHeader
            title="Attendance"
            description="Track and manage service attendance."
            icon={CalendarDays}
            eyebrow="Church operations"
            actions={activeTab === 'sessions' && (
              <div className="flex flex-wrap items-center gap-2">
                {currentUser.modules?.attendance_kiosk === true &&
                  <Link to="/admin/attendance/kiosk" className="inline-flex min-h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50">
                    Open Attendance Kiosk
                  </Link>}
                {canManageAttendance && <button type="button" onClick={() => setCreateOpen(true)} className="attendance-primary-button inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold shadow-sm"><Plus size={16} />New session</button>}
              </div>
            )}
          />

          <section aria-label="Attendance summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {summaryCards.map(({ label, value, detail }) => (
              <MetricCard key={label} label={label} value={value} detail={detail} />
            ))}
          </section>

          <nav aria-label="Attendance sections" className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2" role="tablist">
            {tabs.map(({ key, label, icon: Icon }) => <button key={key} type="button" role="tab" aria-selected={activeTab === key} onClick={() => setActiveTab(key)} className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition ${activeTab === key ? 'attendance-primary-surface' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'}`}><Icon size={15} />{label}</button>)}
          </nav>

          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}

          {activeTab === 'sessions' && (
            <section aria-label="Attendance sessions" className="space-y-3">
              <label className="relative block">
                <Search aria-hidden="true" size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <span className="sr-only">Search sessions</span>
                <input value={sessionQuery} onChange={(event) => { setSessionsLoading(true); setSessionPage(1); setSessionQuery(event.target.value); }} className="attendance-primary-focus min-h-11 w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-3 text-sm outline-none transition" placeholder="Search sessions..." />
              </label>
              {sessionsLoading ? <Skeleton /> : sessions.length === 0 ? <div className="rounded-xl border border-dashed border-gray-300 bg-white py-14 text-center"><CalendarDays className="mx-auto text-gray-300" size={28} /><p className="mt-3 text-sm font-medium text-gray-700">{sessionQuery ? 'No sessions match your search.' : 'No sessions yet'}</p><p className="mt-1 text-sm text-gray-500">Create a session to start recording attendance.</p></div> : (
                <div className="space-y-2">
                  {sessions.map((session) => <article key={session.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm transition hover:border-gray-300">
                    {canViewRecords ? (
                      <button type="button" onClick={() => viewSession(session)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className="attendance-primary-surface relative grid size-11 shrink-0 place-items-center rounded-xl"><CalendarDays size={19} /><span className="attendance-primary-button absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full"><span className="text-[9px]">•</span></span></span>
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-gray-900">{session.title || `Session ${session.id}`}</span><span className="mt-1 block text-xs text-gray-500">{formatSessionDate(session.started_at)}{session.venue ? ` · ${session.venue}` : ''}</span></span>
                      </button>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="attendance-primary-surface relative grid size-11 shrink-0 place-items-center rounded-xl"><CalendarDays size={19} /><span className="attendance-primary-button absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full"><span className="text-[9px]">•</span></span></span>
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-gray-900">{session.title || `Session ${session.id}`}</span><span className="mt-1 block text-xs text-gray-500">{formatSessionDate(session.started_at)}{session.venue ? ` · ${session.venue}` : ''}</span></span>
                      </div>
                    )}
                    <span className="min-w-16 text-center"><span className="block text-lg font-bold leading-none text-gray-900">{session.records_count || 0}</span><span className="mt-1 block text-[11px] text-gray-500">attendees</span></span>
                    {canViewRecords && <button type="button" onClick={() => viewSession(session)} aria-label={`View attendees for ${session.title || `session ${session.id}`}`} title="View attendees" className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-gray-200 px-2.5 text-sm text-gray-600 hover:bg-gray-50"><Eye size={16} /><span className="text-xs">{session.records_count || 0}</span></button>}
                    {canIssueQr && <button type="button" onClick={() => void handleOpenQr(session)} disabled={session.status !== 'open' || qrLoadingId === session.id} aria-label={`Show QR code for ${session.title || `session ${session.id}`}`} title="Show QR code" className="attendance-primary-button grid size-9 place-items-center rounded-md disabled:cursor-not-allowed disabled:opacity-40"><QrCode size={16} /></button>}
                    {canManageAttendance && <button type="button" onClick={() => setDeleteConfirmSession(session)} disabled={Number(session.records_count) > 0 || Boolean(session.recurring_schedule_id)} aria-label={`Delete empty session ${session.title || session.id}`} title={Number(session.records_count) > 0 ? 'Sessions with attendees cannot be deleted' : 'Delete session'} className="grid size-9 place-items-center rounded-md border border-red-100 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35"><Trash2 size={16} /></button>}
                  </article>)}
                </div>
              )}
              {sessionPagination?.last_page > 1 && <div className="flex items-center justify-between rounded-lg bg-white px-4 py-3 text-sm text-gray-600"><button type="button" disabled={sessionPage <= 1} onClick={() => { setSessionsLoading(true); setSessionPage((page) => page - 1); }} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Previous</button><span>Page {sessionPagination.current_page || sessionPage} of {sessionPagination.last_page}</span><button type="button" disabled={sessionPage >= sessionPagination.last_page} onClick={() => { setSessionsLoading(true); setSessionPage((page) => page + 1); }} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Next</button></div>}
            </section>
          )}

          {activeTab === 'recurring' && <RecurringAttendanceTab canManage={canManageAttendance} />}
        </>
      )}

      {createOpen && <Dialog title="New Session" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateSession} className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">Session Name
            <input value={newTitle} onChange={(event) => setNewTitle(event.target.value)} maxLength={150} required placeholder="e.g. Sunday Service" className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3 outline-none" />
          </label>
          <label className="block text-sm font-medium text-gray-700">Service Type
            <select value={newSessionType} onChange={(event) => setNewSessionType(event.target.value)} className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 outline-none">
              <option value="sunday_service">Sunday Service</option><option value="event">Event</option>
            </select>
          </label>
          {newSessionType === 'sunday_service' && <label className="block text-sm font-medium text-gray-700">Congregation
            <select value={newCongregation} onChange={(event) => setNewCongregation(event.target.value)} required className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 outline-none">
              <option value="">Choose congregation</option><option value="english">English</option><option value="tagalog">Tagalog</option>
            </select>
          </label>}
          {newSessionType === 'event' && <label className="block text-sm font-medium text-gray-700">Venue
            <input value={newVenue} onChange={(event) => setNewVenue(event.target.value)} maxLength={255} required placeholder="Enter event venue" className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3 outline-none" />
          </label>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700">Cancel</button>
            <button type="submit" disabled={mutating || !newTitle.trim() || (newSessionType === 'sunday_service' && !newCongregation) || (newSessionType === 'event' && !newVenue.trim())} className="attendance-primary-button inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50">{mutating && <LoaderCircle size={15} className="animate-spin" />}Create Session</button>
          </div>
        </form>
      </Dialog>}

      {classificationOpen && <Dialog title="Edit Session Details" onClose={() => setClassificationOpen(false)}>
        <form onSubmit={saveClassification} className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">Session Type
            <select value={classificationType} onChange={(event) => setClassificationType(event.target.value)} className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3">
              <option value="sunday_service">Sunday Service</option><option value="event">Event</option>
            </select>
          </label>
          {classificationType === 'sunday_service' && <label className="block text-sm font-medium text-gray-700">Congregation
            <select value={classificationCongregation} onChange={(event) => setClassificationCongregation(event.target.value)} required className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3">
              <option value="english">English</option><option value="tagalog">Tagalog</option>
            </select>
          </label>}
          {classificationType === 'event' && <label className="block text-sm font-medium text-gray-700">Venue
            <input value={classificationVenue} onChange={(event) => setClassificationVenue(event.target.value)} maxLength={255} required placeholder="Enter event venue" className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3 outline-none" />
          </label>}
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setClassificationOpen(false)} className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Cancel</button><button type="submit" disabled={mutating || (classificationType === detailSession?.session_type && (classificationType === 'event' ? classificationVenue.trim() === (detailSession?.venue || '') : classificationCongregation === detailSession?.congregation)) || (classificationType === 'event' && !classificationVenue.trim())} className="attendance-primary-button min-h-10 rounded-lg px-4 text-sm font-semibold disabled:opacity-50">Save</button></div>
        </form>
      </Dialog>}

      {addMemberOpen && <Dialog title="Add Member" onClose={() => setAddMemberOpen(false)}>
        <p className="mb-4 text-sm text-gray-500">Search an approved member to add to this session.</p>
        <label className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><span className="sr-only">Search members</span><input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} className="attendance-primary-focus min-h-10 w-full rounded-lg border border-gray-200 pl-9 pr-3 text-sm outline-none" placeholder="Search member name or email..." /></label>
        {membersLoading ? <Skeleton label="Loading members…" /> : filteredMembers.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No matching members found.</p> : <ul className="mt-3 max-h-[360px] divide-y divide-gray-100 overflow-y-auto">{filteredMembers.map((member) => {
          const checkedIn = checkedInIds.has(member.id);
          const eligible = Boolean(member.email_verified_at && member.profile?.id);
          return <li key={member.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-gray-800">{member.name}</p><p className="truncate text-xs text-gray-500">{member.email}</p>{!eligible && <p className="mt-1 text-xs text-amber-700">Not currently eligible for check-in</p>}</div>{checkedIn ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"><Check size={12} />Checked in</span> : <button type="button" onClick={() => void handleCheckIn(member)} disabled={mutating || !eligible || pendingCheckIns.has(member.id)} className="attendance-primary-button rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-45">{pendingCheckIns.has(member.id) ? 'Adding…' : 'Add'}</button>}</li>;
        })}</ul>}
        {memberPagination?.last_page > 1 && <div className="mt-3 flex items-center justify-between text-sm"><button type="button" disabled={memberPage <= 1} onClick={() => { setMembersLoading(true); setMemberPage((page) => page - 1); }} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Previous</button><span>Page {memberPagination.current_page || memberPage} of {memberPagination.last_page}</span><button type="button" disabled={memberPage >= memberPagination.last_page} onClick={() => { setMembersLoading(true); setMemberPage((page) => page + 1); }} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Next</button></div>}
      </Dialog>}

      {closeConfirm && <Dialog title="Close attendance session?" onClose={() => setCloseConfirm(false)}>
        <p className="text-sm text-gray-600">Closing this session will stop any further member and public check-ins.</p>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setCloseConfirm(false)} className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Cancel</button><button type="button" onClick={() => void handleCloseSession()} disabled={mutating} className="min-h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{mutating ? 'Closing…' : 'Close Session'}</button></div>
      </Dialog>}

      {deleteConfirmSession && <Dialog title="Delete empty session?" onClose={() => setDeleteConfirmSession(null)}>
        <p className="text-sm text-gray-600">“{deleteConfirmSession.title}” will be permanently removed. Sessions with attendance records cannot be deleted.</p>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setDeleteConfirmSession(null)} className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Cancel</button><button type="button" onClick={() => void handleDeleteSession()} disabled={mutating} className="min-h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50">Delete Session</button></div>
      </Dialog>}

      {deleteConfirmRecord && <Dialog title="Remove attendee?" onClose={() => setDeleteConfirmRecord(null)}>
        <p className="text-sm text-gray-600">Remove {recordName(deleteConfirmRecord)} from this session’s attendance records?</p>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setDeleteConfirmRecord(null)} className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Cancel</button><button type="button" onClick={() => void handleDeleteRecord()} disabled={mutating} className="min-h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50">Remove Attendee</button></div>
      </Dialog>}

      {qrModal && <AttendanceQrModal {...qrModal} onClose={() => setQrModal(null)} />}
    </PageShell>
  );
}
