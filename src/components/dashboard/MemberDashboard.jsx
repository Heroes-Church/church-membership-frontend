import { UsersRound, ShieldCheck, CalendarDays, Megaphone, QrCode, Zap, CalendarClock, ClipboardList, Expand, HandHeart } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
      <header className="space-y-4 bg-heroes-green p-6 text-left text-church-primary-foreground">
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

export default function MemberDashboard({d,refresh}) {
  const [detail,setDetail] = useState('');
  function open(name) { setDetail(name); requestAnimationFrame(()=>document.getElementById('member-detail')?.focus()); }
  if (d.guest) return d.links.length ? <AccountLinks d={d} refresh={refresh}/> : <Card icon={ShieldCheck} title="My Account Status"><p>You are signed in with Guest access. No pending link confirmations.</p></Card>;

  const quickActionClass = 'inline-flex min-h-9 items-center rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-heroes-dark shadow-sm transition-colors hover:bg-heroes-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green';

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card icon={UsersRound} title="My Membership" className="min-h-32">
        <strong className="block text-lg font-semibold tracking-tight text-gray-900">{d.name}</strong>
        <p className="text-xs text-gray-500">{d.membership || 'Unclassified'}</p>
        {d.enrolled && (
          <div>
            <p className="font-medium">Verified milestones</p>
            {d.milestones.length ? (
              <ul className="list-disc pl-5">{d.milestones.map((label,index)=><li key={index}>{label}</li>)}</ul>
            ) : <p>No milestones verified yet.</p>}
          </div>
        )}
        {d.stage && <p>Current step · {d.stage}</p>}
        {d.groups.map(g=><p key={g.id}>{g.name}</p>)}
      </Card>

      <Card icon={CalendarDays} title="My Sunday Attendance" className="min-h-32">
        <p>{d.latest ? date(d.latest.started_at,d.timezone,true)+' · '+d.latest.service : 'No attendance recorded yet.'}</p>
        <Action onClick={()=>open('Attendance History')}>View attendance history</Action>
      </Card>

      <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:col-span-2 sm:p-6">
        <h3 className="mb-4 flex items-center gap-3 text-base font-semibold text-gray-900">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-heroes-light text-heroes-dark">
            <Zap size={18} aria-hidden="true"/>
          </span>
          Quick Actions
        </h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={quickActionClass} onClick={()=>open('View Digital ID')}>View Digital ID</button>
          <Link className={quickActionClass} to="/profile">My Profile</Link>
          <button type="button" className={quickActionClass} onClick={()=>open('Attendance History')}>Attendance History</button>
          <button type="button" className={quickActionClass} onClick={()=>open('My Lighthouse')}>My Lighthouse</button>
        </div>
      </section>

      <Card icon={Megaphone} title="Announcements" className="min-h-24">
        {d.announcements.length ? d.announcements.map(n=>(
          <div className="border-l-2 border-heroes-green pl-4" key={n.id}>
            <strong>{n.title}</strong>
            <p className="my-1 text-xs text-gray-500">{date(n.published_at,d.timezone)}</p>
            <p>{n.body}</p>
          </div>
        )) : <p>No published announcements for you yet.</p>}
      </Card>

      <Card icon={QrCode} title="My Digital ID" className="min-h-24">
        {d.digital_id ? (
          <Action onClick={()=>open('View Digital ID')}>View Digital ID</Action>
        ) : <p>Your digital ID is not available yet.</p>}
      </Card>

      {detail && (
        <div id="member-detail" tabIndex="-1" className="md:col-span-2">
          <Card title={detail === 'View Digital ID' ? 'My Digital ID' : detail}>
            {detail==='View Digital ID' && <DigitalId memberName={d.name}/>}
            {detail==='Attendance History' && <History zone={d.timezone}/>}
            {detail==='My Lighthouse' && (d.groups.length ? d.groups.map(g=><p key={g.id}><strong>{g.name}</strong> {g.description}</p>) : <p>No Lighthouse assigned.</p>)}
            <Action onClick={()=>setDetail('')}>Close</Action>
          </Card>
        </div>
      )}

      {d.ministries?.length > 0 && (
        <Card icon={HandHeart} title="My Ministries">
          <ul>{d.ministries.map(m=><li key={m.id}>{m.name}</li>)}</ul>
        </Card>
      )}
      <AccountLinks d={d} refresh={refresh}/>
      {d.gathering && <Card icon={CalendarClock} title="Upcoming Lighthouse Gathering"><strong>{d.gathering.title}</strong><p>{date(d.gathering.confirmed_gathering_at,d.timezone,true)}</p></Card>}
      {d.missing.length>0 && <Card icon={ClipboardList} title="Profile Completion Reminder"><p>Details to complete · {d.missing.join(', ')}</p><Link className={quickActionClass} to="/profile">Review my profile</Link></Card>}
    </div>
  );
}
