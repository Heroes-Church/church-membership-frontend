import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  CalendarCheck,
  Download,
  HandHeart,
  PhoneCall,
  Printer,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import {
  MetricCard,
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import {
  getAttendanceReport,
  getFollowUpReport,
  getMembershipReport,
  getMinistriesReport,
} from '../services/reportsApi';
import {
  buildCsv,
  funnelConversionRates,
  manilaToday,
  reportDateRange,
} from '../services/reportsUtils';
import { followUpPermissions } from '../services/followUpApi';
import { enrollmentPermissions } from '../services/membershipEnrollmentApi';

const presets = [
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'ytd', label: 'Year to date' },
  { id: '1y', label: 'Last 12 months' },
];

function downloadCsvFile(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function Panel({ title, subtitle, children, className = '' }) {
  return (
    <PageCard className={`p-0 overflow-hidden ${className}`}>
      <header className="border-b border-gray-200 px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
      </header>
      <div className="p-5">{children}</div>
    </PageCard>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-6 text-center text-sm text-gray-500">
      {message}
    </div>
  );
}

function AttendanceTrendChart({ trend }) {
  if (!trend?.length) {
    return <EmptyChart message="No attendance sessions recorded in this date range." />;
  }

  const width = 680;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 32, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const series = [
    { key: 'english_sunday', label: 'English Sunday', color: '#059669' },
    { key: 'tagalog_sunday', label: 'Tagalog Sunday', color: '#0284c7' },
    { key: 'events', label: 'Events', color: '#d97706' },
  ];

  const maxVal = Math.max(
    4,
    ...trend.flatMap((pt) => series.map((s) => Number(pt[s.key] || 0))),
  );
  const xFor = (idx) => (trend.length === 1 ? pad.left + plotW / 2 : pad.left + (idx / (trend.length - 1)) * plotW);
  const yFor = (val) => pad.top + plotH - (val / maxVal) * plotH;
  const labelStep = Math.max(1, Math.ceil(trend.length / 7));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4 text-xs text-gray-600">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[460px]" role="img" aria-label="Attendance trend by service type">
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
            const y = pad.top + plotH - tick * plotH;
            const val = Math.round(maxVal * tick);
            return (
              <g key={tick}>
                <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#e5e7eb" strokeDasharray="3 3" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#6b7280">{val}</text>
              </g>
            );
          })}
          {series.map((s) => {
            const points = trend.map((pt, i) => `${xFor(i)},${yFor(Number(pt[s.key] || 0))}`).join(' ');
            return (
              <g key={s.key}>
                {trend.length > 1 && (
                  <polyline fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={points} />
                )}
                {trend.map((pt, i) => (
                  <circle key={pt.date} cx={xFor(i)} cy={yFor(Number(pt[s.key] || 0))} r="3.5" fill={s.color}>
                    <title>{`${pt.label} · ${s.label}: ${pt[s.key]}`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
          {trend.map((pt, i) => (i % labelStep === 0 || i === trend.length - 1 ? (
            <text key={pt.date} x={xFor(i)} y={height - 8} textAnchor="middle" fontSize="10" fill="#6b7280">
              {pt.label}
            </text>
          ) : null))}
        </svg>
      </div>
    </div>
  );
}

function AttendeeMixChart({ trend }) {
  if (!trend?.length) {
    return <EmptyChart message="No attendee mix data available for this range." />;
  }

  const maxTotal = Math.max(1, ...trend.map((pt) => Number(pt.total || 0)));
  const legend = [
    { key: 'members', label: 'Members', color: 'bg-emerald-600' },
    { key: 'visitors', label: 'Linked Visitors', color: 'bg-sky-500' },
    { key: 'unlinked_guests', label: 'Walk-in Guests', color: 'bg-amber-400' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-xs text-gray-600">
        {legend.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${item.color}`} />
            {item.label}
          </span>
        ))}
      </div>
      <div className="space-y-2.5">
        {trend.slice(-10).map((pt) => {
          const total = Number(pt.total || 0);
          const pct = (val) => (maxTotal > 0 ? `${(Number(val || 0) / maxTotal) * 100}%` : '0%');
          return (
            <div key={pt.date} className="grid grid-cols-[5.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-xs">
              <span className="truncate font-medium text-gray-600">{pt.label}</span>
              <div className="flex h-5 overflow-hidden rounded-md bg-gray-100" title={`Members: ${pt.members}, Visitors: ${pt.visitors}, Walk-ins: ${pt.unlinked_guests}`}>
                <span className="bg-emerald-600" style={{ width: pct(pt.members) }} />
                <span className="bg-sky-500" style={{ width: pct(pt.visitors) }} />
                <span className="bg-amber-400" style={{ width: pct(pt.unlinked_guests) }} />
              </div>
              <span className="text-right font-semibold tabular-nums text-gray-800">{total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HorizontalBars({ items, barColor = 'bg-heroes-green', emptyMessage = 'No data available.' }) {
  const total = (items || []).reduce((sum, item) => sum + Number(item.count || 0), 0);
  const maxVal = Math.max(1, ...(items || []).map((item) => Number(item.count || 0)));
  if (!items?.length || total === 0) {
    return <EmptyChart message={emptyMessage} />;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const count = Number(item.count || 0);
        const share = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={item.key || item.code || item.stage_id || item.label} className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-gray-700">{item.label || item.name}</span>
              <span className="tabular-nums text-gray-600">
                <strong className="text-gray-900">{count}</strong> ({share}%)
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${(count / maxVal) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MonthlyGrowthChart({ months }) {
  if (!months?.length) {
    return <EmptyChart message="No monthly membership changes in this range." />;
  }
  const maxVal = Math.max(1, ...months.flatMap((m) => [Number(m.joined || 0), Number(m.archived || 0)]));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-xs text-gray-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />Joined</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />Deactivated</span>
      </div>
      <div className="space-y-2.5">
        {months.slice(-12).map((m) => (
          <div key={m.month} className="grid grid-cols-[5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-xs">
            <span className="truncate font-medium text-gray-600">{m.label}</span>
            <div className="space-y-1">
              <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(m.joined / maxVal) * 100}%` }} />
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-rose-400" style={{ width: `${(m.archived / maxVal) * 100}%` }} />
              </div>
            </div>
            <span className="text-right tabular-nums text-gray-600">
              <span className="font-semibold text-emerald-700">+{m.joined}</span> / <span className="text-rose-600">-{m.archived}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReportsAnalytics() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const permissions = useMemo(
    () => (Array.isArray(currentUser?.effectivePermissions) ? currentUser.effectivePermissions : []),
    [currentUser],
  );
  const canViewAttendance = permissions.includes('attendance.reports.view');
  const canViewMembership = permissions.includes('members.view') || permissions.includes(enrollmentPermissions.view);
  const canViewFollowUp = permissions.includes(followUpPermissions.status) || permissions.includes(followUpPermissions.details);
  const canViewMinistries = permissions.includes('ministries.view') || permissions.includes('members.view');

  const availableTabs = useMemo(() => [
    ...(canViewAttendance ? [{ id: 'attendance', label: 'Attendance', icon: CalendarCheck }] : []),
    ...(canViewMembership ? [{ id: 'membership', label: 'Membership & Funnel', icon: UsersRound }] : []),
    ...(canViewFollowUp ? [{ id: 'follow-up', label: 'Follow-Up & Care', icon: PhoneCall }] : []),
    ...(canViewMinistries ? [{ id: 'ministries', label: 'Ministries & Lighthouses', icon: HandHeart }] : []),
  ], [canViewAttendance, canViewMembership, canViewFollowUp, canViewMinistries]);

  const [selectedTab, setSelectedTab] = useState('attendance');
  const activeTab = availableTabs.some((t) => t.id === selectedTab) ? selectedTab : (availableTabs[0]?.id ?? null);

  const [preset, setPreset] = useState('30d');
  const [range, setRange] = useState(() => reportDateRange('30d'));
  const [sessionType, setSessionType] = useState('all');
  const [attendanceMode, setAttendanceMode] = useState('all');

  const [attendanceState, setAttendanceState] = useState({ key: '', data: null, error: '' });
  const [membershipState, setMembershipState] = useState({ key: '', data: null, error: '' });
  const [followUpState, setFollowUpState] = useState({ key: '', data: null, error: '' });
  const [ministriesState, setMinistriesState] = useState({ key: '', data: null, error: '' });
  const [exporting, setExporting] = useState(false);

  const today = manilaToday();
  const attKey = `${range.from}|${range.to}|${sessionType}|${attendanceMode}`;
  const rangeKey = `${range.from}|${range.to}`;

  useEffect(() => {
    if (activeTab !== 'attendance' || !canViewAttendance) return;
    let active = true;
    getAttendanceReport({ from: range.from, to: range.to, sessionType, attendanceMode })
      .then((data) => { if (active) setAttendanceState({ key: attKey, data, error: '' }); })
      .catch((err) => { if (active) setAttendanceState({ key: attKey, data: null, error: err?.message || 'Unable to load attendance report.' }); });
    return () => { active = false; };
  }, [activeTab, canViewAttendance, attKey, range.from, range.to, sessionType, attendanceMode]);

  useEffect(() => {
    if (activeTab !== 'membership' || !canViewMembership) return;
    let active = true;
    getMembershipReport({ from: range.from, to: range.to })
      .then((data) => { if (active) setMembershipState({ key: rangeKey, data, error: '' }); })
      .catch((err) => { if (active) setMembershipState({ key: rangeKey, data: null, error: err?.message || 'Unable to load membership report.' }); });
    return () => { active = false; };
  }, [activeTab, canViewMembership, rangeKey, range.from, range.to]);

  useEffect(() => {
    if (activeTab !== 'follow-up' || !canViewFollowUp) return;
    let active = true;
    getFollowUpReport({ from: range.from, to: range.to })
      .then((data) => { if (active) setFollowUpState({ key: rangeKey, data, error: '' }); })
      .catch((err) => { if (active) setFollowUpState({ key: rangeKey, data: null, error: err?.message || 'Unable to load follow-up report.' }); });
    return () => { active = false; };
  }, [activeTab, canViewFollowUp, rangeKey, range.from, range.to]);

  useEffect(() => {
    if (activeTab !== 'ministries' || !canViewMinistries) return;
    let active = true;
    getMinistriesReport({ from: range.from, to: range.to })
      .then((data) => { if (active) setMinistriesState({ key: rangeKey, data, error: '' }); })
      .catch((err) => { if (active) setMinistriesState({ key: rangeKey, data: null, error: err?.message || 'Unable to load ministries report.' }); });
    return () => { active = false; };
  }, [activeTab, canViewMinistries, rangeKey, range.from, range.to]);

  const attLoading = attendanceState.key !== attKey;
  const memLoading = membershipState.key !== rangeKey;
  const fuLoading = followUpState.key !== rangeKey;
  const minLoading = ministriesState.key !== rangeKey;

  function applyPreset(nextPreset) {
    setPreset(nextPreset);
    setRange(reportDateRange(nextPreset));
  }

  async function handleExportCsv() {
    if (exporting) return;
    setExporting(true);
    try {
      if (activeTab === 'attendance' && attendanceState.data) {
        await getAttendanceReport({ from: range.from, to: range.to, sessionType, attendanceMode, exportAudit: true });
        const headers = ['Session', 'Date', 'Type', 'Congregation', 'Total', 'Members', 'Linked Visitors', 'Walk-in Guests', 'In Person', 'Online'];
        const rows = (attendanceState.data.sessions || []).map((s) => [
          s.title, s.started_at, s.session_type, s.congregation || '', s.total, s.members, s.visitors, s.unlinked_guests, s.in_person, s.online,
        ]);
        downloadCsvFile(`attendance-report-${range.from}-to-${range.to}.csv`, buildCsv(headers, rows));
      } else if (activeTab === 'membership' && membershipState.data) {
        await getMembershipReport({ from: range.from, to: range.to, exportAudit: true });
        const headers = ['Funnel Step', 'Count', 'Step Conversion %', 'Overall Conversion %'];
        const steps = funnelConversionRates(membershipState.data.funnel);
        const rows = steps.map((s) => [s.label, s.count, s.stepRate ?? '', s.overallRate ?? '']);
        downloadCsvFile(`membership-report-${range.from}-to-${range.to}.csv`, buildCsv(headers, rows));
      } else if (activeTab === 'follow-up' && followUpState.data) {
        await getFollowUpReport({ from: range.from, to: range.to, exportAudit: true });
        const headers = ['Channel', 'Attempts', 'Contacted', 'Contact Rate %'];
        const rows = (followUpState.data.channel_effectiveness || []).map((c) => [c.label, c.attempts, c.contacted, c.contact_rate]);
        downloadCsvFile(`follow-up-report-${range.from}-to-${range.to}.csv`, buildCsv(headers, rows));
      } else if (activeTab === 'ministries' && ministriesState.data) {
        await getMinistriesReport({ from: range.from, to: range.to, exportAudit: true });
        const headers = ['Ministry', 'Active Volunteers', 'Joined in Period', 'Pending Interests'];
        const rows = (ministriesState.data.ministries || []).map((m) => [m.name, m.active_volunteers, m.joined_in_period, m.pending_interests]);
        downloadCsvFile(`ministries-report-${range.from}-to-${range.to}.csv`, buildCsv(headers, rows));
      }
    } finally {
      setExporting(false);
    }
  }

  if (isLoadingCurrentUser) return <PageSkeleton label="Loading reports and analytics" variant="dashboard" />;
  if (!currentUser) {
    return <PageShell><PageError><Link className="font-semibold underline" to="/">Sign in</Link> to view reports.</PageError></PageShell>;
  }
  if (!availableTabs.length) {
    return <PageShell><PageError>Your account does not have permission to view church reports.</PageError></PageShell>;
  }

  const att = attendanceState.data;
  const mem = membershipState.data;
  const fu = followUpState.data;
  const min = ministriesState.data;
  const funnelSteps = funnelConversionRates(mem?.funnel);
  const canExportCurrent =
    (activeTab === 'attendance' && Boolean(att)) ||
    (activeTab === 'membership' && Boolean(mem)) ||
    (activeTab === 'follow-up' && Boolean(fu)) ||
    (activeTab === 'ministries' && Boolean(min));

  return (
    <PageShell className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description={`Aggregated church insights for ${range.from} to ${range.to} (Asia/Manila).`}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting || !canExportCurrent}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <Download size={15} aria-hidden="true" />
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Printer size={15} aria-hidden="true" />
              Print
            </button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Report sections">
          {availableTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setSelectedTab(id)}
              className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition ${
                activeTab === id ? 'bg-heroes-green text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                preset === p.id ? 'bg-emerald-700 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {p.label}
            </button>
          ))}
          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="date"
              aria-label="Start date"
              max={range.to}
              value={range.from}
              onChange={(e) => { setPreset('custom'); setRange((r) => ({ ...r, from: e.target.value })); }}
              className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              aria-label="End date"
              min={range.from}
              max={today}
              value={range.to}
              onChange={(e) => { setPreset('custom'); setRange((r) => ({ ...r, to: e.target.value })); }}
              className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700"
            />
          </div>
        </div>
      </div>

      {activeTab === 'attendance' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-600">
              Session type
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800"
              >
                <option value="all">All sessions</option>
                <option value="sunday_service">Sunday services</option>
                <option value="event">Events</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-600">
              Attendance mode
              <select
                value={attendanceMode}
                onChange={(e) => setAttendanceMode(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800"
              >
                <option value="all">All modes</option>
                <option value="in_person">In Person</option>
                <option value="online">Online</option>
              </select>
            </label>
          </div>

          {attendanceState.error && <PageError>{attendanceState.error}</PageError>}
          {attLoading && !att && <PageSkeleton label="Loading attendance analytics" variant="dashboard" />}

          {att && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Total check-ins"
                  value={att.summary.total_check_ins.toLocaleString()}
                  detail={`${att.summary.change_percent >= 0 ? '+' : ''}${att.summary.change_percent}% vs prior period (${att.summary.previous_total_check_ins})`}
                  delay={0}
                />
                <MetricCard
                  label="Average per session"
                  value={att.summary.average_per_session.toLocaleString()}
                  detail={`Across ${att.summary.sessions_count} ${att.summary.sessions_count === 1 ? 'session' : 'sessions'}`}
                  delay={60}
                />
                <MetricCard
                  label="Unique attendees"
                  value={att.summary.unique_attendees.toLocaleString()}
                  detail="Distinct people checked in"
                  delay={120}
                />
                <MetricCard
                  label="Visitor & guest check-ins"
                  value={att.summary.visitor_check_ins.toLocaleString()}
                  detail="Linked visitors + walk-in guests"
                  delay={180}
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title="Attendance trend" subtitle="English Sunday, Tagalog Sunday, and Events">
                  <AttendanceTrendChart trend={att.trend} />
                </Panel>
                <Panel title="Attendee mix" subtitle="Members vs. linked visitors vs. walk-in guests">
                  <AttendeeMixChart trend={att.trend} />
                </Panel>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <Panel title="In-person vs. online" subtitle="Breakdown by attendance mode">
                  <HorizontalBars items={att.by_mode} barColor="bg-emerald-600" emptyMessage="No check-ins recorded." />
                </Panel>
                <Panel title="Check-in methods" subtitle="How attendees were recorded">
                  <HorizontalBars items={att.by_method} barColor="bg-sky-600" emptyMessage="No check-ins recorded." />
                </Panel>
              </div>

              <Panel title="Sessions in period" subtitle="Summary of recorded sessions">
                {!att.sessions.length ? (
                  <EmptyChart message="No attendance sessions found for this range." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                          <th className="py-2 pr-3">Session</th>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">Members</th>
                          <th className="px-3 py-2 text-right">Visitors</th>
                          <th className="px-3 py-2 text-right">In Person / Online</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {att.sessions.slice(0, 20).map((s) => (
                          <tr key={s.id} className="hover:bg-gray-50">
                            <td className="py-2.5 pr-3 font-medium text-gray-900">{s.title}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-600">
                              {new Date(s.started_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{s.total}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums text-gray-700">{s.members}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums text-gray-700">{s.visitors + s.unlinked_guests}</td>
                            <td className="px-3 py-2.5 text-right text-xs tabular-nums text-gray-600">{s.in_person} / {s.online}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </>
          )}
        </section>
      )}

      {activeTab === 'membership' && (
        <section className="space-y-5">
          {membershipState.error && <PageError>{membershipState.error}</PageError>}
          {memLoading && !mem && <PageSkeleton label="Loading membership analytics" variant="dashboard" />}

          {mem && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Active members"
                  value={mem.summary.active_members.toLocaleString()}
                  detail={`${mem.summary.total_members.toLocaleString()} total non-archived profiles`}
                  delay={0}
                />
                <MetricCard
                  label="New visitors"
                  value={mem.summary.new_visitors.toLocaleString()}
                  detail="Registered in selected period"
                  delay={60}
                />
                <MetricCard
                  label="Active enrollments"
                  value={mem.summary.active_enrollments.toLocaleString()}
                  detail="Currently in membership process"
                  delay={120}
                />
                <MetricCard
                  label="Final approvals"
                  value={mem.summary.approvals_in_period.toLocaleString()}
                  detail={mem.summary.approval_rate != null
                    ? `${mem.summary.approval_rate}% approval rate (${mem.summary.declines_in_period} declined)`
                    : 'No final decisions in period'}
                  delay={180}
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title="Membership conversion funnel" subtitle="Visitor-to-member progression in selected period">
                  <div className="space-y-3">
                    {funnelSteps.map((step, idx) => {
                      const maxVal = Math.max(1, ...funnelSteps.map((s) => s.count));
                      return (
                        <div key={step.key} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-gray-800">{idx + 1}. {step.label}</span>
                            <span className="tabular-nums text-gray-600">
                              <strong className="text-gray-900">{step.count}</strong>
                              {idx > 0 && step.stepRate != null ? ` (${step.stepRate}% from prev)` : ''}
                            </span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                            <div className="h-full rounded-full bg-heroes-green" style={{ width: `${(step.count / maxVal) * 100}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Panel>

                <Panel title="Current membership pipeline" subtitle="Open enrollments by workflow stage">
                  <HorizontalBars
                    items={mem.pipeline}
                    barColor="bg-emerald-600"
                    emptyMessage="No active enrollments in the membership pipeline."
                  />
                </Panel>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                <Panel title="Monthly net growth" subtitle="Members joined vs. deactivated" className="lg:col-span-2">
                  <MonthlyGrowthChart months={mem.monthly_growth} />
                </Panel>
                <div className="space-y-5">
                  <Panel title="Membership statuses" subtitle="Non-archived member profiles">
                    <HorizontalBars items={mem.membership_statuses} barColor="bg-emerald-600" emptyMessage="No member profiles yet." />
                  </Panel>
                  <Panel title="Visitor classifications" subtitle="Non-archived visitor records">
                    <HorizontalBars items={mem.visitor_classifications} barColor="bg-sky-600" emptyMessage="No visitor profiles yet." />
                  </Panel>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === 'follow-up' && (
        <section className="space-y-5">
          {followUpState.error && <PageError>{followUpState.error}</PageError>}
          {fuLoading && !fu && <PageSkeleton label="Loading follow-up analytics" variant="dashboard" />}

          {fu && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Open follow-up cases"
                  value={fu.summary.open_cases.toLocaleString()}
                  detail={`${fu.summary.awaiting_first_contact.toLocaleString()} awaiting first contact`}
                  delay={0}
                />
                <MetricCard
                  label="Opened / resolved"
                  value={`${fu.summary.opened_in_period} / ${fu.summary.resolved_in_period}`}
                  detail="Cases triggered vs. resolved in period"
                  delay={60}
                />
                <MetricCard
                  label="Avg. time to first contact"
                  value={fu.summary.avg_hours_to_first_contact != null ? `${fu.summary.avg_hours_to_first_contact} hrs` : '—'}
                  detail="For cases triggered in period"
                  delay={120}
                />
                <MetricCard
                  label="Membership retention"
                  value={fu.summary.retention_rate != null ? `${fu.summary.retention_rate}%` : '—'}
                  detail="Resolved with membership retained"
                  delay={180}
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title="Case status distribution" subtitle="Current open cases and period resolutions">
                  <HorizontalBars items={fu.by_status} barColor="bg-sky-600" emptyMessage="No follow-up cases recorded." />
                </Panel>
                <Panel title="Resolution outcomes" subtitle="Outcomes for cases resolved in period">
                  <HorizontalBars items={fu.by_outcome} barColor="bg-emerald-600" emptyMessage="No cases resolved in this period." />
                </Panel>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title="Contact channel effectiveness" subtitle="Successful contact rate by outreach channel">
                  {fu.channel_effectiveness.every((c) => c.attempts === 0) ? (
                    <EmptyChart message="No contact attempts recorded in this period." />
                  ) : (
                    <div className="space-y-3">
                      {fu.channel_effectiveness.map((c) => (
                        <div key={c.key} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-gray-800">{c.label}</span>
                            <span className="tabular-nums text-gray-600">
                              <strong className="text-gray-900">{c.contacted}/{c.attempts}</strong> contacted ({c.contact_rate}%)
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                            <div className="h-full rounded-full bg-heroes-green" style={{ width: `${c.contact_rate}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>

                <Panel title="Certified attendance coverage" subtitle="Verified attendance monitoring periods">
                  {!fu.coverage_periods.length ? (
                    <EmptyChart message="No attendance coverage periods certified yet." />
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {fu.coverage_periods.map((period) => (
                        <li key={period.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                          <span className="inline-flex items-center gap-2 font-medium text-gray-800">
                            <ShieldCheck size={15} aria-hidden="true" className="text-emerald-600" />
                            {period.starts_on} → {period.ends_before}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Certified
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === 'ministries' && (
        <section className="space-y-5">
          {ministriesState.error && <PageError>{ministriesState.error}</PageError>}
          {minLoading && !min && <PageSkeleton label="Loading ministries and Lighthouse analytics" variant="dashboard" />}

          {min && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Members serving"
                  value={`${min.summary.serving_rate}%`}
                  detail={`${min.summary.serving_members} of ${min.summary.active_members} active members`}
                  delay={0}
                />
                <MetricCard
                  label="Connected to Lighthouse"
                  value={`${min.summary.lighthouse_rate}%`}
                  detail={`${min.summary.lighthouse_members} of ${min.summary.active_members} active members`}
                  delay={60}
                />
                <MetricCard
                  label="Active ministries"
                  value={String(min.ministries.length)}
                  detail="Currently active serving teams"
                  delay={120}
                />
                <MetricCard
                  label="Pending serving requests"
                  value={min.summary.pending_interests.toLocaleString()}
                  detail="Open ministry interest expressions"
                  delay={180}
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title="Volunteer headcount by ministry" subtitle="Active volunteers and pending serving requests">
                  {!min.ministries.length ? (
                    <EmptyChart message="No active ministries found." />
                  ) : (
                    <div className="space-y-3">
                      {(() => {
                        const maxVol = Math.max(1, ...min.ministries.map((m) => m.active_volunteers));
                        return min.ministries.map((m) => (
                          <div key={m.id} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-gray-800">{m.name}</span>
                              <span className="tabular-nums text-gray-600">
                                <strong className="text-gray-900">{m.active_volunteers}</strong> active
                                {m.pending_interests > 0 && (
                                  <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                    +{m.pending_interests} pending
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                              <div className="h-full rounded-full bg-heroes-green" style={{ width: `${(m.active_volunteers / maxVol) * 100}%` }} />
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </Panel>

                <Panel title="Lighthouse group sizes" subtitle="Active members per Lighthouse group">
                  {!min.lighthouses.length ? (
                    <EmptyChart message="No active Lighthouse groups found." />
                  ) : (
                    <HorizontalBars
                      items={min.lighthouses.map((g) => ({ key: g.id, label: g.name, count: g.active_members }))}
                      barColor="bg-emerald-600"
                      emptyMessage="No members assigned to Lighthouses yet."
                    />
                  )}
                </Panel>
              </div>
            </>
          )}
        </section>
      )}
    </PageShell>
  );
}
