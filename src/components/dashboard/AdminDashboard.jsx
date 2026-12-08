import { BellRing, CalendarDays, CheckCircle2, PhoneCall, UsersRound, UserRoundCheck, UserRoundPlus, Megaphone, ChevronLeft, ChevronRight, ArrowRight, Cake, Plus, ChevronDown, Copy, Download, ExternalLink, Link2, QrCode, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Action, Mutation, Status, date, useDashboardData } from './Shared';
import { PageHeader, PageShell } from '../common/PageLayout';
import { greetingFirstName } from '../../services/dashboardHelpers';
import QRCode from './qr/index.js';

function dateOnly(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
    .format(new Date(year, month - 1, day));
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
    {data.links.prev && <Action variant="dashboard" onClick={()=>setPage(page-1)}>Previous</Action>}
    {data.links.next && <Action variant="dashboard" onClick={()=>setPage(page+1)}>Next</Action>}
  </section>;
}

function DashboardEmptyState({icon: Icon, title, description, className = ''}) {
  return <div className={`grid min-h-[17rem] place-items-center rounded-xl border border-dashed border-border bg-muted/20 px-5 py-8 text-center ${className}`}>
    <div className="flex max-w-sm flex-col items-center">
      <span className="mb-3 grid size-12 place-items-center rounded-xl bg-heroes-light text-heroes-green">
        <Icon size={22} aria-hidden="true"/>
      </span>
      <h4 className="text-sm font-semibold text-card-foreground">{title}</h4>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
    </div>
  </div>;
}

function Reviews({zone}) {
  const [page,setPage] = useState(1);
  const {data,error} = useDashboardData('membership-enrollments/review-queue?page='+page);
  if (!data) return <Status error={error}/>;
  if (!data.data.length) {
    return <DashboardEmptyState
      icon={UsersRound}
      title="No applications awaiting review"
      description="Membership applications needing review will appear here."
      className="min-h-48"
    />;
  }
  return <div className="space-y-3">
    <ul className="divide-y divide-border rounded-lg border border-border">
      {data.data.map(r=><li key={r.id} className="px-3 py-3 text-sm">
        <strong>{r.applicant_name || 'Applicant name unavailable'}</strong>
        {' · Enrollment #'+r.id} · Submitted for review {date(r.referred_at,zone)}
      </li>)}
    </ul>
    <div className="flex items-center justify-center gap-3">
      {page>1 && <Action variant="dashboard" onClick={()=>setPage(page-1)}>Previous</Action>}
      {data.links.next && <Action variant="dashboard" onClick={()=>setPage(page+1)}>Next</Action>}
    </div>
  </div>;
}

function DashboardPanel({title,subtitle,icon:Icon,action,actionButton,children,className=''}) {
  return <section className={`h-full min-w-0 overflow-hidden rounded-[var(--radius)] border border-border bg-card text-card-foreground shadow-sm ${className}`}>
    <header className="flex min-h-[4.25rem] items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-heroes-light text-heroes-green"><Icon size={16} aria-hidden="true"/></span>}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-card-foreground">{title}</h3>
          {subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {(action || actionButton) && <div className="flex shrink-0 items-center gap-3">
        {actionButton && <button type="button" onClick={actionButton.onClick} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          <Plus size={14} aria-hidden="true"/>{actionButton.label}
        </button>}
        {action && <Link to={action.to} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          {action.label}<ArrowRight size={14} aria-hidden="true"/>
        </Link>}
      </div>}
    </header>
    <div>{children}</div>
  </section>;
}

function initials(name) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

function calendarKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function eventDateKey(value, timezone) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const dateParts = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
}

