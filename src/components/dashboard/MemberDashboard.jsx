import { ArrowRight, BadgeCheck, UsersRound, ShieldCheck, CalendarDays, Megaphone, QrCode, CalendarClock, ClipboardList, HandHeart } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { expressMembershipInterest } from '../../services/membershipEnrollmentApi';
import { announcementCategory, relativeAnnouncementDate } from '../../services/dashboardHelpers';
import { Card, Action, Mutation, Status, date, useDashboardData } from './Shared';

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

function MemberPanel({ title, subtitle, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`h-full min-w-0 overflow-hidden rounded-[var(--radius)] border border-border bg-card text-card-foreground shadow-sm ${className}`}>
      <header className="flex min-h-[4.25rem] items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-heroes-light text-heroes-green">
              <Icon size={16} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-card-foreground">{title}</h3>
            {subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {action && (
          <Link to={action.to} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">
            {action.label}<ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </header>
      <div className="p-4 text-sm text-card-foreground sm:p-5">{children}</div>
    </section>
  );
}

function MemberEmptyState({ icon: Icon, title, description, className = '' }) {
  return (
    <div className={`grid min-h-48 place-items-center rounded-xl border border-dashed border-border bg-muted/20 px-5 py-8 text-center ${className}`}>
      <div className="flex max-w-sm flex-col items-center">
        <span className="mb-3 grid size-12 place-items-center rounded-xl bg-heroes-light text-heroes-green">
          <Icon size={22} aria-hidden="true" />
        </span>
        <h4 className="text-sm font-semibold text-card-foreground">{title}</h4>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function MemberKpiCard({ label, value, detail, cta, icon: Icon, to, onClick }) {
  const cardClasses =
    'group flex h-full w-full flex-col justify-between rounded-xl border border-gray-200 bg-linear-to-t from-white to-gray-50 p-5 text-left shadow-sm transition hover:border-emerald-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green';

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
        {Icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-heroes-light text-heroes-green">
            <Icon size={15} aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="truncate text-xl font-semibold tracking-tight text-gray-900">{value}</p>
        <p className="mt-1 text-xs leading-5 text-gray-500">{detail}</p>
      </div>
      {cta && (
        <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-heroes-green group-hover:underline">
          {cta}
          <ArrowRight size={13} aria-hidden="true" />
        </span>
      )}
    </>
  );

  if (to) {
    return <Link to={to} className={cardClasses}>{body}</Link>;
  }
  if (onClick) {
    return <button type="button" onClick={onClick} className={`${cardClasses} cursor-pointer`}>{body}</button>;
  }
  return <article className={cardClasses}>{body}</article>;
}

export default function MemberDashboard({d,refresh}) {
  const [detail,setDetail] = useState('');
  function open(name) { setDetail(name); requestAnimationFrame(()=>document.getElementById('member-detail')?.focus()); }
  if (d.guest) return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <GuestMembershipJourney d={d} refresh={refresh}/>
      {d.attendance && (
        <MemberPanel title="My Visits" subtitle="Recorded church attendance" icon={CalendarDays}>
          <p className="text-2xl font-semibold tabular-nums text-card-foreground">
            {d.attendance.total_visits} {d.attendance.total_visits === 1 ? 'visit' : 'visits'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {d.attendance.latest
              ? `Latest · ${d.attendance.latest.service} (${date(d.attendance.latest.started_at, d.timezone)})`
              : 'No linked visits recorded yet. Check in using the Sunday QR code while signed in.'}
          </p>
        </MemberPanel>
      )}
      <AccountLinks d={d} refresh={refresh}/>
    </div>
  );

  const ministryNames = (d.ministries || []).map((m) => m.name);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MemberKpiCard
          label="My Digital ID"
          icon={QrCode}
          value={d.digital_id ? 'Ready for Sunday' : 'Not issued yet'}
          detail={d.digital_id ? 'Quick QR pass for Sunday check-in' : 'Contact the attendance team'}
          cta={d.digital_id ? 'Open QR Pass' : null}
          to={d.digital_id ? '/church-id' : null}
        />
        <MemberKpiCard
          label="Sunday Attendance"
          icon={CalendarDays}
          value={d.latest ? date(d.latest.started_at, d.timezone) : 'No recent check-in'}
          detail={d.latest ? d.latest.service : 'Bring your Digital ID this Sunday'}
          cta="View attendance history"
          onClick={() => open('Attendance History')}
        />
        <MemberKpiCard
          label="My Ministries"
          icon={HandHeart}
          value={ministryNames.length ? `${ministryNames.length} ${ministryNames.length === 1 ? 'team' : 'teams'}` : 'Not serving yet'}
          detail={ministryNames.length ? ministryNames.slice(0, 2).join(', ') : 'Explore a team to serve with'}
          cta="View / Request to serve"
          to="/my-ministries"
        />
        <MemberKpiCard
          label="My Lighthouse"
          icon={UsersRound}
          value={d.groups?.length ? d.groups[0].name : 'Not assigned yet'}
          detail={d.gathering
            ? `Next · ${date(d.gathering.confirmed_gathering_at, d.timezone)}`
            : d.groups?.length ? 'Small group fellowship' : 'Ask a leader to join a group'}
          cta={d.groups?.length ? 'View group' : 'Find a group'}
          to="/my-lighthouse"
        />
      </section>

      {detail && (
        <div id="member-detail" tabIndex="-1">
          <Card variant="dashboard" icon={detail === 'My Lighthouse' ? UsersRound : CalendarDays} title={detail}>
            {detail === 'Attendance History' && <History zone={d.timezone} />}
            {detail === 'My Lighthouse' && (d.groups.length
              ? d.groups.map((g) => (
                <div key={g.id} className="space-y-1">
                  <strong className="text-base text-card-foreground">{g.name}</strong>
                  {g.description && <p className="text-sm text-muted-foreground">{g.description}</p>}
                </div>
              ))
              : <p className="text-muted-foreground">No Lighthouse assigned yet.</p>)}
            <Action variant="dashboard" onClick={() => setDetail('')}>Close</Action>
          </Card>
        </div>
      )}

      <section className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)]">
        <Card variant="dashboard" icon={Megaphone} title="Latest announcements" className="h-full min-h-[20rem]">
          {d.announcements?.length ? (
            <div className="space-y-4">
              {d.announcements.map((n) => {
                const category = announcementCategory(n);
                const relDate = relativeAnnouncementDate(n.published_at) || date(n.published_at, d.timezone);
                return (
                  <article key={n.id} className="rounded-r-xl border-l-4 border-heroes-green bg-heroes-light/40 p-4">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${category.tone}`}>
                        {category.label}
                      </span>
                      <span className="text-xs text-muted-foreground">{relDate}</span>
                    </div>
                    <h4 className="text-base font-semibold text-card-foreground">{n.title}</h4>
                    <p className="mt-1.5 text-sm leading-6 text-card-foreground">{n.body}</p>
                  </article>
                );
              })}
            </div>
          ) : (
            <MemberEmptyState
              icon={Megaphone}
              title="No announcements yet"
              description="Published church announcements for you will appear here."
            />
          )}
        </Card>

        <div className="space-y-5">
          <MemberPanel
            title="My Digital ID"
            subtitle="Official church attendance credential"
            icon={QrCode}
          >
            {d.digital_id ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Present your reusable Digital Church ID QR code to the attendance team on Sundays.
                </p>
                <Link
                  to="/church-id"
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-heroes-green px-4 py-2 text-xs font-semibold text-church-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
                >
                  <QrCode size={14} aria-hidden="true" />
                  Show My Church ID
                </Link>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Your digital ID is not available yet.</p>
            )}
          </MemberPanel>

          {d.enrolled && (
            <MemberPanel title="Membership milestones" subtitle={d.stage ? `Current step · ${d.stage}` : undefined} icon={UsersRound}>
              {d.milestones?.length ? (
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {d.milestones.map((label, index) => <li key={index}>{label}</li>)}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No milestones verified yet.</p>
              )}
            </MemberPanel>
          )}

          {d.gathering && (
            <MemberPanel title="Upcoming Lighthouse gathering" icon={CalendarClock}>
              <strong className="block text-sm text-card-foreground">{d.gathering.title}</strong>
              <p className="mt-1 text-xs text-muted-foreground">{date(d.gathering.confirmed_gathering_at, d.timezone, true)}</p>
            </MemberPanel>
          )}

          {d.ministries?.length > 0 && (
            <MemberPanel title="My ministries" subtitle="Active serving participation" icon={HandHeart}>
              <ul className="divide-y divide-border">
                {d.ministries.map((m) => (
                  <li key={m.id} className="py-2 text-sm font-medium text-card-foreground first:pt-0 last:pb-0">{m.name}</li>
                ))}
              </ul>
            </MemberPanel>
          )}

          {d.missing?.length > 0 && (
            <MemberPanel title="Profile completion reminder" icon={ClipboardList} action={{ label: 'Update profile', to: '/profile' }}>
              <p className="text-sm text-muted-foreground">Details to complete · {d.missing.join(', ')}</p>
            </MemberPanel>
          )}

          <AccountLinks d={d} refresh={refresh} />
        </div>
      </section>
    </div>
  );
}
