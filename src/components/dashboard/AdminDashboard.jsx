import { Zap, CalendarDays, PhoneCall, UsersRound, UserRoundCheck, ListChecks, Activity } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { Card, Action, Mutation, Status, date, useDashboardData } from './Shared';

function VisitorForm() {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const key = useRef(null);
  async function register(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = form.elements.name.value.trim();
    if (!name) return;
    if (key.current?.name !== name) key.current = { name, value:crypto.randomUUID() };
    setBusy(true);
    try {
      await apiRequest('/api/v1/visitors',{method:'POST',body:{name},headers:{'Idempotency-Key':key.current.value}});
      key.current = null; form.reset(); setMessage('Visitor registered.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <form onSubmit={register}><label>Visitor name <input name="name" className="border rounded p-2" required maxLength={160}/></label>
    <button disabled={busy} className="ml-2 underline">{busy?'Saving…':'Register visitor'}</button><p role="status">{message}</p></form>;
}

function FollowUpQueue({queue}) {
  const [page,setPage] = useState(1);
  const {data,error} = useDashboardData('member-follow-ups?queue='+queue+'&page='+page);
  if (!data) return <Status error={error}/>;
  return <section aria-label="Filtered follow-ups">
    <h4>{queue==='open'?'Open cases':'Awaiting first contact'}</h4>
    {data.data.length ? <ul>{data.data.map(row=><li key={row.id}>
      {row.member ? [row.member.first_name,row.member.last_name].filter(Boolean).join(' ') : 'Member #'+row.member_id}
      {' · Case #'+row.id+' · '+row.status.replaceAll('_',' ')}
    </li>)}</ul> : <p>No cases in this queue.</p>}
    {data.links.prev && <Action onClick={()=>setPage(page-1)}>Previous</Action>}
    {data.links.next && <Action onClick={()=>setPage(page+1)}>Next</Action>}
  </section>;
}

function Reviews({zone}) {
  const [page,setPage] = useState(1);
  const {data,error} = useDashboardData('membership-enrollments/review-queue?page='+page);
  if (!data) return <Status error={error}/>;
  return <><ul>{data.data.map(r=><li key={r.id}><strong>{r.applicant_name || 'Applicant name unavailable'}</strong>
    {' · Enrollment #'+r.id} · Submitted for review {date(r.referred_at,zone)}</li>)}</ul>
    {!data.data.length && <p>No applications awaiting review.</p>}
    {page>1 && <Action onClick={()=>setPage(page-1)}>Previous</Action>}
    {data.links.next && <Action onClick={()=>setPage(page+1)}>Next</Action>}</>;
}

export default function AdminDashboard({d,refresh}) {
  const [panel,setPanel] = useState('');
  const [confirm,setConfirm] = useState(null);
  const show = name => setPanel(name===panel?'':name);
  return <>
    <Card wide icon={Zap} title="Quick Actions"><div className="flex flex-wrap items-center gap-3">
      {d.register && <Action onClick={()=>show('visitor')}>Register Visitor</Action>}
      {d.directory && <Link className="rounded-xl border border-gray-200 px-3 py-2 font-semibold text-heroes-dark hover:bg-heroes-light" to="/members">Member Directory</Link>}
      {d.manage_attendance && <Link className="rounded-xl border border-gray-200 px-3 py-2 font-semibold text-heroes-dark hover:bg-heroes-light" to="/admin/attendance">Attendance Management</Link>}
      {d.assigned_follow && <Action onClick={()=>show('assigned')}>Assigned Follow-Ups</Action>}
      {!d.register && !d.directory && !d.manage_attendance && !d.assigned_follow && <p>No shortcuts assigned.</p>}</div>
      {panel==='visitor' && <VisitorForm/>}
      {panel==='assigned' && (d.assigned_follow.length?d.assigned_follow.map(c=><p key={c.id}>Case #{c.id} · {c.status.replaceAll('_',' ')} · {c.due_at?date(c.due_at,d.timezone):'No due date'}</p>):<p>No open follow-ups assigned to you.</p>)}</Card>
    {d.sunday && <Card icon={CalendarDays} title="Sunday Attendance">{d.sunday.length ? <>
      <div className="rounded-xl bg-heroes-light px-4 py-3"><p className="text-xs font-semibold">{date(d.sunday[0].started_at,d.timezone)}</p><p><strong className="mr-2 text-3xl tabular-nums text-heroes-dark">{d.sunday.reduce((sum,s)=>sum+Number(s.check_ins),0)}</strong>verified check-ins</p></div>
      {d.sunday.map(s=><p key={s.id}>{s.title} · {date(s.started_at,d.timezone,true)} · {s.status} · {s.check_ins} check-ins</p>)}</> : <p>No Sunday sessions recorded.</p>}</Card>}
    {d.follow && <Card icon={PhoneCall} title="Attendance Follow-Ups"><Action onClick={()=>show('open')}>{d.follow.open} open cases</Action>
      <Action onClick={()=>show('first_contact')}>{d.follow.first_contact} awaiting first contact</Action>
      {['open','first_contact'].includes(panel) && <FollowUpQueue key={panel} queue={panel}/>}
      {d.follow.eligible != null && <p>{d.follow.eligible} eligible for a new follow-up</p>}
      {d.follow.items.map(r=><div key={r.id}><strong>{r.name}</strong> · {r.status.replaceAll('_',' ')}
        <p>Last attendance · {date(r.last,d.timezone)} · {r.assigned || 'Unassigned'}</p></div>)}
      {d.directory && <Link className="underline" to="/admin/members">Open member management</Link>}</Card>}
    {(d.statuses || d.reviews!=null) && <Card icon={UsersRound} title="Membership Overview">{d.statuses?.map(s=><p key={s.name} className="flex justify-between border-b border-gray-100 pb-2">{s.name}<b className="tabular-nums">{s.count}</b></p>)}
      {d.reviews!=null && <><Action onClick={()=>show('reviews')}>{d.reviews} awaiting final review</Action>
        {panel==='reviews' && <Reviews zone={d.timezone}/>}<p>{d.approved_this_month} recorded final approvals this month.</p></>}</Card>}
    {d.accounts && <Card icon={UserRoundCheck} title="Pending Visitor Account Actions"><p>{d.account_count} requiring staff action</p>
      {d.accounts.map(a=><div key={a.id}><strong>{a.name || 'Visitor #'+a.visitor}</strong><p>{a.purpose==='link'?'Account holder confirmed the link.':'Activation code needs renewal.'}</p>
        {confirm!==a.id ? <Action onClick={()=>setConfirm(a.id)}>{a.purpose==='link'?'Review link approval':'Review activation'}</Action> :
        <><Mutation label={a.purpose==='link'?'Approve confirmed link':'Send activation code'} path={'visitors/'+a.visitor+'/account/'+(a.purpose==='link'?'operations/'+a.id+'/approve':'resend')} after={()=>{setConfirm(null);refresh();}}/>
          <Action onClick={()=>setConfirm(null)}>Cancel</Action></>}</div>)}</Card>}
    <Card icon={ListChecks} title="My Assigned Tasks">{d.tasks.length?d.tasks.map(t=><p key={t.type+t.id}><strong>{t.type} #{t.id}</strong> · {t.status.replaceAll('_',' ')}</p>):<p>No open tasks assigned to you.</p>}</Card>
    <Card icon={Activity} title="System Health"><p>Planned for a future release.</p></Card>
  </>;
}
