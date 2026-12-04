import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarClock, Check, CircleAlert, Clock3, LogOut, ScanLine, Search, UserRound } from 'lucide-react';
import ChurchBrand from '../components/common/ChurchBrand';
import KioskCamera from '../components/attendance/KioskCamera';
import { getToken } from '../services/api';
import { kioskSession, openKioskSessions, recordKioskAttendance, resolveKioskQr, searchKioskMembers } from '../services/attendanceKioskApi';
import { kioskError } from '../services/kioskScanner';
import './AttendanceStudio.css';

const resultIcons = { success: Check, duplicate: CircleAlert, error: CircleAlert };

function SessionWorkflow({ session, sessionPanel, manualAllowed, onSession, onUnavailable }) {
  const [mode, setMode] = useState('scan');
  const [state, setState] = useState('ready');
  const [person, setPerson] = useState(null);
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState(null);
  const pending = useRef(null);
  const sessionId = session.id;

  const refreshSession = useCallback(async signal => {
    const response = await kioskSession(sessionId, signal);
    if (signal.aborted) return;
    if (response.session.status !== 'open') onUnavailable('This session is closed. Choose an open session.');
    else onSession(response.session);
  }, [onSession, onUnavailable, sessionId]);

  useEffect(() => {
    let controller;
    const refresh = () => {
      if (controller && !controller.signal.aborted) return;
      const request = new AbortController();
      controller = request;
      void refreshSession(request.signal).catch(error => {
        if (!request.signal.aborted && [403, 404].includes(error.status)) {
          onUnavailable('This session is no longer available.');
        }
      }).finally(() => { if (controller === request) controller = null; });
    };
    const interval = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refresh);
      controller?.abort();
      pending.current?.abort();
    };
  }, [onUnavailable, refreshSession]);

  const perform = useCallback(async (nextState, operation, onSuccess, recording = false) => {
    if (pending.current) return;
    const request = new AbortController();
    const token = getToken();
    pending.current = request;
    const current = () => !request.signal.aborted && getToken() === token;
    setState(nextState);
    try {
      const response = await operation(request.signal);
      if (current()) onSuccess(response);
    } catch (error) {
      if (!current()) return;
      const result = kioskError(error, recording);
      if (result.kind === 'closed' || error.status === 403) {
        onUnavailable(result.message);
      } else {
        setPerson(null);
        setNotice(result);
        setState('result');
      }
    } finally {
      if (pending.current === request) pending.current = null;
    }
  }, [onUnavailable]);

  const resolveCode = useCallback(payload => {
    if (payload.length !== 52 || !/^HCATT:v1:[A-Za-z0-9_-]{43}$/.test(payload)) {
      setNotice({ kind: 'error', message: 'This code is not a valid Digital Church ID.' });
      setState('result');
      return;
    }
    void perform('resolving', signal => resolveKioskQr(sessionId, payload, signal), response => {
      setPerson(response.data);
      setState('confirm');
    });
  }, [perform, sessionId]);

  function reset(nextMode = mode) {
    pending.current?.abort();
    pending.current = null;
    setState('ready');
    setPerson(null);
    setNotice(null);
    setMatches(null);
    setQuery('');
    setMode(nextMode);
  }

  function search(event) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setMatches(null);
    void perform('searching', signal => searchKioskMembers(sessionId, query.trim(), signal), response => {
      setMatches(response.data);
      setState('ready');
    });
  }

  function confirm() {
    if (!person || state !== 'confirm') return;
    const name = person.display_name ?? person.name;
    void perform('recording', async signal => {
      await recordKioskAttendance(sessionId, person, signal);
      await refreshSession(signal).catch(() => {});
    }, () => {
      setPerson(null);
      setNotice({ kind: 'success', message: 'Attendance recorded for ' + name + '.' });
      setState('result');
    }, true);
  }

  const busy = ['recording', 'resolving', 'searching'].includes(state);
  const manual = mode === 'manual' && manualAllowed;
  const name = person?.display_name ?? person?.name ?? '';
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
  const ResultIcon = notice && resultIcons[notice.kind];

  return <>
    <section className="studio-card studio-capture" aria-labelledby="studio-capture-title">
      <div className="studio-panel-heading">
        <h2 id="studio-capture-title">{manual ? 'Find an attendee' : 'Scan a Church ID'}</h2>
        <div className="studio-modes" role="group" aria-label="Attendance method">
          <button type="button" aria-pressed={!manual} className="studio-button" disabled={state === 'recording'} onClick={() => reset('scan')}>
            <ScanLine size={18} aria-hidden="true" /> QR
          </button>
          {manualAllowed && <button type="button" aria-pressed={manual} className="studio-button" disabled={state === 'recording'}
            onClick={() => reset('manual')}><Search size={18} aria-hidden="true" /> Manual</button>}
        </div>
      </div>
      {!manual && (state === 'scanning' ? <KioskCamera onCode={resolveCode} onStop={() => reset()} /> :
        <div className="studio-camera studio-camera-idle">
          <ScanLine size={38} aria-hidden="true" />
          {state === 'ready' ? <>
            <p>Hold a printed or digital Church ID inside the scan area.</p>
            <button type="button" className="studio-button studio-primary" onClick={() => setState('scanning')}>Start Camera</button>
          </> : <p>Camera paused for this check-in.</p>}
        </div>)}

      {manual && (state === 'ready' || state === 'searching') && <>
        <form onSubmit={search} className="studio-search">
          <label className="min-w-0 flex-1 font-semibold">Member name
            <span className="studio-search-input">
              <Search size={18} aria-hidden="true" />
              <input className="studio-input" value={query}
                onChange={event => { setMatches(null); setQuery(event.target.value); }}
                minLength={2} maxLength={80} required disabled={busy} aria-describedby="studio-search-help" />
            </span>
          </label>
          <button className="studio-button studio-primary" disabled={busy || query.trim().length < 2}>Search</button>
        </form>
        <p id="studio-search-help" className="studio-muted">Enter at least two characters. Up to ten matches are shown.</p>
        {state === 'searching' && <p role="status" className="studio-muted">Searching for eligible members...</p>}
        {matches?.length === 0 && <p role="status" className="studio-empty">No eligible members match. For a first-time visitor, follow your church's visitor process.</p>}
        {matches?.length > 0 && <ul className="studio-matches" aria-label="Matching members">
          {matches.map(member => <li key={member.id}>
            <button type="button" className="studio-button studio-match" onClick={() => {
              setPerson(member);
              setState('confirm');
            }}><UserRound size={18} aria-hidden="true" /><span>{member.name}</span><ArrowRight size={18} aria-hidden="true" /></button>
          </li>)}
        </ul>}
      </>}
      {manual && !['ready', 'searching'].includes(state) && <p className="studio-empty">Finish this check-in before searching again.</p>}
    </section>

    <aside className="studio-details" aria-label="Session and verification">
      {sessionPanel}
      <section className="studio-card studio-verification" aria-labelledby="studio-verification-title">
        <h2 id="studio-verification-title">Attendee verification</h2>
        {busy ? <div className="studio-feedback studio-pending" role={state === 'searching' ? undefined : 'status'}>
          <Clock3 size={24} aria-hidden="true" />
          <p>{{ recording: 'Recording attendance...', resolving: 'Verifying credential...', searching: 'Waiting for a member selection.' }[state]}</p>
        </div> : state === 'confirm' && person ? <div className="studio-reveal">
          <div className="studio-person">
            <div className="studio-avatar" aria-hidden="true">{initials || <UserRound size={24} />}</div>
            <div className="min-w-0">
              <h3>{name}</h3>
              {person.classification && <p className="studio-muted">{person.classification}</p>}
            </div>
          </div>
          {person.attendance_reference && <dl className="studio-reference">
            <dt>Attendance reference</dt><dd>{person.attendance_reference}</dd>
          </dl>}
          <p className="studio-presence">{person.confirmation_reference && <strong>Credential verified. </strong>}
            Verify the person is physically present before confirming attendance.</p>
          <div className="studio-confirm-actions">
            <button type="button" className="studio-button studio-primary" onClick={confirm}>Confirm Attendance</button>
            <button type="button" className="studio-button" onClick={() => reset()}>Cancel</button>
          </div>
        </div> : notice ? <div className="studio-reveal">
          <div className={'studio-feedback studio-' + notice.kind} role={notice.kind === 'error' ? 'alert' : 'status'}>
            {ResultIcon && <ResultIcon size={24} aria-hidden="true" />}
            <p>{notice.message}</p>
          </div>
          <button type="button" className="studio-button studio-primary studio-continue" onClick={() => reset()}>
            {notice.kind === 'success' ? 'Next Attendee' : 'Continue'}<ArrowRight size={18} aria-hidden="true" />
          </button>
        </div> : <div className="studio-feedback studio-pending">
          <UserRound size={24} aria-hidden="true" />
          <div><strong>Ready for next attendee</strong><p>{manual ? 'Search and select a member to verify their presence.' : 'Scan a Church ID to review the attendee before recording.'}</p></div>
        </div>}
      </section>
    </aside>
  </>;
}

