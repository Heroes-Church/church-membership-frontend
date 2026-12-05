import { UsersRound, ShieldCheck, CalendarDays, Megaphone, QrCode, Zap, CalendarClock, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { Card, Action, Mutation, Status, date, useDashboardData } from './Shared';
import QRCode from './qr/index.js';

function DigitalId() {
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
    image = <svg role="img" aria-label="Digital church ID for staff to scan" viewBox={[-4,-4,side+8,side+8].join(' ')} width="224" height="224" shapeRendering="crispEdges">
      <rect x="-4" y="-4" width={side+8} height={side+8} fill="white"/><path d={pixels}/></svg>;
  }
  return <div><strong>{id.display_name}</strong><p>{id.attendance_reference}</p>{image}<p>Credential status · {id.credential_status.replaceAll('_',' ')}</p></div>;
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
  const labels = ['My Profile','Attendance History','My Lighthouse'];
  if (d.guest) return d.links.length ? <AccountLinks d={d} refresh={refresh}/> : <Card icon={ShieldCheck} title="My Account Status"><p>You are signed in with Guest access. No pending link confirmations.</p></Card>;
  if (d.digital_id) labels.unshift('View Digital ID');
  return <>
    <Card icon={UsersRound} title="My Membership"><strong className="block text-2xl tracking-tight text-gray-900">{d.name}</strong><p>{d.membership || 'No membership status recorded.'}</p>
      {d.enrolled && <div><p>Verified milestones</p>{d.milestones.length
        ? <ul className="list-disc pl-5">{d.milestones.map((label,index)=><li key={index}>{label}</li>)}</ul>
        : <p>No milestones verified yet.</p>}</div>}
      {d.stage && <p>Current step · {d.stage}</p>}{d.groups.map(g=><p key={g.id}>{g.name}</p>)}</Card>
    <Card icon={CalendarDays} title="My Sunday Attendance"><p>{d.latest ? date(d.latest.started_at,d.timezone,true)+' · '+d.latest.service : 'No attendance recorded yet.'}</p>
      <Action onClick={()=>open('Attendance History')}>View attendance history</Action></Card>
    <Card wide icon={Zap} title="Quick Actions">{labels.map(name=><Action key={name} onClick={()=>open(name)}>{name}</Action>)}</Card>
    <Card icon={Megaphone} title="Announcements">{d.announcements.length ? d.announcements.map(n=><div className="border-l-2 border-heroes-green pl-4" key={n.id}><strong>{n.title}</strong>
      <p className="my-1 text-xs text-gray-500">{date(n.published_at,d.timezone)}</p><p>{n.body}</p></div>) : <p>No published announcements for you yet.</p>}</Card>
    {d.digital_id && <Card icon={QrCode} title="My Digital ID"><Action onClick={()=>open('View Digital ID')}>View Digital ID</Action></Card>}
    <AccountLinks d={d} refresh={refresh}/>
    {d.gathering && <Card icon={CalendarClock} title="Upcoming Lighthouse Gathering"><strong>{d.gathering.title}</strong><p>{date(d.gathering.confirmed_gathering_at,d.timezone,true)}</p></Card>}
    {d.missing.length>0 && <Card icon={ClipboardList} title="Profile Completion Reminder"><p>Details to complete · {d.missing.join(', ')}</p><Action onClick={()=>open('My Profile')}>Review my profile</Action></Card>}
    {detail && <div id="member-detail" tabIndex="-1" className="md:col-span-2"><Card title={detail}>
      {detail==='View Digital ID' && <DigitalId/>}
      {detail==='Attendance History' && <History zone={d.timezone}/>}
      {detail==='My Lighthouse' && (d.groups.length?d.groups.map(g=><p key={g.id}><strong>{g.name}</strong> {g.description}</p>):<p>No Lighthouse assigned.</p>)}
      {detail==='My Profile' && <><dl>{Object.entries(d.profile).map(([k,v])=><div key={k}><dt className="font-medium">{k}</dt><dd>{v || 'Not recorded'}</dd></div>)}</dl><p>Contact the Membership team to complete or correct these details.</p></>}
      <Action onClick={()=>setDetail('')}>Close</Action></Card></div>}
  </>;
}
