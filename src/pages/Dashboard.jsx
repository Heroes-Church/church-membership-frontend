import { useState } from 'react';
import { BadgeCheck, BookOpen, CalendarDays, ChevronDown, Church, CircleUserRound, IdCard, LayoutDashboard, QrCode, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import Activation from '../components/dashboard/Activation';
import AdminDashboard from '../components/dashboard/AdminDashboard';
import MemberDashboard from '../components/dashboard/MemberDashboard';
import PeekingGreeter from '../components/dashboard/PeekingGreeter';
import WelcomeVideoOverlay from '../components/dashboard/WelcomeVideoOverlay';
import { Action, Status, useDashboardData } from '../components/dashboard/Shared';
import { getDailyVerse } from '../services/dashboardHelpers';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';

function MemberPortalFallback({ currentUser }) {
  const firstName = currentUser?.name?.trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-5">
        <p className="text-sm font-medium text-slate-500">Member portal</p>
        <h2 className="mt-1 text-3xl font-bold text-slate-900">Welcome back{firstName ? `, ${firstName}` : ''}</h2>
        <p className="mt-2 text-sm text-slate-600">Manage your profile and access your official Heroes Church digital identity.</p>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,.6fr)]">
        {currentUser?.modules?.church_id && (
          <Link to="/church-id" className="group min-h-[240px] rounded-2xl border border-emerald-100 bg-emerald-50 p-7 shadow-[0_12px_35px_rgba(15,23,42,.06)]">
            <div className="flex h-full max-w-xl flex-col justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-heroes-green text-white"><IdCard size={24} /></div>
              <div>
                <p className="text-sm font-semibold text-emerald-700">Official credential</p>
                <h3 className="mt-1 text-2xl font-bold text-slate-900">My Church ID</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">View or present your reusable digital identification to authorized attendance personnel.</p>
              </div>
              <span className="mt-5 inline-flex w-fit items-center rounded-lg bg-heroes-green px-4 py-2.5 text-sm font-semibold text-white">Show My Church ID</span>
            </div>
          </Link>
        )}

        <aside className="space-y-4">
          <Link to="/profile" className="flex min-h-24 items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 hover:bg-slate-50">
            <CircleUserRound className="text-heroes-green" size={22} />
            <div><p className="font-semibold text-slate-900">My Profile</p><p className="mt-1 text-sm text-slate-500">Account and identity details</p></div>
          </Link>
          {currentUser?.modules?.ministries && (
            <Link to="/admin/ministries" className="flex min-h-24 items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 hover:bg-slate-50">
              <ShieldCheck className="text-heroes-green" size={22} />
              <div><p className="font-semibold text-slate-900">My Ministries</p><p className="mt-1 text-sm text-slate-500">Authorized ministry management</p></div>
            </Link>
          )}
        </aside>
      </div>

      <section className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <BadgeCheck size={18} className="shrink-0 text-emerald-600" />
        Your attendance credential is separate from your account login and should only be presented to authorized attendance personnel.
      </section>
    </div>
  );
}

function ChurchInformation() {
  const {data,error} = useDashboardData('church-settings');
  const church = data?.data;
  return <details className="group relative min-w-0">
    <summary className="flex min-h-9 max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
      <Church size={15} aria-hidden="true" className="shrink-0 text-heroes-green"/>
      <span className="max-w-44 truncate">{church?.name || 'Church information'}</span>
      <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-gray-400 transition-transform group-open:rotate-180"/>
    </summary>
    <div className="absolute right-0 top-[calc(100%+0.5rem)] z-30 w-72 max-w-[calc(100vw-2rem)] space-y-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 shadow-xl">
      {!church ? <Status error={error}/> : <>
        {church.description && <p>{church.description}</p>}
        {church.address && <p>{church.address}</p>}
        {church.contact_email && <a className="block underline" href={'mailto:'+church.contact_email}>{church.contact_email}</a>}
        {church.contact_phone && <a className="block underline" href={'tel:'+church.contact_phone}>{church.contact_phone}</a>}
        {!(church.description || church.address || church.contact_email || church.contact_phone) && <p>No contact details published yet.</p>}
      </>}
    </div>
  </details>;
}