function DashboardCalendar({events, timezone, canManage}) {
  const [dateAnchor, setDateAnchor] = useState(() => new Date());
  const [view, setView] = useState('month');
  const monthStart = new Date(dateAnchor.getFullYear(), dateAnchor.getMonth(), 1);
  const monthEnd = new Date(dateAnchor.getFullYear(), dateAnchor.getMonth() + 1, 0);
  const firstWeekday = monthStart.getDay();
  const rows = Math.ceil((firstWeekday + monthEnd.getDate()) / 7);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(dateAnchor);
  const displayTimezone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const weekStart = new Date(dateAnchor);
  weekStart.setDate(dateAnchor.getDate() - dateAnchor.getDay());
  const weekNumber = Math.ceil((dateAnchor.getDate() + firstWeekday) / 7);
  const formatter = new Intl.DateTimeFormat(undefined, { timeZone: displayTimezone, hour: 'numeric', minute: '2-digit' });
  const groupedEvents = new Map();
  (events || []).forEach(event => {
    const key = eventDateKey(event.started_at, displayTimezone);
    groupedEvents.set(key, [...(groupedEvents.get(key) || []), event]);
  });
  const dayCount = view === 'month' ? rows * 7 : 7;
  const gridStart = view === 'month' ? new Date(dateAnchor.getFullYear(), dateAnchor.getMonth(), 1 - firstWeekday) : weekStart;
  const days = Array.from({ length: dayCount }, (_, index) => {
    const day = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    return {
      date: day,
      key: calendarKey(day.getFullYear(), day.getMonth(), day.getDate()),
      inMonth: day.getMonth() === dateAnchor.getMonth(),
      isToday: day.toDateString() === new Date().toDateString(),
    };
  });
  const moveDate = direction => setDateAnchor(value => {
    if (view === 'week') {
      const next = new Date(value);
      next.setDate(value.getDate() + direction * 7);
      return next;
    }

    const targetMonth = value.getMonth() + direction;
    const targetEnd = new Date(value.getFullYear(), targetMonth + 1, 0).getDate();
    return new Date(value.getFullYear(), targetMonth, Math.min(value.getDate(), targetEnd));
  });

  return <section className="h-full min-w-0 overflow-hidden rounded-[var(--radius)] border border-border bg-card text-card-foreground shadow-sm">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 sm:px-4 md:flex-nowrap">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 content-center justify-items-center rounded-lg border border-border text-center">
          <span className="text-[9px] font-semibold uppercase text-muted-foreground">{new Intl.DateTimeFormat(undefined, { month: 'short' }).format(dateAnchor)}</span>
          <span className="text-sm font-semibold text-card-foreground">{dateAnchor.getDate()}</span>
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-card-foreground">{monthLabel}</h3>
            <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">Week {weekNumber}</span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1 md:flex-nowrap">
        <div className="inline-flex items-center rounded-md border border-border">
          <button type="button" aria-label="Previous period" onClick={() => moveDate(-1)} className="grid size-7 place-items-center rounded-l-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            <ChevronLeft size={14} aria-hidden="true"/>
          </button>
          <button type="button" onClick={() => setDateAnchor(new Date())} className="h-7 border-x border-border px-2 text-[11px] font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            Today
          </button>
          <button type="button" aria-label="Next period" onClick={() => moveDate(1)} className="grid size-7 place-items-center rounded-r-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            <ChevronRight size={14} aria-hidden="true"/>
          </button>
        </div>
        <label className="sr-only" htmlFor="dashboard-calendar-view">Calendar view</label>
        <span className="relative">
          <select id="dashboard-calendar-view" value={view} onChange={event => setView(event.target.value)}
            className="h-7 appearance-none rounded-md border border-border bg-card pl-2 pr-6 text-[11px] font-medium text-card-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <option value="month">Month view</option>
            <option value="week">Week view</option>
          </select>
          <ChevronDown size={12} aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
        </span>
        {canManage && <Link to="/admin/attendance" className="inline-flex h-7 items-center gap-1 rounded-md bg-heroes-green px-2 text-[11px] font-semibold text-church-primary-foreground hover:opacity-90">
          <Plus size={12} aria-hidden="true"/>Add event
        </Link>}
      </div>
    </header>
    <div className="grid grid-cols-7 border-b border-border bg-muted/40">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div key={day} className="border-r border-border px-1 py-2 text-center text-[10px] font-medium text-muted-foreground last:border-r-0 sm:text-xs">{day}</div>)}
    </div>
    <div className="grid grid-cols-7 [&>*:nth-child(7n)]:border-r-0">
      {days.map(day => {
        const dayEvents = groupedEvents.get(day.key) || [];
        return <div key={day.key} className={`min-h-24 overflow-hidden border-b border-r border-border p-1.5 last:border-r-0 sm:min-h-28 sm:p-2 ${day.inMonth ? 'bg-card' : 'bg-muted/20'}`}>
          <div className="mb-1 flex justify-end">
            <span className={`grid size-6 place-items-center rounded-full text-[11px] ${day.isToday ? 'bg-primary text-primary-foreground' : day.inMonth ? 'text-card-foreground' : 'text-muted-foreground/60'}`}>
              {day.date.getDate()}
            </span>
          </div>
          <div className="space-y-1">
            {dayEvents.slice(0, 3).map(event=><div key={event.id} title={`${event.title} · ${event.venue}`}
              className="overflow-hidden rounded border border-heroes-green/20 bg-heroes-light/50 px-1.5 py-1 text-[9px] leading-tight text-heroes-dark sm:text-[10px]">
              <span className="block truncate font-medium">{event.title}</span>
              <span className="block truncate opacity-80">{formatter.format(new Date(event.started_at))}</span>
            </div>)}
            {dayEvents.length > 3 && <p className="px-1 text-[9px] text-muted-foreground">+{dayEvents.length - 3} more</p>}
          </div>
        </div>;
      })}
    </div>
  </section>;
}

