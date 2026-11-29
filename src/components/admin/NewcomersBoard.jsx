import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
} from 'lucide-react';

const stages = [
  { id: 'first-time', label: 'First Time', color: '#4f46e5' },
  { id: 'attending-regularly', label: 'Attending Regularly', color: '#f59e0b' },
  { id: 'membership-class', label: 'Membership Class', color: '#f97316' },
  { id: 'membership-dialogue', label: 'Membership Dialogue', color: '#c026d3' },
  { id: 'commitment-card', label: 'Commitment Card', color: '#dc2626' },
  { id: 'settled', label: 'Settled', color: '#059669' },
];

function getStageId(user) {
  const isKnownStage = stages.some(
    (stage) => stage.id === user.newcomer_stage
  );

  // The current API does not provide newcomer_stage yet.
  return isKnownStage ? user.newcomer_stage : 'first-time';
}

function NewcomerCard({ user }) {
  const initial = user.name?.trim().charAt(0).toUpperCase() || '?';

  return (
    <article className="rounded-md border border-gray-200 bg-white p-2 shadow-sm">
      <div className="flex items-start gap-2">
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pink-400 text-sm font-semibold text-white"
        >
          {initial}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-gray-800">
            {user.name || 'Unnamed newcomer'}
          </p>
          <p className="truncate text-[10px] text-gray-500">{user.email}</p>
          <p className="mt-1 text-[9px] text-gray-400">
            {user.email_verified_at ? 'Email verified' : 'Email not verified'}
          </p>
        </div>

        <MoreHorizontal
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-gray-400"
        />
      </div>
    </article>
  );
}

function PipelineSummary({ newcomers }) {
  return (
    <section
      aria-label="Newcomer stage summary"
      className="mb-3 rounded-md border border-gray-200 bg-gray-50 p-3"
    >
      <div
        role="img"
        aria-label={`${newcomers.length} newcomers across the stages`}
        className="flex h-3 overflow-hidden rounded-full bg-gray-200"
      >
        {stages.map((stage) => {
          const count = newcomers.filter(
            (user) => user.stageId === stage.id
          ).length;
          const width = newcomers.length
            ? `${(count / newcomers.length) * 100}%`
            : '0%';

          return (
            <span
              key={stage.id}
              title={`${stage.label}: ${count}`}
              style={{ width, backgroundColor: stage.color }}
            />
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {stages.map((stage) => {
          const count = newcomers.filter(
            (user) => user.stageId === stage.id
          ).length;

          return (
            <div key={stage.id} className="min-w-0">
              <div className="flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: stage.color }}
                />
                <p className="truncate text-[9px] text-gray-600">
                  {stage.label}
                </p>
              </div>
              <p className="pl-2.5 text-xs font-semibold text-gray-800">
                {count}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StageColumn({ stage, newcomers }) {
  const stageUsers = newcomers.filter((user) => user.stageId === stage.id);

  return (
    <section aria-labelledby={`stage-${stage.id}`} className="min-w-0">
      <header className="mb-2 flex items-center gap-1.5 px-1">
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: stage.color }}
        />
        <h2
          id={`stage-${stage.id}`}
          className="truncate text-[10px] font-semibold text-gray-800"
        >
          {stage.label}
        </h2>
        <span className="rounded bg-gray-100 px-1 text-[9px] text-gray-500">
          {stageUsers.length}
        </span>
      </header>

      <div className="min-h-[320px] space-y-2 rounded-md bg-slate-50 p-1.5">
        {stageUsers.length > 0 ? (
          stageUsers.map((user) => (
            <NewcomerCard key={user.id} user={user} />
          ))
        ) : (
          <p className="px-1 py-2 text-[10px] text-gray-400">
            No newcomers yet
          </p>
        )}
      </div>
    </section>
  );
}

export default function NewcomersBoard({ newcomers }) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  const boardUsers = useMemo(
    () =>
      newcomers.map((user) => ({
        ...user,
        stageId: getStageId(user),
      })),
    [newcomers]
  );

  const visibleUsers = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return boardUsers.filter((user) => {
      const matchesSearch =
        !searchText ||
        `${user.name || ''} ${user.email || ''}`
          .toLowerCase()
          .includes(searchText);

      const matchesStage =
        stageFilter === 'all' || user.stageId === stageFilter;

      return matchesSearch && matchesStage;
    });
  }, [boardUsers, search, stageFilter]);

  return (
    <section className="rounded-lg bg-white p-4 sm:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
            Newcomers
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            Track each newcomer from their first visit through membership.
          </p>
        </div>

        <Link
          to="/register/guest"
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Add Newcomer
        </Link>
      </header>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] max-w-sm flex-1">
          <Search
            aria-hidden="true"
            className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
          />
          <span className="sr-only">Search newcomers</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search newcomers..."
            className="w-full rounded border border-gray-300 py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
          />
        </label>

        <label className="relative">
          <span className="sr-only">Filter by stage</span>
          <select
            value={stageFilter}
            onChange={(event) => setStageFilter(event.target.value)}
            className="appearance-none rounded border border-gray-300 bg-white py-2 pl-8 pr-7 text-xs text-gray-700 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
          >
            <option value="all">All Stages</option>
            {stages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500"
          />
        </label>

        <Settings2
          aria-hidden="true"
          title="Pipeline settings"
          className="h-4 w-4 text-gray-500"
        />
      </div>

      <PipelineSummary newcomers={boardUsers} />

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[900px] grid-cols-6 gap-2">
          {stages.map((stage) => (
            <StageColumn
              key={stage.id}
              stage={stage}
              newcomers={visibleUsers}
            />
          ))}
        </div>
      </div>
    </section>
  );
}