function Overview({ currentUser }) {
  const [revision,setRevision] = useState(0);
  const [isGreeterPeeking, setIsGreeterPeeking] = useState(true);
  const {data,error} = useDashboardData('dashboard',revision);
  const refresh = () => setRevision(n=>n+1);
  if (!data) {
    if (!error) return <PageSkeleton label="Loading dashboard" variant="dashboard" />;
    return (
      <PageShell>
        <PageCard>
          <PageError>{error}</PageError>
          <div className="mt-4">
            <Action onClick={refresh}>Retry</Action>
          </div>
          <div className="mt-6">
            <MemberPortalFallback currentUser={currentUser}/>
          </div>
        </PageCard>
      </PageShell>
    );
  }
  if (data.admin) {
    return <AdminDashboard d={data} refresh={refresh} currentUser={currentUser}/>;
  }
  const firstName = (currentUser?.name || data.name || '').trim().split(/\s+/)[0] || 'there';
  const verse = getDailyVerse();

  if (data.guest) {
    return (
      <PageShell className="admin-dashboard text-foreground [overflow-wrap:anywhere]">
        <PageHeader
          title={`Welcome, ${firstName}`}
          description="Your membership journey and account status at a glance."
          actions={<ChurchInformation />}
        />
        <MemberDashboard d={data} refresh={refresh} />
      </PageShell>
    );
  }

  return (
    <PageShell className="admin-dashboard text-foreground [overflow-wrap:anywhere]">
      <section
        className={`relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 shadow-sm transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isGreeterPeeking ? 'pr-24 sm:pr-32 lg:pr-36' : 'pr-6'
        }`}
      >
        <PeekingGreeter onPeekingChange={setIsGreeterPeeking} />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                Welcome back, {firstName}
              </h1>
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-3 py-0.5 text-xs font-semibold text-emerald-800 shadow-xs">
                {data.membership ? `${data.membership} Member` : 'Church Member'}
              </span>
            </div>
            <blockquote className="flex items-start gap-2.5 rounded-xl border border-emerald-100/80 bg-white/75 px-4 py-3 text-sm text-gray-700">
              <BookOpen size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <p className="italic leading-relaxed text-gray-800">{verse.text}</p>
                <footer className="mt-1 text-xs font-semibold text-emerald-800">— {verse.reference}</footer>
              </div>
            </blockquote>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-emerald-900">
                <CalendarDays size={14} aria-hidden="true" className="text-emerald-700" />
                Sunday Worship · 9:00 AM
              </span>
              <ChurchInformation />
            </div>
            {data.digital_id && (
              <Link
                to="/church-id"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-heroes-green px-4 py-2 text-sm font-semibold text-church-primary-foreground shadow-sm transition hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
              >
                <QrCode size={16} aria-hidden="true" />
                Show My Church ID
              </Link>
            )}
          </div>
        </div>
      </section>
      <MemberDashboard d={data} refresh={refresh} />
    </PageShell>
  );
}

export default function Dashboard() {
  const {currentUser,isLoadingCurrentUser} = useOutletContext();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showWelcomeVideo = location.state?.showWelcomeVideo === true;
  if (isLoadingCurrentUser) return <PageSkeleton label="Loading your dashboard" variant="dashboard" />;
  if (!currentUser && params.get('activation') === '1') {
    return (
      <PageShell>
        <PageHeader
          title="Activate your account"
          description="Confirm your visitor account and finish setting it up."
          eyebrow="Account access"
          icon={LayoutDashboard}
        />
        <Activation />
      </PageShell>
    );
  }
  if (!currentUser) {
    return (
      <PageShell>
        <PageError><Link className="underline" to="/">Sign in</Link> to view your dashboard.</PageError>
      </PageShell>
    );
  }
  return <>
    <Overview key={currentUser.id} currentUser={currentUser}/>
    {showWelcomeVideo && (
      <WelcomeVideoOverlay
        onClose={() => navigate(location.pathname, { replace: true, state: null })}
      />
    )}
  </>;
}