export default function AttendanceKiosk() {
  const { currentUser, signOut } = useOutletContext();
  const [sessions, setSessions] = useState(null);
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const refreshList = () => setRevision(value => value + 1);

  useEffect(() => {
    const request = new AbortController();
    openKioskSessions(request.signal).then(items => {
      if (!request.signal.aborted) setSessions(items);
    }).catch(() => {
      if (!request.signal.aborted) {
        setSessions([]);
        setError('Open sessions could not be loaded. Refresh to try again.');
      }
    });
    return () => request.abort();
  }, [revision]);

  const onUnavailable = useCallback(message => {
    setSession(null);
    setError(message);
    setRevision(value => value + 1);
  }, []);

  const sessionPanel = <section className="studio-card studio-session" aria-labelledby="studio-session-title">
    <div className="studio-panel-heading"><h2 id="studio-session-title">Attendance session</h2><CalendarClock size={20} aria-hidden="true" /></div>
    {error && <div role="alert" className="studio-feedback studio-pending"><CircleAlert size={20} aria-hidden="true" /><p>{error}</p></div>}
    {sessions === null && <p role="status" className="studio-muted">Loading open sessions...</p>}
    {sessions?.length === 0 && !error && <p className="studio-empty">No open attendance sessions are available.</p>}
    {!!sessions?.length && <label className="block font-semibold">
      <span className="sr-only">Choose an open attendance session</span>
      <select className="studio-input" value={session?.id ?? ''} onChange={event => {
        setError('');
        setSession(sessions.find(item => String(item.id) === event.target.value) ?? null);
      }}>
        <option value="">Choose an open session</option>
        {sessions.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
    </label>}
    <div className="studio-session-footer">
      {session && <dl><dt className="studio-muted">Total attendance</dt><dd className="studio-total">{session.records_count ?? 'Unavailable'}</dd></dl>}
      <button type="button" className="studio-button" onClick={() => { setError(''); refreshList(); }}>Refresh sessions</button>
    </div>
  </section>;

  return <div className="attendance-studio">
    <header className="studio-header">
      <div className="studio-header-inner">
        <ChurchBrand className="studio-brand" />
        <div className="studio-heading">
          <h1>Attendance Studio</h1>
          <span className="studio-session-status" data-open={Boolean(session)} role="status">
            <span aria-hidden="true" />{session ? 'Session open' : 'No session selected'}
          </span>
        </div>
        <nav className="studio-header-actions" aria-label="Kiosk navigation">
          <Link to="/admin/attendance" className="studio-button"><ArrowLeft size={18} aria-hidden="true" /> Exit Kiosk</Link>
          <button type="button" onClick={signOut} className="studio-button"><LogOut size={18} aria-hidden="true" /> Sign out</button>
        </nav>
      </div>
    </header>
    <main className="studio-workspace">
      {session ? <SessionWorkflow key={session.id + ':' + currentUser.modules.attendance_kiosk_manual}
        session={session} sessionPanel={sessionPanel} manualAllowed={currentUser.modules.attendance_kiosk_manual === true}
        onSession={setSession} onUnavailable={onUnavailable} /> : <>
        <section className="studio-card studio-capture" aria-label="Scanner workspace">
          <h2>Scan a Church ID</h2>
          <div className="studio-camera studio-camera-idle">
            <ScanLine size={38} aria-hidden="true" />
            <p>Choose an open attendance session to begin.</p>
          </div>
        </section>
        <aside className="studio-details" aria-label="Session and verification">
          {sessionPanel}
          <section className="studio-card studio-verification">
            <h2>Attendee verification</h2>
            <p className="studio-muted">Attendee details will appear after you scan an ID or select a member.</p>
          </section>
        </aside>
      </>}
    </main>
  </div>;
}
