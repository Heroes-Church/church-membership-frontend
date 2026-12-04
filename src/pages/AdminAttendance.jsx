import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  CalendarCheck,
  Check,
  CircleAlert,
  Clock3,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  Search,
  UsersRound,
  X,
} from 'lucide-react';
import { ApiError } from '../services/api';
import {
  checkInMember,
  closeAttendanceSession,
  createAttendanceSession,
  listAttendanceRecords,
  listAttendanceSessions,
  listEligibleMembers,
} from '../services/attendanceApi';

const paginatorItems = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response)) return response;
  return [];
};

const errorMessageFor = (error, fallback) => {
  if (error instanceof ApiError && error.status === 401) {
    return 'Your sign-in has expired. Please sign in again.';
  }
  if (error instanceof ApiError && error.status === 403) {
    return 'Your account does not have permission for this attendance operation.';
  }
  if (error instanceof TypeError) {
    return 'Could not connect to the server. Check that the backend is running.';
  }
  return error instanceof Error ? error.message : fallback;
};

const formatDate = (value) => {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

const recordName = (record) =>
  record?.user?.name || record?.member_name || record?.member?.user?.name || 'Unnamed member';

const recordUserId = (record) => record?.user_id ?? record?.user?.id ?? record?.member?.user_id;

function AttendanceSkeleton() {
  return <p className="py-12 text-center text-sm text-gray-500" role="status">Loading attendance data…</p>;
}

export default function AdminAttendance() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const permissions = currentUser?.effectivePermissions ?? [];
  const canView = permissions.includes('attendance.sessions.view');
  const canManage = permissions.includes('attendance.sessions.manage');
  const canReport = permissions.includes('attendance.reports.view');
  const canCheckIn = currentUser?.modules.attendance_member_picker === true;
  const [sessions, setSessions] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [recordPagination, setRecordPagination] = useState(null);
  const [recordPage, setRecordPage] = useState(1);
  const [members, setMembers] = useState([]);
  const [memberPagination, setMemberPagination] = useState(null);
  const [memberPage, setMemberPage] = useState(1);
  const [memberSearch, setMemberSearch] = useState('');
  const [recordSearch, setRecordSearch] = useState('');
  const [sessionPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [attempt] = useState(0);
  const [newTitle, setNewTitle] = useState('Sunday Worship');
  const [closeConfirm, setCloseConfirm] = useState(false);
  const [pendingCheckIns, setPendingCheckIns] = useState(() => new Set());
  const checkInLocks = useRef(new Set());

  useEffect(() => {
    if (!canView) return;
    let active = true;

    async function loadSessions() {
      setLoading(true);
      setError('');
      try {
        const response = await listAttendanceSessions(sessionPage);
        if (!active) return;
        const items = paginatorItems(response);
        setSessions(items);
        setSelectedId((current) => {
          if (current && items.some((item) => item.id === current)) return current;
          return items[0]?.id ?? null;
        });
      } catch (loadError) {
        if (active) setError(errorMessageFor(loadError, 'Unable to load attendance sessions.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSessions();
    return () => { active = false; };
  }, [attempt, canView, sessionPage]);

  useEffect(() => {
    if (!canReport || !selectedId) return;

    let active = true;
    async function loadSessionData() {
      setRecordsLoading(true);
      setError('');
      try {
        const recordsData = await listAttendanceRecords(selectedId, recordPage);
        if (!active) return;

        setSelectedSession((current) => ({
          ...(current?.id === selectedId ? current : { id: selectedId }),
          status: recordsData.status,
          id: recordsData.session_id ?? selectedId,
          records_count: recordsData.total_checked_in,
        }));
        setRecords(paginatorItems(recordsData.records));
        setRecordPagination(recordsData.records?.meta || null);
      } catch (loadError) {
        if (active) setError(errorMessageFor(loadError, 'Unable to load attendance records.'));
      } finally {
        if (active) setRecordsLoading(false);
      }
    }

    void loadSessionData();
    return () => { active = false; };
  }, [canReport, selectedId, recordPage]);

  useEffect(() => {
    if (!canCheckIn) return;
    let active = true;
    async function loadMembers() {
      setMembersLoading(true);
      try {
        const response = await listEligibleMembers(memberPage);
        if (!active) return;
        setMembers(paginatorItems(response));
        setMemberPagination(response?.meta || null);
      } catch (loadError) {
        if (active) setError(errorMessageFor(loadError, 'Unable to load eligible members.'));
      } finally {
        if (active) setMembersLoading(false);
      }
    }
    void loadMembers();
    return () => { active = false; };
  }, [attempt, canCheckIn, memberPage]);

  const checkedInIds = useMemo(() => new Set(records.map(recordUserId).filter((id) => id != null)), [records]);
  const filteredMembers = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();
    if (!query) return members;
    return members.filter((member) =>
      `${member.name || ''} ${member.email || ''}`.toLowerCase().includes(query)
    );
  }, [members, memberSearch]);

  const filteredRecords = useMemo(() => {
    const query = recordSearch.trim().toLowerCase();
    if (!query) return records;
    return records.filter((record) =>
      `${recordName(record)} ${record.check_in_method || ''} ${record.checked_in_at || ''}`
        .toLowerCase()
        .includes(query)
    );
  }, [records, recordSearch]);

  function selectSession(session) {
    setSelectedId(session.id);
    setSelectedSession(session);
    setRecords([]);
    setRecordPage(1);
  }

  async function refreshSelectedSession() {
    if (!canReport || !selectedId) return;
    setRecordsLoading(true);
    try {
      const response = await listAttendanceRecords(selectedId, recordPage);
      setSelectedSession((current) => ({
        ...(current || {}),
        status: response.status,
        id: response.session_id ?? selectedId,
        records_count: response.total_checked_in,
      }));
      setRecords(paginatorItems(response.records));
      setRecordPagination(response.records?.meta || null);
      setNotice({ success: true, message: 'Attendance data refreshed.' });
    } catch (refreshError) {
      setNotice({ success: false, message: errorMessageFor(refreshError, 'Unable to refresh attendance data.') });
    } finally {
      setRecordsLoading(false);
    }
  }

  async function handleCreateSession(event) {
    event.preventDefault();
    if (mutating || !newTitle.trim()) return;
    setMutating(true);
    setNotice(null);
    setError('');
    try {
      const response = await createAttendanceSession({ title: newTitle.trim() });
      const session = response.session;
      setSessions((current) => [session, ...current]);
      selectSession(session);
      setNotice({ success: true, message: 'Attendance session created and opened.' });
    } catch (mutationError) {
      setNotice({ success: false, message: errorMessageFor(mutationError, 'Unable to create the attendance session.') });
    } finally {
      setMutating(false);
    }
  }

  async function handleCloseSession() {
    if (!selectedId || mutating) return;
    setMutating(true);
    setNotice(null);
    try {
      const response = await closeAttendanceSession(selectedId);
      const closed = response.session;
      setSelectedSession((current) => ({ ...current, ...closed }));
      setSessions((current) => current.map((session) => session.id === selectedId ? { ...session, ...closed } : session));
      setCloseConfirm(false);
      setNotice({ success: true, message: 'Attendance session closed.' });
    } catch (mutationError) {
      setCloseConfirm(false);
      setNotice({ success: false, message: errorMessageFor(mutationError, 'Unable to close the attendance session.') });
    } finally {
      setMutating(false);
    }
  }

  async function handleCheckIn(member) {
    if (!selectedId || selectedSession?.status !== 'open') return;
    if (checkedInIds.has(member.id) || checkInLocks.current.has(member.id)) return;

    checkInLocks.current.add(member.id);
    setPendingCheckIns((current) => new Set(current).add(member.id));
    setMutating(true);
    setNotice(null);
    try {
      await checkInMember(selectedId, member.id);
      await refreshSelectedSession();
      setNotice({ success: true, message: `${member.name} was checked in successfully.` });
    } catch (mutationError) {
      setNotice({ success: false, message: errorMessageFor(mutationError, 'Unable to check in this member.') });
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

  if (isLoadingCurrentUser) return <AttendanceSkeleton />;
  if (!currentUser) {
    return <p className="text-sm text-red-700" role="alert"><Link className="font-semibold underline" to="/">Sign in</Link> to view attendance.</p>;
  }

  const isOpen = selectedSession?.status === 'open';
  const totalCheckedIn = selectedSession?.records_count ?? recordPagination?.total ?? records.length;

  return (
    <div className="space-y-5">
      {currentUser.modules.attendance_kiosk === true &&
        <Link to="/admin/attendance/kiosk" className="inline-block rounded-lg bg-[#007F73] px-4 py-3 font-semibold text-white">Open Attendance Kiosk</Link>}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          {error.toLowerCase().includes('sign in') && <Link to="/" className="ml-auto font-semibold underline">Sign in</Link>}
        </div>
      )}

      {notice && (
        <div className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${notice.success ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`} role={notice.success ? 'status' : 'alert'}>
          {notice.success ? <Check aria-hidden="true" size={18} /> : <CircleAlert aria-hidden="true" size={18} />}
          <span>{notice.message}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message" className="ml-auto"><X size={16} /></button>
        </div>
      )}

      <section aria-labelledby="attendance-overview-title">
        <h2 id="attendance-overview-title" className="sr-only">Attendance overview</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><CalendarCheck size={18} /></div><p className="text-xs font-medium text-gray-500">Selected session</p><p className="mt-1 text-sm font-semibold text-gray-800">{selectedSession?.title || 'No session selected'}</p><p className="mt-1 text-xs text-gray-500">{formatDate(selectedSession?.started_at)}</p></article>
          <article className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><UsersRound size={18} /></div><p className="text-xs font-medium text-gray-500">Checked-in attendees</p><p className="mt-1 text-2xl font-bold text-gray-800">{recordsLoading ? '—' : totalCheckedIn}</p></article>
          <article className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Clock3 size={18} /></div><p className="text-xs font-medium text-gray-500">Session status</p><p className="mt-1 text-sm font-semibold text-gray-800">{selectedSession?.status ? (isOpen ? 'Open' : 'Closed') : 'Unavailable'}</p></article>
          <article className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><UsersRound size={18} /></div><p className="text-xs font-medium text-gray-500">Attendance records</p><p className="mt-1 text-2xl font-bold text-gray-800">{recordsLoading ? '—' : records.length}</p></article>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]" aria-label="Attendance management">
        <div className="space-y-5">
          <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm" aria-labelledby="sessions-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 id="sessions-title" className="text-base font-semibold text-gray-800">Attendance Sessions</h2><p className="mt-1 text-xs text-gray-500">View, create, and close attendance sessions.</p></div>
              {canManage && isOpen && <button type="button" disabled={mutating} onClick={() => setCloseConfirm(true)} className="inline-flex items-center gap-2 rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"><LockKeyhole size={16} />Close session</button>}
            </div>

            {canManage && <form onSubmit={handleCreateSession} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="session-title">New session title</label>
              <input id="session-title" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} maxLength={150} required className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700" placeholder="e.g. Sunday Worship" />
              <button type="submit" disabled={mutating || !newTitle.trim()} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">Create open session</button>
            </form>}

            {canView && loading ? <AttendanceSkeleton /> : sessions.length === 0 ? <p className="py-6 text-center text-sm text-gray-500">No attendance sessions have been created.</p> : (
              <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
                {sessions.map((session) => (
                  <button key={session.id} type="button" onClick={() => selectSession(session)} aria-pressed={selectedId === session.id} className={`w-full rounded-md border p-3 text-left ${selectedId === session.id ? 'border-emerald-700 bg-emerald-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <span className="flex items-start justify-between gap-3"><span><span className="block text-sm font-semibold text-gray-800">{session.title || `Session ${session.id}`}</span><span className="mt-1 block text-xs text-gray-500">{formatDate(session.started_at)}</span></span><span className={`rounded-full px-2 py-1 text-xs font-semibold ${session.status === 'open' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>{session.status === 'open' ? 'Open' : 'Closed'}</span></span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {canReport && <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm" aria-labelledby="records-title">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="records-title" className="text-base font-semibold text-gray-800">Attendance Records</h2><p className="mt-1 text-xs text-gray-500">Records for the selected session.</p></div><button type="button" onClick={() => void refreshSelectedSession()} disabled={!selectedId || recordsLoading} className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"><RefreshCw size={15} />Refresh</button></div>
            <label className="relative mt-4 block"><Search aria-hidden="true" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><span className="sr-only">Search attendance records</span><input value={recordSearch} onChange={(event) => setRecordSearch(event.target.value)} className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700" placeholder="Search member or check-in method" /></label>

            {recordsLoading ? <AttendanceSkeleton /> : !selectedId ? <p className="py-8 text-center text-sm text-gray-500">Select a session to review attendance records.</p> : filteredRecords.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">{recordSearch ? 'No records match your search.' : 'No attendance records for this session.'}</p> : (
              <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500"><th className="px-3 py-2">Member</th><th className="px-3 py-2">Session / date</th><th className="px-3 py-2">Check-in time</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{filteredRecords.map((record) => <tr key={record.id} className="border-b border-gray-100"><td className="px-3 py-3 font-medium text-gray-800">{recordName(record)}</td><td className="px-3 py-3"><span className="block">{selectedSession?.title || `Session ${selectedId}`}</span><span className="text-xs text-gray-500">{formatDate(selectedSession?.started_at)}</span></td><td className="px-3 py-3">{record.checked_in_at ? formatDate(record.checked_in_at) : 'Not provided'}</td><td className="px-3 py-3"><span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">Checked in</span></td></tr>)}</tbody></table></div>
            )}

            {recordPagination && (recordPagination.last_page > 1) && <div className="mt-4 flex items-center justify-between text-sm"><button type="button" disabled={recordPage <= 1} onClick={() => setRecordPage((page) => page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span>Page {recordPagination.current_page || recordPage} of {recordPagination.last_page}</span><button type="button" disabled={recordPage >= recordPagination.last_page} onClick={() => setRecordPage((page) => page + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div>}
          </section>}
        </div>

        <aside className="space-y-5">
          {canCheckIn && <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm" aria-labelledby="checkin-title">
            <h2 id="checkin-title" className="text-base font-semibold text-gray-800">Staff-Assisted Member Check-In</h2>
            <p className="mt-1 text-xs text-gray-500">Search an approved member and record attendance.</p>
            {!isOpen ? <div className="mt-4 flex items-center gap-2 rounded-md bg-gray-100 p-3 text-sm text-gray-600"><LockKeyhole size={16} />{selectedId ? 'This session is closed. Check-in is unavailable.' : 'Select an open session first.'}</div> : null}

            <label className="relative mt-4 block"><Search aria-hidden="true" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><span className="sr-only">Search members</span><input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700" placeholder="Search member name or email" /></label>

            {membersLoading ? <AttendanceSkeleton /> : filteredMembers.length === 0 ? <p className="py-6 text-center text-sm text-gray-500">{memberSearch ? 'No matching members found.' : 'No eligible members are listed.'}</p> : <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">{filteredMembers.map((member) => {
              const alreadyCheckedIn = checkedInIds.has(member.id);
              const eligible = Boolean(member.email_verified_at && member.profile?.id);
              return <li key={member.id} className="flex items-center gap-3 rounded-md border border-gray-200 p-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-gray-800">{member.name}</p><p className="truncate text-xs text-gray-500">{member.email}</p>{!eligible && <p className="mt-1 text-xs text-amber-700">Not currently eligible for check-in</p>}</div>{alreadyCheckedIn ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800"><Check size={12} />Checked in</span> : <button type="button" onClick={() => void handleCheckIn(member)} disabled={!isOpen || mutating || !eligible || pendingCheckIns.has(member.id)} className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">Check in</button>}</li>;
            })}</ul>}

            {memberPagination && memberPagination.last_page > 1 && <div className="mt-4 flex items-center justify-between text-sm"><button type="button" disabled={memberPage <= 1} onClick={() => setMemberPage((page) => page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span>Page {memberPagination.current_page || memberPage} of {memberPagination.last_page}</span><button type="button" disabled={memberPage >= memberPagination.last_page} onClick={() => setMemberPage((page) => page + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div>}
          </section>}

          <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm" aria-labelledby="history-title"><h2 id="history-title" className="text-base font-semibold text-gray-800">Attendance History</h2><p className="mt-1 text-xs text-gray-500">Review previous sessions and their record counts.</p>{loading ? <AttendanceSkeleton /> : <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">{sessions.filter((session) => session.status === 'closed').map((session) => <li key={session.id}><button type="button" onClick={() => selectSession(session)} className="w-full rounded-md border border-gray-200 p-3 text-left hover:bg-gray-50"><span className="block text-sm font-semibold text-gray-800">{session.title || `Session ${session.id}`}</span><span className="mt-1 block text-xs text-gray-500">{formatDate(session.started_at)} · Closed</span></button></li>)}{sessions.every((session) => session.status !== 'closed') && <li className="py-5 text-center text-sm text-gray-500">No closed sessions yet.</li>}</ul>}</section>
        </aside>
      </section>

      {canManage && closeConfirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="close-session-title"><div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl"><h2 id="close-session-title" className="text-lg font-semibold text-gray-800">Close attendance session?</h2><p className="mt-2 text-sm text-gray-600">This will stop further staff-assisted check-ins for “{selectedSession?.title || `Session ${selectedId}`}”.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={mutating} onClick={() => setCloseConfirm(false)} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Cancel</button><button type="button" disabled={mutating} onClick={() => void handleCloseSession()} className="inline-flex items-center gap-2 rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{mutating && <LoaderCircle size={16} className="animate-spin" />}Close session</button></div></div></div>}
    </div>
  );
}
