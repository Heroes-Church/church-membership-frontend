import { ArrowUpRight, CircleCheck, LayoutGrid, List, Search, Sparkles, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ministryFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green';
export const ministryControl = 'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 ' + ministryFocus;

export function MinistryIcon({ small = false }) {
  return <span className={'inline-flex shrink-0 items-center justify-center rounded-xl bg-heroes-light text-heroes-green ' +
    (small ? 'size-9' : 'size-11')}>
    <Sparkles size={small ? 17 : 20} aria-hidden="true" />
  </span>;
}

export function StatusBadge({ status }) {
  const colors = {
    active: 'bg-emerald-50 text-emerald-800',
    accepted: 'bg-emerald-50 text-emerald-800',
    pending: 'bg-amber-50 text-amber-900',
    declined: 'bg-rose-50 text-rose-800',
  };
  return <span className={'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ' +
    (colors[status] ?? 'bg-slate-100 text-slate-700')}>{status}</span>;
}

export function MinistryIdentity({ record, href, small = false }) {
  return <div className="flex min-w-0 items-start gap-3">
    <MinistryIcon small={small} />
    <div className="min-w-0">
      <Link className={'block break-words font-semibold text-slate-900 hover:text-heroes-green ' + ministryFocus} to={href}>{record.name}</Link>
      {record.description && <p className="mt-1 line-clamp-2 break-words text-sm leading-5 text-slate-600">{record.description}</p>}
    </div>
  </div>;
}

export function MinistryGrid({ rows, directory }) {
  return <div className="grid grid-cols-1 gap-4 @min-[34rem]:grid-cols-2 @min-[53rem]:grid-cols-3">
    {rows.map((row) => <article key={row.id} className="flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-3 shadow-xs transition-colors hover:border-heroes-green motion-reduce:transition-none @min-[16rem]:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <MinistryIcon />
        <StatusBadge status={row.is_active ? 'active' : 'inactive'} />
      </div>
      <h2 className="break-words text-lg font-semibold leading-snug text-slate-900">{row.name}</h2>
      <p className="mb-5 mt-2 min-h-10 line-clamp-2 break-words text-sm leading-5 text-slate-600">{row.description || 'No description recorded.'}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm">
        <span className="flex items-center gap-1.5 text-slate-600"><UsersRound size={16} aria-hidden="true" /> {row.active_participant_count} active participants</span>
        <Link to={directory + '/' + row.id} aria-label={'View details for ' + row.name}
          className={'inline-flex items-center gap-1 font-semibold text-heroes-green hover:underline ' + ministryFocus}>
          View Details <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>)}
  </div>;
}

export function MinistryMetrics({ total, active }) {
  const metrics = [
    ['Total ministries', total, LayoutGrid],
    ['Active ministries', active, CircleCheck],
  ];
  return <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
    {metrics.filter(([, value]) => Number.isInteger(value)).map(([label, value, Icon]) =>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4" key={label}>
        <span className="rounded-lg bg-heroes-light p-2 text-heroes-green"><Icon size={19} aria-hidden="true" /></span>
        <div><dt className="text-sm text-slate-600">{label}</dt><dd className="text-2xl font-semibold tabular-nums text-slate-900">{value}</dd></div>
      </div>)}
  </dl>;
}

export function SearchField({ label, value, onChange }) {
  return <label className="block min-w-0 text-sm font-medium text-slate-700">{label}
    <span className="relative mt-1 block">
      <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input className={ministryControl + ' w-full pl-9'} type="search" maxLength={120} value={value}
        onChange={(event) => onChange(event.target.value)} />
    </span>
  </label>;
}

export function ViewToggle({ view, onChange }) {
  return <div role="group" aria-label="Ministry view" className="inline-flex rounded-lg border border-gray-200 bg-white p-1">
    {[['grid', LayoutGrid], ['list', List]].map(([mode, Icon]) => <button key={mode} type="button"
      aria-label={mode === 'grid' ? 'Grid view' : 'List view'} aria-pressed={view === mode}
      onClick={() => onChange(mode)}
      className={'rounded-md p-2 ' + ministryFocus + (view === mode ? ' bg-heroes-light text-heroes-green' : ' text-slate-600 hover:bg-slate-100')}>
      <Icon size={17} aria-hidden="true" />
    </button>)}
  </div>;
}

export function CollectionState({ loading, grid, filtered, empty }) {
  if (loading) return <div role="status" className={grid ? 'grid grid-cols-1 gap-4 @min-[34rem]:grid-cols-2 @min-[53rem]:grid-cols-3' : 'space-y-3'}>
    <span className="sr-only">Loading records</span>
    {[0, 1, 2].map((key) => <div key={key} aria-hidden="true"
      className={'rounded-xl border border-gray-200 bg-white p-5 motion-safe:animate-pulse ' + (grid ? 'min-h-44' : '')}>
      <div className="mb-4 h-4 w-1/2 rounded bg-slate-100" /><div className="h-3 w-3/4 rounded bg-slate-100" />
    </div>)}
  </div>;
  return <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-slate-600">
    <Search size={21} aria-hidden="true" className="mx-auto mb-2 text-heroes-green" />
    <p className="font-semibold text-slate-900">{filtered ? 'No matching records' : empty}</p>
    {filtered && <p className="mt-1">Try a different search or filter.</p>}
  </div>;
}
