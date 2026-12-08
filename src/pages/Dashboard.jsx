import { useState } from 'react';
import { BadgeCheck, ChevronDown, Church, CircleUserRound, IdCard, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import Skeleton from '../components/common/Skeleton';
import Activation from '../components/dashboard/Activation';
import AdminDashboard from '../components/dashboard/AdminDashboard';
import MemberDashboard from '../components/dashboard/MemberDashboard';
import { Action, Status, useDashboardData } from '../components/dashboard/Shared';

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
  return <details className="group rounded-xl border border-white/30 bg-white/10 text-sm">
    <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold">
      <Church size={18} aria-hidden="true"/>{church?.name || 'Church information'}
      <ChevronDown size={16} aria-hidden="true" className="ml-auto group-open:rotate-180"/>
    </summary>
    <div className="space-y-2 border-t border-white/25 px-4 py-3">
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
  const {data,error} = useDashboardData('dashboard',revision);
  const refresh = () => setRevision(n=>n+1);
  if (!data) {
    if (error) {
      return <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Status error={error}/>
          <Action onClick={refresh}>Retry</Action>
        </div>
        <MemberPortalFallback currentUser={currentUser}/>
      </div>;
    }
    return <Status/>;
  }
  return <div className="mx-auto max-w-6xl space-y-5 pb-8 [overflow-wrap:anywhere]">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-br from-heroes-dark to-[color-mix(in_srgb,var(--color-heroes-green)_65%,black)] px-5 py-6 text-white sm:px-7">
      <div className="flex items-center gap-3"><LayoutDashboard size={24} aria-hidden="true"/>
        <h2 className="text-2xl font-semibold tracking-tight">{data.admin?'Admin dashboard':'My dashboard'}</h2>
      </div>
      {!data.admin && <ChurchInformation/>}
    </header>
    <div className="grid items-start gap-4 md:grid-cols-2">{data.admin?<AdminDashboard d={data} refresh={refresh}/>:<MemberDashboard d={data} refresh={refresh}/>}</div>
  </div>;
}

export default function Dashboard() {
  const {currentUser,isLoadingCurrentUser} = useOutletContext();
  const [params] = useSearchParams();
  if (isLoadingCurrentUser) {
    return (
      <section aria-busy="true" className="rounded-xl border border-slate-200 bg-white p-6">
        <Skeleton className="mb-4 h-8 w-64 max-w-full" />
        <Skeleton className="h-40 w-full max-w-5xl rounded-2xl" />
      </section>
    );
  }
  if (!currentUser) return <>
    {params.get('activation')==='1' && <Activation/>}
    <Link className="underline" to="/">Sign in to view your dashboard</Link>
  </>;
  return <Overview key={currentUser.id} currentUser={currentUser}/>;
}
