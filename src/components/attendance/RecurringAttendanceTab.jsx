import { useEffect, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, LoaderCircle, Pause, Play, Plus, QrCode, X } from 'lucide-react';
import {
  createRecurringAttendanceSchedule,
  listRecurringAttendanceSchedules,
  updateRecurringAttendanceSchedule,
} from '../../services/attendanceApi.js';
import AttendanceQrModal from './AttendanceQrModal.jsx';
import Skeleton from '../common/Skeleton.jsx';

const initialForm = { title: 'Sunday Service', congregation: 'english', service_time: '' };

function congregationLabel(congregation) {
  if (congregation === 'tagalog') return 'Tagalog Congregation';
  if (congregation === 'english') return 'English Congregation';
  return 'Congregation not set';
}

function formatServiceTime(value) {
  if (!value) return 'Time not set';
  const [hours, minutes] = String(value).slice(0, 5).split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return 'Time not set';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
}

export default function RecurringAttendanceTab({ canManage = true }) {
  const [schedules, setSchedules] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [qrSchedule, setQrSchedule] = useState(null);

  useEffect(() => {
    let active = true;
    listRecurringAttendanceSchedules(page)
      .then((response) => {
        if (!active) return;
        const payload = response?.data ?? response;
        setSchedules(Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []);
        setLastPage(Number(response?.meta?.last_page ?? response?.last_page ?? 1));
        setLoadError('');
      })
      .catch((error) => {
        if (active) setLoadError(error?.message || 'Could not load recurring schedules.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page]);

  function openCreateForm() {
    setEditingSchedule(null);
    setForm(initialForm);
    setFormOpen(true);
  }

  function openTimeEditor(schedule) {
    setEditingSchedule(schedule);
    setForm({ ...initialForm, service_time: schedule.service_time?.slice(0, 5) || '' });
    setFormOpen(true);
  }

  async function saveSchedule(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setNotice('');
    try {
      if (editingSchedule) {
        const response = await updateRecurringAttendanceSchedule(editingSchedule.id, {
          service_time: form.service_time,
        });
        setSchedules((current) => current.map((item) => item.id === editingSchedule.id ? response.schedule : item));
        setNotice('Service time updated.');
      } else {
        const response = await createRecurringAttendanceSchedule({
          title: form.title.trim(),
          congregation: form.congregation,
          serviceTime: form.service_time,
        });
        if (page === 1) {
          setSchedules((current) => [response.schedule, ...current].slice(0, 20));
        } else {
          setPage(1);
          setLoading(true);
        }
        setNotice('Recurring schedule created.');
      }
      setFormOpen(false);
      setEditingSchedule(null);
      setForm(initialForm);
    } catch (error) {
      setNotice(error?.message || 'Could not save the recurring schedule.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleSchedule(schedule) {
    setNotice('');
    try {
      const response = await updateRecurringAttendanceSchedule(schedule.id, {
        is_active: !schedule.is_active,
      });
      setSchedules((current) => current.map((item) => item.id === schedule.id ? response.schedule : item));
    } catch (error) {
      setNotice(error?.message || 'Could not update the recurring schedule.');
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Recurring Schedules</h2>
          <p className="mt-1 text-sm text-gray-500">Reusable check-in links for regular church services.</p>
        </div>
        {canManage && <button type="button" onClick={openCreateForm} className="attendance-primary-button inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold"><Plus size={17} />Create recurring QR</button>}
      </header>

      {notice && <p role="status" className="attendance-primary-surface rounded-lg px-4 py-3 text-sm">{notice}</p>}
      {loadError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="space-y-4 p-5" role="status" aria-busy="true">
            <span className="sr-only">Loading recurring schedules</span>
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex items-center gap-3 border-b border-gray-100 pb-4 last:border-0">
                <Skeleton className="size-11 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2"><Skeleton className="h-4 w-48 max-w-full" /><Skeleton className="h-3 w-64 max-w-full" /></div>
                <Skeleton className="h-9 w-20" />
              </div>
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center px-6 text-center">
            <span className="attendance-primary-surface mb-3 grid size-12 place-items-center rounded-full"><CalendarDays size={21} /></span>
            <h3 className="font-semibold text-gray-900">No recurring schedules yet</h3>
            <p className="mt-1 max-w-sm text-sm text-gray-500">Create a reusable Sunday service QR code to make weekly check-in simple.</p>
            {canManage && <button type="button" onClick={openCreateForm} className="attendance-primary-text mt-4 inline-flex items-center gap-2 text-sm font-semibold"><Plus size={16} />Create first schedule</button>}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {schedules.map((schedule) => (
              <article key={schedule.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="attendance-primary-surface grid size-11 shrink-0 place-items-center rounded-lg"><CalendarDays size={20} /></span>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-gray-900">{schedule.title}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-gray-500">
                      <span>Every Sunday</span><span className="text-gray-300">•</span>
                      <span>{formatServiceTime(schedule.service_time)}</span><span className="text-gray-300">•</span>
                      <span>{congregationLabel(schedule.congregation)}</span>
                    </p>
                  </div>
                  <span className={`ml-1 shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${schedule.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{schedule.is_active ? 'Active' : 'Paused'}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 pl-14 sm:pl-0">
                  <button type="button" onClick={() => setQrSchedule(schedule)} disabled={!schedule.token} className="attendance-primary-outline inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"><QrCode size={16} />View QR</button>
                  {canManage && <>
                    <button type="button" onClick={() => openTimeEditor(schedule)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 text-sm text-gray-600 hover:bg-gray-50"><Clock3 size={15} />Edit time</button>
                    <button type="button" onClick={() => void toggleSchedule(schedule)} aria-label={schedule.is_active ? 'Pause schedule' : 'Resume schedule'} className="grid size-9 place-items-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">{schedule.is_active ? <Pause size={16} /> : <Play size={16} />}</button>
                  </>}
                </div>
              </article>
            ))}
          </div>
        )}
        {lastPage > 1 && <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm text-gray-500">
          <span>Page {page} of {lastPage}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((current) => current - 1); }} aria-label="Previous page" className="grid size-8 place-items-center rounded-md border border-gray-200 disabled:opacity-40"><ChevronLeft size={17} /></button>
            <button type="button" disabled={page >= lastPage || loading} onClick={() => { setLoading(true); setPage((current) => current + 1); }} aria-label="Next page" className="grid size-8 place-items-center rounded-md border border-gray-200 disabled:opacity-40"><ChevronRight size={17} /></button>
          </div>
        </div>}
      </section>

      {formOpen && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="recurring-form-title">
        <form onSubmit={saveSchedule} className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div><h2 id="recurring-form-title" className="text-lg font-semibold text-gray-900">{editingSchedule ? 'Set recurring service time' : 'Create recurring QR code'}</h2><p className="mt-1 text-sm text-gray-500">{editingSchedule ? editingSchedule.title : 'Choose the congregation and time for the Sunday service.'}</p></div>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Close dialog" className="rounded-md p-1 text-gray-500 hover:bg-gray-100"><X size={19} /></button>
          </div>
          {!editingSchedule && <>
            <label className="mt-5 block text-sm font-medium text-gray-700">Schedule name
              <input required maxLength={150} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="attendance-primary-focus mt-1.5 h-10 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none" />
            </label>
            <label className="mt-4 block text-sm font-medium text-gray-700">Congregation
              <select value={form.congregation} onChange={(event) => setForm((current) => ({ ...current, congregation: event.target.value }))} className="attendance-primary-focus mt-1.5 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none">
                <option value="english">English</option><option value="tagalog">Tagalog</option>
              </select>
            </label>
          </>}
          <label className="mt-4 block text-sm font-medium text-gray-700">Service time
            <input type="time" required value={form.service_time} onChange={(event) => setForm((current) => ({ ...current, service_time: event.target.value }))} className="attendance-primary-focus mt-1.5 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none" />
          </label>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="h-10 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving || !form.service_time || (!editingSchedule && !form.title.trim())} className="attendance-primary-button inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{editingSchedule ? 'Save time' : 'Create schedule'}</button>
          </div>
        </form>
      </div>}

      {qrSchedule && <AttendanceQrModal
        title={`${qrSchedule.title} QR Code`}
        subtitle={`Every Sunday at ${formatServiceTime(qrSchedule.service_time)}`}
        description={`Display or print this QR code for the ${congregationLabel(qrSchedule.congregation)}. It will remain the same for each Sunday.`}
        footnote="This recurring QR code creates a new attendance session each Sunday at the scheduled time."
        path={`/r/${qrSchedule.token}`}
        onClose={() => setQrSchedule(null)}
      />}
    </div>
  );
}