function MemberRegistrationModal({onClose}) {
  const svgRef = useRef(null);
  const [showQr, setShowQr] = useState(false);
  const [notice, setNotice] = useState('');
  const link = useMemo(() => new URL('/register', window.location.origin).toString(), []);
  const qr = useMemo(() => {
    const code = new QRCode(-1, 1);
    code.addData(link);
    code.make();
    return code;
  }, [link]);
  const side = qr.getModuleCount();
  const darkModules = qr.modules
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice('Registration link copied.');
    } catch {
      setNotice('Could not copy the link. Select and copy the registration URL instead.');
    }
  }

  function downloadQr() {
    if (!svgRef.current) {
      setNotice('The registration QR code is not ready to download.');
      return;
    }
    const svg = new XMLSerializer().serializeToString(svgRef.current);
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'member-registration-qr.svg';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="member-registration-title">
    <section className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl sm:p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link2 size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true"/>
          <div>
            <h2 id="member-registration-title" className="text-base font-semibold">Member Registration Link</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Share this link with members to let them register for your church.</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close member registration link" className="rounded-md p-1.5 text-muted-foreground hover:bg-accent">
          <X size={18} aria-hidden="true"/>
        </button>
      </header>

      <div className="mt-4 flex gap-2">
        <label htmlFor="member-registration-link" className="sr-only">Registration link</label>
        <input id="member-registration-link" value={link} readOnly onFocus={event=>event.target.select()}
          className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-xs text-foreground"/>
        <button type="button" onClick={()=>void copyLink()} aria-label="Copy registration link"
          className="grid size-10 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-accent">
          <Copy size={16} aria-hidden="true"/>
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={()=>setShowQr(value=>!value)}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border px-2 text-xs font-medium hover:bg-accent">
          <QrCode size={15} aria-hidden="true"/>{showQr ? 'Hide QR Code' : 'Show QR Code'}
        </button>
        <a href={link} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border px-2 text-xs font-medium hover:bg-accent">
          <ExternalLink size={15} aria-hidden="true"/>Open Link
        </a>
      </div>

      {showQr && <div className="mt-3 rounded-lg bg-white p-4 text-center">
        <div className="mx-auto max-w-[200px]">
          <svg ref={svgRef} role="img" aria-label="QR code for member registration" viewBox={[-4, -4, side + 8, side + 8].join(' ')} className="block h-auto w-full" shapeRendering="crispEdges">
            <rect x="-4" y="-4" width={side + 8} height={side + 8} fill="white"/>
            <path d={darkModules} fill="#111827"/>
          </svg>
        </div>
        <button type="button" onClick={downloadQr} className="mt-3 inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-accent">
          <Download size={14} aria-hidden="true"/>Download QR Code
        </button>
      </div>}

      {notice && <p className={`mt-2 text-xs ${notice.startsWith('Could not') || notice.startsWith('The registration') ? 'text-red-700' : 'text-emerald-700'}`} role="status">{notice}</p>}
      <div className="mt-3 rounded-lg bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">
        <strong className="text-card-foreground">Tip:</strong> Share this link via SMS, email, or display the QR code at your church for easy member registration.
      </div>
    </section>
  </div>;
}

function AdminKpiCard({ label, value, detail, to, delay = 0 }) {
  const classes =
    'dashboard-animated-card group flex flex-col justify-between rounded-xl border border-gray-200 bg-linear-to-t from-white to-gray-50 p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green';

  const content = (
    <>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-4 text-3xl font-semibold tabular-nums tracking-tight text-gray-900">{value}</p>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-gray-500">
        <span className="truncate">{detail}</span>
        {to && (
          <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-heroes-green group-hover:underline">
            View <ArrowRight size={12} aria-hidden="true" />
          </span>
        )}
      </div>
    </>
  );

  if (to) {
    return <Link to={to} className={classes} style={{ animationDelay: `${delay}ms` }}>{content}</Link>;
  }
  return <article className={classes} style={{ animationDelay: `${delay}ms` }}>{content}</article>;
}

