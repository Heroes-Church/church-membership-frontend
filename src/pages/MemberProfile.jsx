import { Link, useOutletContext } from 'react-router-dom';
import { CircleUserRound, IdCard, Settings } from 'lucide-react';

export default function MemberProfile() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();

  if (isLoadingCurrentUser) {
    return <section className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">Loading profile…</section>;
  }

  const initials = (currentUser?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <header className="h-28" style={{ backgroundColor: 'var(--church-primary, #007F73)' }} />
        <div className="flex items-end gap-5 px-6 pb-6">
          <div className="-mt-10 flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-emerald-50 text-2xl font-bold text-heroes-green">{initials}</div>
          <div className="pb-1"><h2 className="text-2xl font-bold text-slate-900">{currentUser?.name || 'Church Account'}</h2></div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-center gap-3"><CircleUserRound size={20} className="text-heroes-green" /><h3 className="text-lg font-semibold text-slate-900">Personal information</h3></div>
          <dl className="grid gap-5 sm:grid-cols-2">
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Full name</dt><dd className="mt-1 font-medium text-slate-900">{currentUser?.name || 'Unavailable'}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email</dt><dd className="mt-1 break-all font-medium text-slate-900">{currentUser?.email || 'Unavailable'}</dd></div>
          </dl>
        </section>

        <aside className="space-y-4">
          {currentUser?.modules.church_id === true && <Link to="/church-id" className="block rounded-2xl border border-emerald-100 bg-emerald-50 p-5 hover:bg-emerald-100/60">
            <div className="flex items-center gap-3"><IdCard size={20} className="text-heroes-green" /><div><p className="font-semibold text-slate-900">Digital Church ID</p><p className="mt-1 text-sm text-slate-500">View and present your credential</p></div></div>
          </Link>}
          <Link to="/account/link-requests" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:bg-slate-50">
            <Settings size={20} className="text-heroes-green" /><div><p className="font-semibold text-slate-900">Account settings</p><p className="mt-1 text-sm text-slate-500">Identity and account requests</p></div>
          </Link>
        </aside>
      </div>
    </div>
  );
}
