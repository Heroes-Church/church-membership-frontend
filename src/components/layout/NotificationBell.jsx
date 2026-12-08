import { useMemo } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoryMeta, isActionNeeded, relativeInboxTime } from '../../services/inboxState';

const NotificationBell = ({
  items = [],
  unreadCount = 0,
  isOpen,
  onToggle,
  onClose,
  onSelectItem,
}) => {
  const recentItems = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    const unread = list.filter((item) => !item.read_at);
    const read = list.filter((item) => item.read_at);
    return [...unread, ...read].slice(0, 5);
  }, [items]);

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
      >
        <Bell aria-hidden="true" size={18} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Recent notifications"
          className="absolute right-0 top-11 z-50 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-800 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <p className="text-xs font-semibold text-gray-900">Notifications</p>
            {unreadCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                {unreadCount} unread
              </span>
            )}
          </div>

          {recentItems.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
              <CheckCircle2 size={20} aria-hidden="true" className="text-emerald-600" />
              <p className="text-xs font-medium text-gray-700">You&apos;re all caught up!</p>
              <p className="text-[11px] text-gray-500">No new notifications right now.</p>
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
              {recentItems.map((item) => {
                const unread = !item.read_at;
                const actionNeeded = isActionNeeded(item);
                const meta = categoryMeta(item.category);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                        unread ? 'bg-emerald-50/40' : ''
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          unread ? 'bg-heroes-green' : 'bg-transparent'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-xs ${unread ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-500">
                          <span>{meta.label}</span>
                          {actionNeeded && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-700">Action needed</span>
                            </>
                          )}
                          {item.created_at && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{relativeInboxTime(item.created_at)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-gray-100 bg-gray-50/70 px-4 py-2.5 text-center">
            <Link
              to="/inbox"
              onClick={onClose}
              className="text-xs font-semibold text-heroes-green hover:underline"
            >
              View all in Inbox
            </Link>
          </div>
        </div>
      )}
    </>
  );
};

export default NotificationBell;
