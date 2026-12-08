import { useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  Circle,
  Inbox as InboxIcon,
  Info,
  Mail,
  MailOpen,
} from 'lucide-react';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import { displayDate } from '../components/admin/followUpDisplay';
import {
  categoryMeta,
  filterInboxItems,
  isActionNeeded,
  relativeInboxTime,
} from '../services/inboxState';

const TONE_CLASSES = {
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  gray: 'bg-gray-100 text-gray-700 border-gray-200',
};

const EMPTY_MESSAGES = {
  all: "Your inbox is empty — you're all caught up.",
  unread: 'No unread messages right now.',
  action: "You're all caught up — no actions needed.",
  assigned: 'No open items are assigned to you right now.',
};

export default function Inbox() {
  const { currentUser, isLoadingCurrentUser, hasWorkspace, inbox } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = Boolean(hasWorkspace);

  const [tab, setTab] = useState('all');
  const [category, setCategory] = useState('all');

  const items = useMemo(() => inbox?.items ?? [], [inbox?.items]);
  const counts = inbox?.counts ?? { total: 0, unread: 0, actionNeeded: 0, assignedToMe: 0 };

  const availableCategories = useMemo(() => {
    const present = new Set(items.map((item) => item.category).filter(Boolean));
    return Array.from(present);
  }, [items]);

  const filteredItems = useMemo(
    () => filterInboxItems(items, { tab, category, isAdmin }),
    [items, tab, category, isAdmin],
  );

  const explicitSelectedId = searchParams.get('item');
  const selectedItem = useMemo(() => {
    if (explicitSelectedId) {
      const exact = items.find((item) => String(item.id) === String(explicitSelectedId));
      if (exact) return exact;
    }
    return filteredItems[0] ?? null;
  }, [explicitSelectedId, items, filteredItems]);

  const tabs = isAdmin
    ? [
        { id: 'all', label: 'All', count: counts.total },
        { id: 'action', label: 'Needs action', count: counts.actionNeeded },
        { id: 'assigned', label: 'Assigned to me', count: counts.assignedToMe },
        { id: 'unread', label: 'Unread', count: counts.unread },
      ]
    : [
        { id: 'all', label: 'All', count: counts.total },
        { id: 'unread', label: 'Unread', count: counts.unread },
        { id: 'action', label: 'Action needed', count: counts.actionNeeded },
      ];

  function handleSelectItem(item) {
    if (!item.read_at) {
      inbox?.markRead(item.id, true);
    }
    setSearchParams({ item: String(item.id) });
  }

  function handleBackToList() {
    setSearchParams({});
  }

  if (isLoadingCurrentUser || inbox?.loading) {
    return <PageSkeleton label="Loading Inbox" variant="content" />;
  }

  if (!currentUser) {
    return (
      <PageShell>
        <PageError>
          <Link className="font-semibold underline" to="/">Sign in</Link> to view your Inbox.
        </PageError>
      </PageShell>
    );
  }

  if (inbox?.error) {
    return (
      <PageShell>
        <PageError>{inbox.error}</PageError>
      </PageShell>
    );
  }

  const summaryParts = [];
  if (counts.unread > 0) summaryParts.push(`${counts.unread} unread`);
  if (counts.actionNeeded > 0) summaryParts.push(`${counts.actionNeeded} ${counts.actionNeeded === 1 ? 'needs action' : 'need action'}`);
  const headerDescription = summaryParts.length > 0
    ? summaryParts.join(' · ')
    : 'You are all caught up.';

  const mobileDetailOpen = Boolean(explicitSelectedId && selectedItem);
  const showCategoryChips = isAdmin ? availableCategories.length > 0 : availableCategories.length > 1;

  return (
    <PageShell className="space-y-5">
      <PageHeader
        title="Inbox"
        description={headerDescription}
        actions={(
          <button
            type="button"
            disabled={counts.unread === 0}
            onClick={() => inbox?.markAllRead()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCheck size={15} aria-hidden="true" />
            Mark all as read
          </button>
        )}
      />

      {inbox?.fallback && (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
          <span>
            <strong>Preview mode:</strong> Showing live items synthesized from your dashboard until the dedicated Inbox API endpoint is enabled. Read and resolved states apply locally for this session.
          </span>
        </p>
      )}

      {/* Filter Tabs */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Inbox filters"
          className="flex flex-wrap gap-2 border-b border-gray-200 pb-2.5"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-heroes-green text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span>{t.label}</span>
                {t.count > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}>
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {showCategoryChips && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                category === 'all'
                  ? 'bg-emerald-700 text-white'
                  : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              All categories
            </button>
            {availableCategories.map((cat) => {
              const meta = categoryMeta(cat);
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-700 text-white'
                      : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Split View */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,1.25fr)]">
        {/* Left Pane: Message List */}
        <PageCard className={`overflow-hidden p-0 ${mobileDetailOpen ? 'hidden lg:block' : 'block'}`}>
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <InboxIcon size={20} aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-gray-800">
                {EMPTY_MESSAGES[tab] ?? EMPTY_MESSAGES.all}
              </p>
              {category !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="mt-2 text-xs font-semibold text-heroes-green hover:underline"
                >
                  Clear category filter
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {filteredItems.map((item) => {
                const unread = !item.read_at;
                const actionNeeded = isActionNeeded(item);
                const meta = categoryMeta(item.category);
                const isSelected = selectedItem && String(selectedItem.id) === String(item.id);

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/70'
                          : unread
                            ? 'bg-white hover:bg-gray-50'
                            : 'bg-gray-50/30 hover:bg-gray-50'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                          unread ? 'bg-heroes-green' : 'bg-transparent'
                        }`}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TONE_CLASSES[meta.tone] ?? TONE_CLASSES.gray}`}>
                              {meta.label}
                            </span>
                            {actionNeeded && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <Circle size={6} className="fill-amber-600 text-amber-600" aria-hidden="true" />
                                Action needed
                              </span>
                            )}
                            {item.resolved_at && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Resolved
                              </span>
                            )}
                          </div>
                          {item.created_at && (
                            <span className="shrink-0 text-[11px] text-gray-400">
                              {relativeInboxTime(item.created_at)}
                            </span>
                          )}
                        </div>
                        <p className={`truncate text-sm ${unread ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                          {item.title}
                        </p>
                        {item.body && (
                          <p className="line-clamp-1 text-xs text-gray-500">{item.body}</p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </PageCard>

        {/* Right Pane: Detail View */}
        <PageCard className={`${mobileDetailOpen ? 'block' : 'hidden lg:block'} flex flex-col justify-between`}>
          {selectedItem ? (() => {
            const meta = categoryMeta(selectedItem.category);
            const unread = !selectedItem.read_at;
            const actionNeeded = isActionNeeded(selectedItem);

            return (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={handleBackToList}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 lg:hidden"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Back to Inbox
                </button>

                <div className="space-y-2 border-b border-gray-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONE_CLASSES[meta.tone] ?? TONE_CLASSES.gray}`}>
                      {meta.label}
                    </span>
                    {actionNeeded && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        Action needed
                      </span>
                    )}
                    {selectedItem.resolved_at && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 size={12} aria-hidden="true" />
                        Resolved
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold tracking-tight text-gray-900">
                    {selectedItem.title}
                  </h2>
                  {selectedItem.created_at && (
                    <p className="text-xs text-gray-500">
                      {displayDate(selectedItem.created_at, true) || relativeInboxTime(selectedItem.created_at)}
                    </p>
                  )}
                </div>

                <div className="whitespace-pre-line text-sm leading-6 text-gray-700">
                  {selectedItem.body || 'No additional details.'}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-gray-100 pt-4">
                  {selectedItem.action_url && (
                    <Link
                      to={selectedItem.action_url}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-heroes-green px-4 text-xs font-semibold text-church-primary-foreground shadow-sm transition hover:opacity-90"
                    >
                      {selectedItem.action_label || 'Open'}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}

                  {actionNeeded && (
                    <button
                      type="button"
                      onClick={() => inbox?.resolveItem(selectedItem.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Mark resolved
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => inbox?.markRead(selectedItem.id, unread)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    {unread ? (
                      <>
                        <MailOpen size={14} aria-hidden="true" />
                        Mark as read
                      </>
                    ) : (
                      <>
                        <Mail size={14} aria-hidden="true" />
                        Mark as unread
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })() : (
            <div className="flex h-full min-h-60 flex-col items-center justify-center text-center text-gray-500">
              <InboxIcon size={28} aria-hidden="true" className="text-gray-300" />
              <p className="mt-2 text-sm font-medium text-gray-600">Select a message to view details</p>
            </div>
          )}
        </PageCard>
      </div>
    </PageShell>
  );
}
