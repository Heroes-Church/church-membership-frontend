import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarCheck, Check, CircleAlert, LoaderCircle, UserRound } from 'lucide-react';
import { ApiError, apiRequest, getToken } from '../services/api';
import ChurchBrand from '../components/common/ChurchBrand';
import Skeleton from '../components/common/Skeleton';
import { applyChurchTheme } from '../utils/churchTheme';
import {
  getPublicAttendanceInfo,
  submitPublicAttendanceCheckIn,
  submitSelfAttendanceCheckIn,
} from '../services/attendanceApi';

const serviceLabel = (session) => {
  if (session?.session_type === 'event') return 'Event';
  if (session?.congregation === 'tagalog') return 'Tagalog Congregation';
  if (session?.congregation === 'english') return 'English Congregation';
  return 'Sunday Service';
};

const formatServiceTime = (value) => {
  if (!value) return '';
  const [hours, minutes] = String(value).slice(0, 5).split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return '';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const messageFor = (error) => {
  if (error instanceof ApiError && error.status === 404) return 'This check-in link is invalid or no longer available.';
  if (error instanceof ApiError && error.status === 409) return error.message;
  if (error instanceof TypeError) return 'Unable to connect right now. Please try again.';
  return error instanceof Error ? error.message : 'Unable to complete check-in.';
};

function createRequestKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const values = new Uint8Array(16);
  crypto.getRandomValues(values);
  values[6] = (values[6] & 0x0f) | 0x40;
  values[8] = (values[8] & 0x3f) | 0x80;
  const hex = [...values].map((value) => value.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function PublicAttendanceCheckInForm({ token }) {
  const [lookup, setLookup] = useState(null);
  const [signedInUser, setSignedInUser] = useState(null);
  const [selfMode, setSelfMode] = useState('in_person');
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [form, setForm] = useState({ first_name: '', last_name: '', attendance_mode: 'in_person' });
  const requestKey = useRef(null);

  useEffect(() => {
    let active = true;
    const authToken = getToken();
    if (authToken) {
      apiRequest('/api/v1/auth/me', { token: authToken })
        .then((res) => { if (active && res?.user?.name) setSignedInUser(res.user); })
        .catch(() => {});
    }
    getPublicAttendanceInfo(token)
      .then((response) => {
        if (active) {
          applyChurchTheme(response.session?.primary_color);
          setLookup({ token, session: response.session, error: '' });
        }
      })
      .catch((loadError) => {
        if (active) setLookup({ token, session: null, error: messageFor(loadError) });
      });
    return () => { active = false; };
  }, [token]);
  const loading = lookup?.token !== token;
  const session = loading ? null : lookup.session;
  const error = loading ? '' : (submissionError?.token === token ? submissionError.message : lookup.error);

  function changeField(event) {
    const { name, value } = event.target;
    requestKey.current = null;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting || !session?.is_open) return;
    setSubmitting(true);
    requestKey.current ||= createRequestKey();
    try {
      const response = await submitPublicAttendanceCheckIn(token, {
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
      }, requestKey.current);
      setSubmissionError(null);
      setSuccess(response.record);
    } catch (submitError) {
      setSubmissionError({ token, message: messageFor(submitError) });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitSelfCheckIn() {
    if (submitting || !session?.is_open || !signedInUser) return;
    setSubmitting(true);
    try {
      const response = await submitSelfAttendanceCheckIn(token, selfMode);
      setSubmissionError(null);
      setSuccess(response.record);
    } catch (submitError) {
      setSubmissionError({ token, message: messageFor(submitError) });
    } finally {
      setSubmitting(false);
    }
  }

  function checkInAnother() {
    requestKey.current = null;
    setSuccess(null);
    setForm({ first_name: '', last_name: '', attendance_mode: 'in_person' });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 sm:py-16">
      <section className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <header className="px-6 pb-2 pt-8 text-center">
          <div className="attendance-primary-surface mx-auto mb-4 grid size-12 place-items-center rounded-xl"><CalendarCheck size={23} /></div>
          <ChurchBrand inline className="justify-center text-sm font-medium text-gray-700" />
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">Attendance Check-In</h1>
          <p className="mt-2 text-sm text-gray-500">Enter your details below to check in.</p>
        </header>

        <div className="space-y-5 px-6 pb-7 pt-5 sm:px-7">
          {loading && <div className="space-y-4 py-4" role="status" aria-busy="true">
            <span className="sr-only">Loading check-in details</span>
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>}
          {!loading && session && <div className="attendance-primary-surface rounded-lg p-3.5">
            <p className="font-semibold text-gray-900">{session.title}</p>
            <p className="mt-1 text-sm text-gray-700">{serviceLabel(session)} <span className="mx-1 text-gray-400">•</span> {session.service_date || 'Today'}{formatServiceTime(session.service_time) && <> <span className="mx-1 text-gray-400">•</span> {formatServiceTime(session.service_time)}</>}</p>
            {session.venue && <p className="mt-1 text-sm text-gray-600">Venue: {session.venue}</p>}
          </div>}
          {error && <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert"><CircleAlert className="mt-0.5 shrink-0" size={17} />{error}</p>}

          {!loading && session?.is_open && success && <div className="py-3 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check size={30} /></span>
            <h2 className="mt-4 text-2xl font-bold text-gray-900">You’re checked in!</h2>
            <p className="mt-2 text-sm text-gray-600">Thank you, {success.display_name || success.guest_first_name}. Your attendance has been recorded.</p>
            <p className="mt-1 text-sm text-gray-500">Check-in type: {success.attendance_mode === 'online' ? 'Online' : 'In Person'}</p>
            <button type="button" onClick={checkInAnother} className="attendance-primary-button mt-6 min-h-11 w-full rounded-lg px-4 font-semibold">Check in another person</button>
          </div>}

          {!loading && session?.is_open && !success && signedInUser && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Signed-in account</p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900">{signedInUser.name}</p>
                <p className="text-xs text-gray-600">Checking in links this visit directly to your church profile.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[['in_person', 'In Person'], ['online', 'Online']].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSelfMode(value)}
                    className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition ${
                      selfMode === value ? 'attendance-primary-selected' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={submitSelfCheckIn}
                className="attendance-primary-button inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? <><LoaderCircle size={16} className="animate-spin" />Checking in…</> : <><UserRound size={16} />Check in as {signedInUser.name}</>}
              </button>
              <p className="pt-1 text-center text-xs text-gray-500">Or check in someone else below</p>
            </div>
          )}

          {!loading && session?.is_open && !success && <form onSubmit={submit} className="space-y-4">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-gray-800">How are you attending?</legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['in_person', 'In Person'],
                  ['online', 'Online'],
                ].map(([value, label]) => <label key={value} className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition ${form.attendance_mode === value ? 'attendance-primary-selected' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
                  <input type="radio" name="attendance_mode" value={value} checked={form.attendance_mode === value} onChange={changeField} className="sr-only" />
                  {label}
                </label>)}
              </div>
            </fieldset>
            <label className="block text-sm font-semibold text-gray-800">First name
              <input name="first_name" value={form.first_name} onChange={changeField} autoComplete="given-name" maxLength={80} required className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3 font-normal outline-none" />
            </label>
            <label className="block text-sm font-semibold text-gray-800">Last name
              <input name="last_name" value={form.last_name} onChange={changeField} autoComplete="family-name" maxLength={80} required className="attendance-primary-focus mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3 font-normal outline-none" />
            </label>
            <button type="submit" disabled={submitting || !form.first_name.trim() || !form.last_name.trim()} className="attendance-primary-button inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-50">
              {submitting ? <><LoaderCircle size={17} className="animate-spin" />Checking in…</> : <><UserRound size={17} />Check In</>}
            </button>
          </form>}

          {!loading && session && !session.is_open && <p className="rounded-lg bg-gray-100 p-4 text-center text-sm text-gray-700">This attendance session is closed. Please ask the attendance team for help.</p>}
          <footer className="border-t border-gray-100 pt-4 text-center text-xs text-gray-500">Your name is used only to record attendance for this service.</footer>
        </div>
      </section>
    </main>
  );
}

export default function PublicAttendanceCheckIn() {
  const { token } = useParams();
  return <PublicAttendanceCheckInForm key={token} token={token} />;
}
