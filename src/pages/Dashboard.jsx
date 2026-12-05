import { useState } from 'react';
import { Church, ChevronDown, LayoutDashboard } from 'lucide-react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import Activation from '../components/dashboard/Activation';
import AdminDashboard from '../components/dashboard/AdminDashboard';
import MemberDashboard from '../components/dashboard/MemberDashboard';
import { Action, Status, useDashboardData } from '../components/dashboard/Shared';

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

function Overview() {
  const [revision,setRevision] = useState(0);
  const {data,error} = useDashboardData('dashboard',revision);
  const refresh = () => setRevision(n=>n+1);
  if (!data) return <><Status error={error}/>{error && <Action onClick={refresh}>Retry</Action>}</>;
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
  if (isLoadingCurrentUser) return <Status/>;
  if (!currentUser) return <>
    {params.get('activation')==='1' && <Activation/>}
    <Link className="underline" to="/">Sign in to view your dashboard</Link>
  </>;
  return <Overview key={currentUser.id}/>;
}
