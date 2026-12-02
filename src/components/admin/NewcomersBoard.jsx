import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, MoreHorizontal, Plus, Search, Settings2 } from 'lucide-react';

const prototypeStages = [
  { id: 'visitor', label: 'Visitor / Newcomer', color: '#4f46e5' },
  { id: 'membership-class', label: 'Membership Class', color: '#f97316' },
  { id: 'individual-dialogue', label: 'Individual Dialogue', color: '#c026d3' },
  { id: 'commitment-card', label: 'Commitment Card', color: '#dc2626' },
  { id: 'baptism-verification', label: 'Baptism Verification', color: '#0284c7' },
  { id: 'authorized-review', label: 'Authorized Review', color: '#059669' },
];

function NewcomerCard({ user }) {
  const initial = user.name?.trim().charAt(0).toUpperCase() || '?';
  return (
    <article className="rounded-md border border-gray-200 bg-white p-2 shadow-sm">
      <div className="flex items-start gap-2">
        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pink-400 text-sm font-semibold text-white">{initial}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-gray-800">{user.name || 'Unnamed newcomer'}</p>
          <p className="truncate text-[10px] text-gray-500">{user.email}</p>
          <p className="mt-1 text-[9px] text-gray-400">{user.email_verified_at ? 'Email verified' : 'Email not verified'}</p>
        </div>
        <MoreHorizontal aria-hidden="true" title="Prototype card" className="h-4 w-4 shrink-0 text-gray-300" />
      </div>
    </article>
  );
}

function StageColumn({ stage, newcomers, isLoading }) {
  return (
    <section aria-labelledby={`stage-${stage.id}`} className="min-w-0">
      <header className="mb-2 flex items-center gap-1.5 px-1">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: stage.color }} />
        <h2 id={`stage-${stage.id}`} className="truncate text-[10px] font-semibold text-gray-800">{stage.label}</h2>
        <span className="rounded bg-amber-50 px-1 text-[8px] font-medium text-amber-700">Prototype</span>
      </header>
      <div className="min-h-[320px] space-y-2 rounded-md bg-slate-50 p-1.5">
        {isLoading && stage.id === 'visitor' ? (
          <div className="space-y-2" role="status" aria-label="Loading newcomer cards">
            {[0, 1, 2].map((item) => <div key={item} className="h-14 animate-pulse rounded-md border border-gray-100 bg-white" />)}
          </div>
        ) : stage.id === 'visitor' && newcomers.length > 0 ? (
          newcomers.map((user) => <NewcomerCard key={user.id} user={user} />)
        ) : (
          <p className="px-1 py-2 text-[10px] text-gray-400">No workflow data</p>
        )}
      </div>
    </section>
  );
}

export default function NewcomersBoard({ newcomers, isLoading = false, errorMessage = '' }) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const visibleUsers = useMemo(() => {
    const searchText = search.trim().toLowerCase();
    if (!searchText) return newcomers;
    return newcomers.filter((user) => `${user.name || ''} ${user.email || ''}`.toLowerCase().includes(searchText));
  }, [newcomers, search]);

  return (
    <section className="rounded-lg bg-white p-4 sm:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Membership Process Board</h1>
          <p className="mt-1 max-w-2xl text-xs text-gray-500">Prototype process view. Guest accounts appear in Visitor / Newcomer. Later stages require backend workflow support and authorized approval.</p>
        </div>
        <Link to="/register/guest" className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800">
          <Plus aria-hidden="true" className="h-4 w-4" />Add Newcomer
        </Link>
      </header>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] max-w-sm flex-1">
          <Search aria-hidden="true" className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <span className="sr-only">Search newcomers</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search newcomers..." className="w-full rounded border border-gray-300 py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" />
        </label>
        <label className="relative">
          <span className="sr-only">Filter by membership stage</span>
          <select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)} className="appearance-none rounded border border-gray-300 bg-white py-2 pl-8 pr-7 text-xs text-gray-700 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15">
            <option value="all">All Stages</option>
            {prototypeStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
        </label>
        <Settings2 aria-hidden="true" title="Prototype workflow settings" className="h-4 w-4 text-gray-400" />
      </div>

      {errorMessage && <p className="mb-3 rounded-md border border-red-200 bg-red-50 py-3 px-3 text-xs text-red-700" role="alert">{errorMessage}</p>}
      {visibleUsers.length === 0 && !isLoading && search.trim() && <p className="mb-3 rounded-md bg-gray-50 py-3 text-center text-xs text-gray-500">No newcomers match your search.</p>}

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[900px] grid-cols-6 gap-2">
          {(stageFilter === 'all' ? prototypeStages : prototypeStages.filter((stage) => stage.id === stageFilter)).map((stage) => (
            <StageColumn key={stage.id} stage={stage} newcomers={visibleUsers} isLoading={isLoading} />
          ))}
        </div>
      </div>
    </section>
  );
}
