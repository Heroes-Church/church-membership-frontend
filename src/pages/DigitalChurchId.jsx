import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowLeft, Download, Expand, Printer } from 'lucide-react';
import Skeleton from '../components/common/Skeleton';
import ChurchBrand from '../components/common/ChurchBrand';
import QrPayload from '../components/attendance/QrPayload';
import { getMyDigitalId } from '../services/attendanceIdentityApi';
import { ApiError, getToken } from '../services/api';
import { digitalIdState } from '../services/digitalIdState';
import './DigitalChurchId.css';

const emptyStates = {
  not_issued: ['Credential not issued', 'Ask authorized church staff to issue your Digital Church ID.'],
  revoked: ['Credential revoked', 'Contact authorized church staff about a replacement.'],
  unavailable: ['Credential unavailable', 'Your credential could not be displayed. Contact authorized church staff for help.'],
};

const actionClass = 'flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#005E55] disabled:opacity-50';

async function triggerPngDownload(dataUrl, filename) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = objectUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function CredentialCard({ accountName }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const cardRef = useRef(null);
  const dialogRef = useRef(null);
  const enlargeRef = useRef(null);
  const retry = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const token = getToken();
    const isCurrent = () => !controller.signal.aborted && token === getToken();
    getMyDigitalId(controller.signal).then(response => {
      if (isCurrent()) setResult({ revision, data: response.data });
    }).catch(error => {
      if (isCurrent()) setResult({ revision, error });
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  async function saveCard() {
    const card = cardRef.current;
    const token = getToken();
    if (!card || !token || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const { toPng } = await import('html-to-image');
      if (cardRef.current !== card || getToken() !== token) return;
      let png;
      try {
        png = await toPng(card, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
          skipFonts: true,
          cacheBust: true,
        });
      } catch {
        // Retry without external <img> elements if a cross-origin logo or avatar blocks canvas export.
        png = await toPng(card, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
          skipFonts: true,
          filter: (node) => node.tagName !== 'IMG',
        });
      }
      if (cardRef.current !== card || getToken() !== token) return;
      await triggerPngDownload(png, 'digital-church-id.png');
    } catch (error) {
      console.error('Digital Church ID PNG export failed:', error);
      if (cardRef.current === card && getToken() === token) {
        setSaveError('The ID could not be saved. Try again or use Print ID.');
      }
    } finally {
      setSaving(false);
    }
  }

  const current = result?.revision === revision ? result : null;
  let content;
  if (!current) {
    content = <div className="rounded-xl border border-slate-200 bg-white p-6" aria-busy="true">
      <p role="status" className="sr-only">Loading Digital Church ID</p>
      <Skeleton className="mx-auto h-[480px] w-80 max-w-full rounded-3xl" />
    </div>;
  } else if (current.error) {
    const status = current.error instanceof ApiError ? current.error.status : null;
    const message = {
      401: 'Sign in again to view your credential.',
      403: current.error.data?.message || 'You do not have permission to view this Digital Church ID.',
      404: 'No member profile is associated with your account. Contact authorized church staff.',
    }[status] ?? 'Could not load your Digital Church ID. Check your connection and try again.';
    content = <div role="alert" className="rounded-xl border border-red-200 bg-white p-6">
      <h3 className="font-semibold text-slate-900">Digital Church ID unavailable</h3>
      <p className="mt-2 text-sm text-slate-700">{message}</p>
      {![401, 403, 404].includes(status) &&
        <button type="button" onClick={retry} className="mt-4 font-semibold text-[#005E55] underline">Try again</button>}
    </div>;
  } else {
    const id = current.data;
    const state = digitalIdState(id);
    if (state !== 'active') {
      const [title, message] = emptyStates[state];
      content = <div className="rounded-xl border border-slate-200 bg-white p-6" role="status">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm text-slate-700">{message}</p>
      </div>;
    } else {
      const initials = (id.display_name || accountName || '?').split(/\s+/).filter(Boolean)
        .slice(0, 2).map(word => word[0]).join('').toUpperCase();
      content = <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(240px,320px)]">
        <div className="flex min-w-0 justify-center rounded-2xl border border-slate-200 bg-[#F8FAF9] p-4 sm:p-6">
          <article ref={cardRef} className="print-id-card w-80 max-w-full overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <header className="border-b-4 bg-[#E0F2EF] px-4 py-4 text-center"
              style={{ borderColor: 'var(--church-primary, #007F73)' }}>
              <ChurchBrand />
            </header>
            <div className="flex flex-col items-center px-5 py-5">
              {id.profile_picture
                ? <img src={id.profile_picture} alt="" className="h-24 w-24 rounded-full object-cover ring-2 ring-[#005E55]/15" />
                : <div aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-full bg-[#E0F2EF] text-2xl font-bold text-[#005E55] ring-2 ring-[#005E55]/15">{initials}</div>}
              <p className="mt-3 max-w-full break-words text-center text-xl font-bold text-slate-900">{id.display_name}</p>
              <span className="mt-1.5 rounded-full bg-[#E0F2EF] px-3 py-1 text-xs font-semibold text-[#005E55]">{id.classification || 'Member'}</span>
              <p className="mt-1.5 text-sm text-slate-600">{id.attendance_reference}</p>
              <div className="mt-2 w-full"><QrPayload value={id.qr_payload} /></div>
              <p className="text-center text-xs leading-5 text-slate-600">Present this code to authorized attendance personnel.</p>
            </div>
          </article>
        </div>

        <aside className="space-y-3">
          <button ref={enlargeRef} type="button" onClick={() => dialogRef.current.showModal()} className={actionClass}><Expand size={17} aria-hidden="true" /> Enlarge QR</button>
          <button type="button" onClick={saveCard} disabled={saving} className={actionClass}><Download size={17} aria-hidden="true" /> {saving ? 'Saving ID...' : 'Save ID as PNG'}</button>
          <button type="button" onClick={() => window.print()} className={actionClass}><Printer size={17} aria-hidden="true" /> Print ID</button>
          {saveError && <p role="alert" className="text-sm text-red-800">{saveError}</p>}
          <p className="rounded-lg bg-slate-100 p-4 text-sm leading-6 text-slate-700">Saved and printed IDs can be presented without a connection while the credential remains active. Attendance personnel still validate and record attendance online.</p>
        </aside>

        <dialog ref={dialogRef} aria-labelledby="church-id-qr-title"
          onClose={() => enlargeRef.current?.focus()}
          className="m-auto max-h-[90vh] w-[min(92vw,32rem,80vh)] rounded-2xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-950/75">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 id="church-id-qr-title" className="font-semibold text-slate-900">Attendance QR</h3>
            <form method="dialog"><button type="submit" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#005E55]">Close</button></form>
          </div>
          <QrPayload value={id.qr_payload} size={480} />
        </dialog>
      </div>;
    }
  }

  return <section className="mx-auto max-w-5xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-bold text-slate-900">My Church ID</h2>
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#005E55] hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Dashboard
      </Link>
    </div>
    {content}
  </section>;
}

export default function DigitalChurchId() {
  const { currentUser } = useOutletContext();
  return <CredentialCard key={currentUser.id} accountName={currentUser.name} />;
}
