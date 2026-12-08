import { BadgeCheck, UsersRound, ShieldCheck, CalendarDays, Megaphone, QrCode, Zap, CalendarClock, ClipboardList, Expand, HandHeart, House, UserRound } from 'lucide-react';
import { useRef, useState } from 'react';
import { expressMembershipInterest } from '../../services/membershipEnrollmentApi';
import { Card, Action, Mutation, Status, date, useDashboardData } from './Shared';
import QRCode from './qr/index.js';

function DigitalId({memberName}) {
  const dialog = useRef(null);
  const {data,error} = useDashboardData('attendance/my-id');
  if (!data) return <Status error={error}/>;
  const id = data.data;
  let image;
  if (id.qr_payload && id.credential_status === 'active') {
    const qr = new QRCode(-1, 1);
    qr.addData(id.qr_payload);
    qr.make();
    const side = qr.getModuleCount();
    const pixels = qr.modules.flatMap((row,y) => row.map((dark,x) => dark ? 'M'+x+' '+y+'h1v1h-1z' : '')).join('');
    image = <svg role="img" aria-label="Digital church ID for staff to scan" viewBox={[-4,-4,side+8,side+8].join(' ')} className="mx-auto block h-auto w-full" shapeRendering="crispEdges">
      <rect x="-4" y="-4" width={side+8} height={side+8} fill="white"/><path d={pixels}/></svg>;
  }
  const name = id.display_name || memberName;
  const initials = (name || '').trim().split(/\s+/).filter(Boolean).filter((_,i,parts)=>i===0 || i===parts.length-1).map(part=>part[0]).join('');
  return <div className="mx-auto max-w-sm text-center">
    <article className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
      <header className="space-y-4 bg-heroes-green p-6 text-left text-white">
        <div className="flex items-center justify-between"><strong>Digital Church ID</strong><ShieldCheck aria-hidden="true"/></div>
        <div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-white/15 text-xl font-bold">{initials}</span>
          <div><h4 className="text-lg font-bold">{name}</h4><p>{id.classification || 'Church member'}</p><p>{id.attendance_reference}</p></div></div>
      </header>
      <div className="space-y-4 p-5">{image ? <>
        <div className="mx-auto max-w-56 rounded-xl border border-gray-200 p-2">{image}</div>
        <strong className="block text-base">Present for attendance</strong><p>Show this QR code to the authorized attendance team.</p>
      </> : <p>Credential status · {id.credential_status.replaceAll('_',' ')}. Contact the attendance team for assistance.</p>}
      <footer className="border-t border-gray-200 pt-4 text-xs text-heroes-dark">HeroesCIMS Digital Identity</footer></div>
    </article>
    {image && <><button className="mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-2" onClick={()=>dialog.current?.showModal()}><Expand size={16}/>Enlarge QR</button>
      <dialog ref={dialog} aria-label="Enlarged church ID QR code" className="fixed inset-0 m-auto w-[min(90vw,65vh,36rem)] rounded-2xl bg-white p-4 backdrop:bg-black/60">
        {image}<p className="my-3">{name}</p><Action onClick={()=>dialog.current.close()}>Close enlarged QR</Action>
      </dialog></>}
  </div>;
}

function History({zone}) {
  const [page,setPage] = useState(1);
  const {data,error} = useDashboardData('dashboard/attendance-history?page='+page);
  if (!data) return <Status error={error}/>;
  return <><ul>{data.data.map(r=><li key={r.id}>{date(r.started_at,zone,true)} · {r.service}</li>)}</ul>
    {!data.data.length && <p>No attendance recorded yet.</p>}
    {page>1 && <Action onClick={()=>setPage(page-1)}>Previous</Action>}
    {data.next_page_url && <Action onClick={()=>setPage(page+1)}>Next</Action>}</>;
}

function AccountLinks({d,refresh}) {
  return d.links.length>0 && <Card icon={ShieldCheck} title="My Account Status">{d.links.map(l=><div key={l.id}>
      <p>{l.name || 'Visitor record'} · {l.status === 'requested' ? 'Please confirm whether this visitor record belongs to you.' : 'Confirmed. Awaiting staff approval.'}</p>
      {l.status==='requested' && [true,false].map(confirm=><Mutation key={String(confirm)} label={confirm?'Confirm link':'Decline link'}
        path={'auth/visitor-link-requests/'+l.id+'/respond'} body={{confirm}} after={refresh}/>)}</div>)}</Card>;
}

