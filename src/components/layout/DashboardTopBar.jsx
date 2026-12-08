import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { permitsRoute } from '../../services/authorization';

function getBreadcrumbItems(pathname) {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/dashboard') return [{ label: 'Dashboard' }];

  const routes = [
    ['/admin/attendance/kiosk', 'Attendance Kiosk'],
    ['/admin/members', 'Member Management'],
    ['/admin/attendance', 'Attendance'],
    ['/admin/access', 'Roles & Permissions'],
    ['/admin/audit-logs', 'Audit Logs'],
    ['/admin/ministries', 'Ministry Management'],
    ['/members', 'Member Directory'],
    ['/church-id', 'Church ID'],
    ['/profile', 'View Profile'],
    ['/settings', 'Church Settings'],
    ['/account/link-requests', 'Account Link Requests'],
  ];
  const route = routes.find(
    ([routePath]) => path === routePath || path.startsWith(`${routePath}/`),
  );
  const label = route?.[1] || 'Page';
  const crumbs = [{ label: 'Dashboard', to: '/dashboard' }];
  if (path === '/admin/attendance/kiosk') {
    crumbs.push({ label: 'Attendance', to: '/admin/attendance' });
  }
  crumbs.push({ label });
  return crumbs;
}

const DashboardTopBar = ({
  currentUser,
  isSidebarCollapsed,
  onToggleSidebar,
  onOpenSearch,
  onLogout,
  signingOut,
  hasSession,
}) => {
  const location = useLocation();
  const [openPopover, setOpenPopover] = useState(null);
  const notificationsRef = useRef(null);
  const accountRef = useRef(null);
  const userName =
    typeof currentUser?.name === 'string' && currentUser.name.trim()
      ? currentUser.name.trim()
      : 'Account';
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const breadcrumbs = getBreadcrumbItems(location.pathname);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (
        !notificationsRef.current?.contains(event.target) &&
        !accountRef.current?.contains(event.target)
      ) {
        setOpenPopover(null);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpenPopover(null);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  return (
    <header className="z-30 flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-3 text-gray-800 shadow-sm sm:gap-4 sm:px-6">
      <button
        type="button"
        onClick={() => {
          setOpenPopover(null);
          onToggleSidebar();
        }}
        aria-label={
          isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
        }
        aria-expanded={!isSidebarCollapsed}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
      >
        {isSidebarCollapsed ? (
          <PanelLeftOpen aria-hidden="true" size={18} />
        ) : (
          <PanelLeftClose aria-hidden="true" size={18} />
        )}
      </button>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 flex-1 sm:block">
        <ol className="flex min-w-0 items-center gap-2 text-sm text-gray-500">
          {breadcrumbs.map((item, index) => (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">
              {index > 0 && <ChevronRight aria-hidden="true" size={14} className="shrink-0 text-gray-400" />}
              {item.to ? (
                <Link
                  to={item.to}
                  className="truncate hover:text-gray-800"
                  onClick={() => setOpenPopover(null)}
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="truncate font-medium text-gray-800">
                  {item.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <button
        type="button"
        onClick={() => {
          setOpenPopover(null);
          onOpenSearch();
        }}
        aria-label="Search pages"
        className="ml-auto flex h-9 min-w-9 items-center justify-center gap-2 rounded-lg border border-gray-200 px-2.5 text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green sm:w-56 sm:justify-start"
      >
        <Search aria-hidden="true" size={16} className="shrink-0" />
        <span className="hidden flex-1 truncate text-left text-xs sm:block">
          Search pages...
        </span>
        <kbd className="hidden shrink-0 rounded border border-gray-200 px-1 py-0.5 text-[9px] text-gray-400 sm:inline">
          Ctrl K
        </kbd>
      </button>

      <div className="relative" ref={notificationsRef}>
        <button
          type="button"
          onClick={() =>
            setOpenPopover((open) =>
              open === 'notifications' ? null : 'notifications',
            )
          }
          aria-label="Notifications"
          aria-expanded={openPopover === 'notifications'}
          aria-haspopup="true"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
        >
          <Bell aria-hidden="true" size={18} />
        </button>
        {openPopover === 'notifications' && (
          <div
            role="status"
            className="absolute right-0 top-11 z-50 w-64 rounded-lg border border-gray-200 bg-white p-4 text-xs text-gray-600 shadow-xl"
          >
            Notifications are not available yet.
          </div>
        )}
      </div>

      <div className="relative shrink-0" ref={accountRef}>
        <button
          type="button"
          aria-label="Open account menu"
          aria-expanded={openPopover === 'account'}
          aria-haspopup="menu"
          onClick={() =>
            setOpenPopover((open) => (open === 'account' ? null : 'account'))
          }
          className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-heroes-green text-xs font-semibold text-church-primary-foreground ring-1 ring-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
        >
          {initials || 'A'}
          <ChevronDown
            aria-hidden="true"
            size={10}
            className="absolute bottom-0 right-0 rounded-full bg-gray-200 text-gray-700"
          />
        </button>
        {openPopover === 'account' && (
          <div
            role="menu"
            aria-label="Account menu"
            className="absolute right-0 top-11 z-50 w-60 rounded-lg border border-gray-200 bg-white p-2 text-gray-800 shadow-xl"
          >
          <div className="border-b border-gray-100 px-3 py-2">
            <p className="truncate text-xs font-semibold">{userName}</p>
            {currentUser?.email && (
              <p className="mt-0.5 truncate text-[10px] text-gray-500">
                {currentUser.email}
              </p>
            )}
          </div>
          <Link
            role="menuitem"
            to="/profile"
            onClick={() => setOpenPopover(null)}
            className="mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-xs text-gray-700 hover:bg-heroes-light hover:text-heroes-dark"
          >
            <CircleUserRound aria-hidden="true" size={14} />
            View profile
          </Link>
          {permitsRoute(currentUser, '/settings') && (
            <Link
              role="menuitem"
              to="/settings"
              onClick={() => setOpenPopover(null)}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-xs text-gray-700 hover:bg-heroes-light hover:text-heroes-dark"
            >
              <Settings aria-hidden="true" size={14} />
              Church settings
            </Link>
          )}
          {hasSession && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenPopover(null);
                onLogout();
              }}
              disabled={signingOut}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-gray-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
            >
              <LogOut aria-hidden="true" size={14} />
              {signingOut ? 'Signing out...' : 'Log out'}
            </button>
          )}
          </div>
        )}
      </div>
    </header>
  );
};

export default DashboardTopBar;