function CompactAgendaPanel({ events, timezone, canManage, onOpenFullCalendar }) {
  const displayTimezone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timeFmt = new Intl.DateTimeFormat(undefined, { timeZone: displayTimezone, hour: 'numeric', minute: '2-digit' });
  const dayFmt = new Intl.DateTimeFormat(undefined, { timeZone: displayTimezone, weekday: 'short', month: 'short', day: 'numeric' });
  const upcoming = (events || []).slice(0, 5);

  return (
    <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-card text-card-foreground shadow-sm">
      <header className="flex min-h-[4.25rem] flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-heroes-light text-heroes-green">
            <CalendarDays size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-card-foreground">Upcoming this week</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">Church services &amp; scheduled events</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenFullCalendar}
            className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-card-foreground hover:bg-muted/40"
          >
            Full calendar
          </button>
          {canManage && (
            <Link
              to="/admin/attendance"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-heroes-green px-2.5 text-xs font-semibold text-church-primary-foreground hover:opacity-90"
            >
              <Plus size={13} aria-hidden="true" />Add event
            </Link>
          )}
        </div>
      </header>
      <div className="flex-1 divide-y divide-border">
        {upcoming.length ? upcoming.map((ev) => (
          <div key={ev.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <strong className="block truncate text-sm text-card-foreground">{ev.title}</strong>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {dayFmt.format(new Date(ev.started_at))} · {timeFmt.format(new Date(ev.started_at))}
                {ev.venue ? ` · ${ev.venue}` : ''}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-heroes-light px-2.5 py-0.5 text-[10px] font-semibold text-heroes-dark">
              Scheduled
            </span>
          </div>
        )) : (
          <div className="grid min-h-48 place-items-center px-5 py-8 text-center">
            <div className="max-w-xs space-y-2">
              <p className="text-sm font-semibold text-card-foreground">No upcoming events scheduled</p>
              <p className="text-xs text-muted-foreground">Create an attendance session or recurring service to populate the church agenda.</p>
              {canManage && (
                <Link
                  to="/admin/attendance"
                  className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-heroes-green px-3.5 text-xs font-semibold text-church-primary-foreground hover:opacity-90"
                >
                  <Plus size={14} aria-hidden="true" />Schedule event
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function AdminDashboard({d,refresh,currentUser}) {
  const [panel,setPanel] = useState('');
  const [confirm,setConfirm] = useState(null);
  const [showMemberRegistration,setShowMemberRegistration] = useState(false);
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const show = name => setPanel(name===panel?'':name);
  const firstName = greetingFirstName(currentUser);
  const permissions = Array.isArray(currentUser?.effectivePermissions) ? currentUser.effectivePermissions : [];
  const canCreateMember = permissions.includes('members.create');
  const statuses = d.statuses || [];
  const totalMembers = statuses.reduce((total,status)=>total+Number(status.count || 0),0);
  const attendanceTotal = d.sunday?.reduce((total,session)=>total+Number(session.check_ins || 0),0);
  const recentSunday = d.sunday ? [...d.sunday].reverse() : [];
  const maxSundayCheckIns = Math.max(1, ...recentSunday.slice(0, 5).map((s) => Number(s.check_ins || 0)));

  const followUpsDueCount = d.follow?.eligible ?? d.follow?.open ?? null;
  const triageItems = [
    ...(d.follow && (d.follow.open > 0 || d.follow.first_contact > 0 || (d.follow.eligible ?? 0) > 0) ? [{
      key: 'follow-ups',
      label: 'Pastoral follow-ups needing attention',
      detail: `${d.follow.open} open · ${d.follow.first_contact} awaiting first contact${d.follow.eligible ? ` · ${d.follow.eligible} due` : ''}`,
      count: d.follow.eligible || d.follow.open,
      to: '/admin/members',
      tone: 'bg-amber-100 text-amber-900',
    }] : []),
    ...((d.account_count ?? 0) > 0 ? [{
      key: 'accounts',
      label: 'Guest accounts awaiting activation or link approval',
      detail: `${d.account_count} pending staff confirmation`,
      count: d.account_count,
      to: '/admin/members',
      tone: 'bg-sky-100 text-sky-900',
    }] : []),
    ...((d.reviews ?? 0) > 0 ? [{
      key: 'reviews',
      label: 'Membership applications awaiting final review',
      detail: `${d.reviews} referred for leadership decision`,
      count: d.reviews,
      to: '/admin/members',
      tone: 'bg-emerald-100 text-emerald-900',
    }] : []),
  ];

  return <PageShell className="admin-dashboard text-foreground [overflow-wrap:anywhere]">
    <PageHeader
      title={`Welcome back, ${firstName}`}
      description="Pastoral priorities and church activity at a glance."
    />

    <section className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminKpiCard
          label="Follow-ups due"
          value={followUpsDueCount != null ? Number(followUpsDueCount).toLocaleString() : '—'}
          detail={followUpsDueCount != null ? 'Members needing pastoral contact' : 'Not available for your role'}
          to={d.directory || d.follow ? '/admin/members' : null}
          delay={0}
        />
        <AdminKpiCard
          label="Active members"
          value={d.total_members != null ? Number(d.total_members).toLocaleString() : (d.statuses ? totalMembers.toLocaleString() : '—')}
          detail="Active members"
          to={d.directory ? '/admin/members' : null}
          delay={60}
        />
        <AdminKpiCard
          label="Active guests"
          value={d.total_guests != null ? Number(d.total_guests).toLocaleString() : '—'}
          detail="Active guests"
          to={d.register || d.newcomers != null ? '/admin/members' : null}
          delay={120}
        />
        <AdminKpiCard
          label="Pending serving requests"
          value={d.total_serving_requests != null ? Number(d.total_serving_requests).toLocaleString() : '—'}
          detail={d.total_serving_requests != null ? 'Pending serving requests' : 'Not available for your role'}
          to={currentUser?.modules?.ministries ? '/admin/ministries' : null}
          delay={180}
        />
      </div>
    </section>

    <DashboardPanel
      title="Needs attention"
      subtitle="Top items requiring staff or pastoral action"
      icon={BellRing}
    >
      {triageItems.length ? (
        <ul className="divide-y divide-border">
          {triageItems.map((item) => (
            <li key={item.key}>
              <Link
                to={item.to}
                className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-muted/30 sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-card-foreground">{item.label}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.detail}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${item.tone}`}>
                    {item.count}
                  </span>
                  <ArrowRight size={14} aria-hidden="true" className="text-muted-foreground" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-center gap-3 px-5 py-4 text-sm text-emerald-800">
          <CheckCircle2 size={18} aria-hidden="true" className="shrink-0 text-emerald-600" />
          <span>All caught up — no pending follow-ups, guest approvals, or membership reviews right now.</span>
        </div>
      )}
    </DashboardPanel>

    <section className="grid items-stretch gap-4 lg:grid-cols-2">
      <DashboardPanel title="Attendance" subtitle="Recent Sunday service attendance" icon={UsersRound}
        action={d.manage_attendance ? {label:'View all',to:'/admin/attendance'} : null}>
        <div className="grid grid-cols-2 divide-x divide-border border-b border-border">
          <div className="px-4 py-4 sm:px-5">
            <p className="text-xs font-medium text-muted-foreground">Sunday services</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-card-foreground">{d.sunday ? d.sunday.length : '—'}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{recentSunday[0] ? date(recentSunday[0].started_at,d.timezone) : d.sunday ? 'No sessions yet' : 'Not available'}</p>
          </div>
          <div className="px-4 py-4 sm:px-5">
            <p className="text-xs font-medium text-muted-foreground">Verified check-ins</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-card-foreground">{attendanceTotal != null ? attendanceTotal.toLocaleString() : '—'}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{recentSunday[0] ? date(recentSunday[0].started_at,d.timezone) : d.sunday ? 'No check-ins yet' : 'Not available'}</p>
          </div>
        </div>
        <div className="divide-y divide-border">
          {recentSunday.length ? recentSunday.slice(0, 4).map(session=><div key={session.id} className="space-y-1.5 px-4 py-3 sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <strong className="block truncate text-sm text-card-foreground">{session.title}</strong>
                <span className="text-xs text-muted-foreground">{date(session.started_at,d.timezone)}</span>
              </div>
              <span className="text-sm font-semibold tabular-nums text-card-foreground">{session.check_ins}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-heroes-green" style={{ width: `${(Number(session.check_ins || 0) / maxSundayCheckIns) * 100}%` }} />
            </div>
          </div>) : <div className="grid min-h-40 place-items-center px-5 py-6 text-center">
            <div className="space-y-2">
              <p className="text-sm font-medium text-card-foreground">
                {d.sunday ? 'No Sunday sessions recorded yet' : 'Attendance reporting is not available for your role.'}
              </p>
              {d.sunday && d.manage_attendance && (
                <Link
                  to="/admin/attendance"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-heroes-green px-3.5 text-xs font-semibold text-church-primary-foreground hover:opacity-90"
                >
                  <Plus size={14} aria-hidden="true" />Start Check-In Session
                </Link>
              )}
            </div>
          </div>}
        </div>
      </DashboardPanel>
      <CompactAgendaPanel
        events={d.upcoming_events}
        timezone={d.timezone}
        canManage={d.manage_attendance}
        onOpenFullCalendar={() => setShowFullCalendar(true)}
      />
    </section>

    <section className="grid items-start gap-4 md:grid-cols-2">
      <DashboardPanel title="Recent newcomers" subtitle="New visitors to follow up with" icon={UserRoundPlus}
        action={d.newcomers != null ? {label:'View all',to:'/admin/members'} : null}>
        {d.newcomers == null ? <p className="p-5 text-sm text-muted-foreground">Visitor access is required to view newcomer names.</p>
          : d.newcomers.length ? <div className="divide-y divide-border">{d.newcomers.map(visitor=><div key={visitor.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-heroes-light text-xs font-semibold text-heroes-green">{initials(visitor.name)}</span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-sm text-card-foreground">{visitor.name || 'Name unavailable'}</strong>
              <span className="text-xs text-muted-foreground">{date(visitor.registered_at,d.timezone)}</span>
            </div>
            <span className="rounded-full bg-heroes-light px-2.5 py-1 text-[10px] font-semibold text-heroes-dark">Newcomer</span>
          </div>)}</div> : <div className="m-4 grid min-h-52 place-items-center rounded-xl border border-dashed border-border bg-muted/20 px-5 py-6 text-center">
            <div className="flex flex-col items-center">
              <span aria-hidden="true" className="mb-3 flex -space-x-2">
                {[0,1,2].map(item=><span key={item} className="grid size-10 place-items-center rounded-full border-2 border-card bg-heroes-light text-heroes-green">
                  <UsersRound size={17}/>
                </span>)}
              </span>
              <h4 className="text-sm font-semibold text-card-foreground">No newcomers yet</h4>
              <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">New visitors will appear here after they register with your church.</p>
              {canCreateMember && <button type="button" onClick={()=>setShowMemberRegistration(true)} className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-lg bg-heroes-green px-3 text-xs font-semibold text-church-primary-foreground hover:opacity-90">
                <Plus size={14} aria-hidden="true"/>Add member
              </button>}
            </div>
          </div>}
      </DashboardPanel>
      <DashboardPanel title="Birthdays this week" icon={Cake}
        subtitle={d.birthdays == null ? 'Birthday information is not available for your role.' : `${d.birthdays.length} ${d.birthdays.length === 1 ? 'birthday' : 'birthdays'} to celebrate`}>
        {d.birthdays == null ? <p className="p-5 text-sm text-muted-foreground">Member directory access is required to view birthdays.</p>
          : d.birthdays.length ? <div className="divide-y divide-border">{d.birthdays.map(member=><div key={member.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <strong className="text-sm text-card-foreground">{member.name || 'Name unavailable'}</strong>
            <span className="text-xs text-muted-foreground">{dateOnly(member.next_birthday)}</span>
          </div>)}</div> : <DashboardEmptyState
           icon={Cake}
           title="No birthdays this week"
           description="Upcoming member birthdays will appear here."
          />}
      </DashboardPanel>
    </section>

    <section className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)]">
      <Card variant="dashboard" icon={Megaphone} title="Latest announcements" className="h-full min-h-[22rem]">
        {d.announcements?.length ? <div className="space-y-5">
          {d.announcements.map(announcement=><article key={announcement.id} className="rounded-r-lg border-l-4 border-heroes-green bg-heroes-light/40 p-4">
            <h4 className="text-lg font-semibold text-card-foreground">{announcement.title}</h4>
            <p className="my-2 text-sm text-muted-foreground">{date(announcement.published_at,d.timezone)}</p>
            <p className="text-base leading-7 text-card-foreground">{announcement.body}</p>
          </article>)}
        </div> : <DashboardEmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Published church announcements will appear here when they are available."
        />}
      </Card>

      <Card variant="dashboard" icon={UsersRound} title="Membership review" className="h-full min-h-[22rem]">
        {d.reviews == null ? <DashboardEmptyState
          icon={UsersRound}
          title="Membership review unavailable"
          description="Membership review access is not available for your role."
        /> : panel === 'reviews' ? <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p><strong className="text-2xl tabular-nums text-foreground">{d.reviews}</strong> awaiting final review</p>
            <Action variant="dashboard" onClick={()=>show('reviews')}>Close queue</Action>
          </div>
          <Reviews zone={d.timezone}/>
        </div> : d.reviews > 0 ? <div className="flex min-h-[17rem] flex-col justify-between gap-5">
          <div>
            <p><strong className="text-3xl tabular-nums text-foreground">{d.reviews}</strong></p>
            <p className="mt-1 text-sm text-muted-foreground">Applications awaiting final review</p>
            <Action variant="dashboard" onClick={()=>show('reviews')}>Review applications</Action>
          </div>
          <p className="border-t border-border pt-3 text-xs text-muted-foreground">
            {d.approved_this_month ?? 0} recorded final approvals this month.
          </p>
        </div> : <DashboardEmptyState
          icon={UsersRound}
          title="No applications awaiting review"
          description="Membership applications needing review will appear here."
        />}
      </Card>
    </section>

    <section className={`grid items-start gap-4 ${d.accounts ? 'lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)]' : ''}`}>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {d.follow && <Card variant="dashboard" icon={PhoneCall} title="Attendance follow-ups">
          <div className="flex flex-wrap gap-2"><Action variant="dashboard" onClick={()=>show('open')}>{d.follow.open} open cases</Action><Action variant="dashboard" onClick={()=>show('first_contact')}>{d.follow.first_contact} awaiting first contact</Action></div>
          {['open','first_contact'].includes(panel) && <FollowUpQueue key={panel} queue={panel}/>}
          {d.follow.eligible != null && <p>{d.follow.eligible} eligible for a new follow-up</p>}
          {d.follow.items.map(r=><div key={r.id} className="border-t border-border pt-3"><strong>{r.name}</strong> · {r.status.replaceAll('_',' ')}
            <p className="mt-1 text-xs text-muted-foreground">Last attendance · {date(r.last,d.timezone)} · {r.assigned || 'Unassigned'}</p></div>)}
          {d.directory && <Link className="inline-block pt-1 font-semibold text-primary underline" to="/admin/members">Open member management</Link>}
        </Card>}

      </div>

      {d.accounts && <aside className="grid items-start gap-4">
        <Card variant="dashboard" icon={UserRoundCheck} title="Visitor account actions">
          <p>{d.account_count} requiring staff action</p>
          {d.accounts.map(a=><div key={a.id} className="border-t border-border pt-3"><strong>{a.name || 'Visitor #'+a.visitor}</strong><p className="mt-1">{a.purpose==='link'?'Account holder confirmed the link.':'Activation code needs renewal.'}</p>
            {confirm!==a.id ? <Action variant="dashboard" onClick={()=>setConfirm(a.id)}>{a.purpose==='link'?'Review link approval':'Send activation code'}</Action> :
            <><Mutation label={a.purpose==='link'?'Approve confirmed link':'Send activation code'} path={'visitors/'+a.visitor+'/account/'+(a.purpose==='link'?'operations/'+a.id+'/approve':'resend')} after={()=>{setConfirm(null);refresh();}}/>
              <Action variant="dashboard" onClick={()=>setConfirm(null)}>Cancel</Action></>}</div>)}
        </Card>
      </aside>}
    </section>
    {showMemberRegistration && <MemberRegistrationModal onClose={()=>setShowMemberRegistration(false)}/>}
    {showFullCalendar && (
      <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Full church calendar">
        <div className="w-full max-w-4xl space-y-3 rounded-2xl bg-white p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Church Calendar</h2>
            <button type="button" onClick={() => setShowFullCalendar(false)} aria-label="Close calendar" className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100">
              <X size={18} />
            </button>
          </div>
          <DashboardCalendar events={d.upcoming_events} timezone={d.timezone} canManage={d.manage_attendance} />
        </div>
      </div>
    )}
  </PageShell>;
}