function GuestMembershipJourney({ d, refresh }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const journey = d.membership_journey;

  async function submitInterest(willing) {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await expressMembershipInterest({
        willing,
        ...(willing && note.trim() ? { note: note.trim() } : {}),
      });
      setNote('');
      setFeedback(willing ? 'Your membership interest has been recorded.' : 'Your membership interest has been withdrawn.');
      refresh();
    } catch (err) {
      setError(err.message || 'Could not update your membership interest. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (journey?.enrollment) {
    const { enrollment } = journey;
    return <Card wide icon={UsersRound} title="My Membership Journey">
      <p className="text-base font-semibold text-gray-900">
        Current step · {enrollment.stage}
        {enrollment.status === 'paused' && <span className="ml-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">Paused</span>}
      </p>
      {enrollment.stages?.length > 0 && <ol className="flex flex-wrap gap-2 pt-1">
        {enrollment.stages.map((stage, idx) => <li key={idx} className={`rounded-full border px-3 py-1 text-xs font-medium ${
          stage.current ? 'border-heroes-green bg-heroes-green text-white'
            : stage.completed ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-gray-200 bg-gray-50 text-gray-600'
        }`}>
          {idx + 1}. {stage.label}
        </li>)}
      </ol>}
      <div className="pt-2">
        <p className="font-medium text-gray-900">Verified milestones</p>
        {enrollment.milestones?.length
          ? <ul className="mt-1 list-disc pl-5">{enrollment.milestones.map((label, idx) => <li key={idx}>{label}</li>)}</ul>
          : <p className="mt-1 text-gray-600">No milestones verified yet.</p>}
      </div>
    </Card>;
  }

  if (journey?.willingness?.willing) {
    return <Card wide icon={BadgeCheck} title="Membership Interest Submitted">
      <p className="font-medium text-emerald-800">
        Thank you! Our membership team received your interest on {date(journey.willingness.confirmed_at, d.timezone, true)}.
      </p>
      <p>A church leader or membership coordinator will reach out to enroll you and guide you through the next steps.</p>
      {journey.process_stages?.length > 0 && <div className="pt-1">
        <p className="font-medium text-gray-900">What to expect</p>
        <ol className="mt-1 flex flex-wrap gap-2">
          {journey.process_stages.map((label, idx) => <li key={idx} className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700">
            {idx + 1}. {label}
          </li>)}
        </ol>
      </div>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {feedback && <p role="status" className="text-emerald-700">{feedback}</p>}
      <div className="pt-1">
        <Action disabled={busy} onClick={() => submitInterest(false)}>{busy ? 'Updating…' : 'Withdraw interest'}</Action>
      </div>
    </Card>;
  }

  if (journey?.can_express_interest) {
    return <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm sm:p-6 md:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Membership Journey</p>
          <h3 className="text-xl font-bold text-gray-900">Ready to become a member?</h3>
          {journey.last_decision === 'declined' && <p className="text-sm text-gray-700">
            Your previous membership application was closed. Whenever you are ready, you can express interest again below.
          </p>}
          <p className="text-sm text-gray-700">
            Let our membership team know you would like to join—one click is all it takes, and we will reach out with your next steps.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => submitInterest(true)}
          className="inline-flex min-h-11 items-center rounded-xl bg-heroes-green px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 focus-visible:outline-2 focus-visible:outline-heroes-dark disabled:opacity-50"
        >
          {busy ? 'Submitting…' : 'Express Interest in Membership'}
        </button>
      </div>
      {journey.process_stages?.length > 0 && <ol className="mt-4 flex flex-wrap gap-2">
        {journey.process_stages.map((label, idx) => <li key={idx} className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-emerald-900">
          {idx + 1}. {label}
        </li>)}
      </ol>}
      <details className="mt-4 text-sm text-gray-700">
        <summary className="cursor-pointer font-medium text-emerald-900">Add a note for the membership team (optional)</summary>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder="Share your preferred schedule or any questions…"
          className="mt-2 block w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-gray-900"
        />
      </details>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {feedback && <p role="status" className="mt-3 text-sm text-emerald-800">{feedback}</p>}
    </section>;
  }

  return <Card icon={ShieldCheck} title="My Account Status"><p>You are signed in with Guest access. No pending link confirmations.</p></Card>;
}

export default function MemberDashboard({d,refresh}) {
  const [detail,setDetail] = useState('');
  function open(name) { setDetail(name); requestAnimationFrame(()=>document.getElementById('member-detail')?.focus()); }
  const shortcuts = [[CalendarDays,'My Attendance','Attendance History'],[HandHeart,'My Ministries','My Ministries'],[House,'My Lighthouse','My Lighthouse'],[UserRound,'My Profile','My Profile']];
  if (d.guest) return <>
    <GuestMembershipJourney d={d} refresh={refresh}/>
    <AccountLinks d={d} refresh={refresh}/>
  </>;

  return <>
    {d.digital_id && <section className="rounded-2xl bg-heroes-green p-5 text-white md:col-span-2">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide">Your digital church ID</p>
        <h3 className="mt-2 text-xl font-bold">Ready for Sunday?</h3><p className="mt-1 text-sm">Present your QR code to the attendance team.</p></div><QrCode size={32} aria-hidden="true"/></div>
      <button className="mt-4 w-full rounded-xl bg-white px-4 py-3 font-semibold text-heroes-dark" onClick={()=>open('View Digital ID')}>Show My Church ID</button>
    </section>}
    <Card wide icon={Zap} title="Quick access"><div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{shortcuts.map(([Icon,label,target])=>
      <button key={target} onClick={()=>open(target)} className="rounded-xl border border-gray-200 p-3 text-left font-semibold hover:bg-heroes-light"><Icon className="mb-2 text-heroes-green" size={20}/>{label}</button>)}</div></Card>
    {detail && <div id="member-detail" tabIndex="-1" className="md:col-span-2"><Card title={detail}>
      {detail==='View Digital ID' && <DigitalId memberName={d.name}/>}
      {detail==='Attendance History' && <History zone={d.timezone}/>}
      {detail==='My Ministries' && (d.ministries?.length ? <ul>{d.ministries.map(m=><li key={m.id}>{m.name}</li>)}</ul> : <p>No current ministry participation.</p>)}
      {detail==='My Lighthouse' && (d.groups.length?d.groups.map(g=><p key={g.id}><strong>{g.name}</strong> {g.description}</p>):<p>No Lighthouse assigned.</p>)}
      {detail==='My Profile' && <><dl>{Object.entries(d.profile).map(([k,v])=><div key={k}><dt className="font-medium">{k}</dt><dd>{v || 'Not recorded'}</dd></div>)}</dl><p>Contact the Membership team to complete or correct these details.</p></>}
      <Action onClick={()=>setDetail('')}>Close</Action></Card></div>}
    <Card icon={UsersRound} title="My Membership"><strong className="block text-2xl tracking-tight text-gray-900">{d.name}</strong><p>{d.membership || 'No membership status recorded.'}</p>
      {d.enrolled && <div><p>Verified milestones</p>{d.milestones.length
        ? <ul className="list-disc pl-5">{d.milestones.map((label,index)=><li key={index}>{label}</li>)}</ul>
        : <p>No milestones verified yet.</p>}</div>}
      {d.stage && <p>Current step · {d.stage}</p>}{d.groups.map(g=><p key={g.id}>{g.name}</p>)}</Card>
    <Card icon={CalendarDays} title="My Sunday Attendance"><p>{d.latest ? date(d.latest.started_at,d.timezone,true)+' · '+d.latest.service : 'No attendance recorded yet.'}</p>
      <Action onClick={()=>open('Attendance History')}>View attendance history</Action></Card>

    <Card icon={Megaphone} title="Announcements">{d.announcements.length ? d.announcements.map(n=><div className="border-l-2 border-heroes-green pl-4" key={n.id}><strong>{n.title}</strong>
      <p className="my-1 text-xs text-gray-500">{date(n.published_at,d.timezone)}</p><p>{n.body}</p></div>) : <p>No published announcements for you yet.</p>}</Card>

    <AccountLinks d={d} refresh={refresh}/>
    {d.gathering && <Card icon={CalendarClock} title="Upcoming Lighthouse Gathering"><strong>{d.gathering.title}</strong><p>{date(d.gathering.confirmed_gathering_at,d.timezone,true)}</p></Card>}
    {d.missing.length>0 && <Card icon={ClipboardList} title="Profile Completion Reminder"><p>Details to complete · {d.missing.join(', ')}</p><Action onClick={()=>open('My Profile')}>Review my profile</Action></Card>}

  </>;
}
