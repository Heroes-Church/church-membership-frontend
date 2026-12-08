import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CircleUserRound,
  IdCard,
  LayoutDashboard,
  Search,
  UserRoundPlus,
} from 'lucide-react';
import ChurchBrand from '../common/ChurchBrand';
import { PageSkeleton } from '../common/PageLayout';
import AdminSidebar from '../admin/AdminSidebar';
import { adminNavigationSections } from '../admin/adminNavigation';
import DashboardTopBar from './DashboardTopBar';
import GlobalSearchDialog from './GlobalSearchDialog';
import { useAuthorization } from '../../hooks/useAuthorization';
import { permitsRoute, workspaceRoutes } from '../../services/authorization';
import { getToken } from '../../services/api';

const getSearchItems = (user, hasWorkspace) => {
  if (!hasWorkspace) {
    return [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      ...(permitsRoute(user, '/admin/members')
        ? [{ label: 'Member Management', to: '/admin/members', icon: UserRoundPlus }]
        : []),
    ];
  }

  return [
    ...adminNavigationSections.flatMap((section) =>
      section.items
        .filter(({ to }) => to && permitsRoute(user, to))
        .map(({ label, to, icon }) => ({
          label,
          to,
          icon,
          group: section.title || 'Navigation',
        })),
    ),
  ];
};

const getPageSkeletonVariant = (pathname) => {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/dashboard') return 'dashboard';
  if (path === '/profile') return 'profile';
  if (path === '/settings') return 'form';
  if (path === '/admin/attendance/kiosk') return 'form';
  if (
    ['/admin/members', '/admin/attendance', '/admin/access', '/admin/audit-logs', '/members']
      .some((route) => path === route || path.startsWith(`${route}/`))
  ) {
    return 'table';
  }
  return 'content';
};

const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() =>
    window.matchMedia('(max-width: 639px)').matches,
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const {
    status,
    user: currentUser,
    workspaceUser,
    retry,
    signOut,
  } = useAuthorization(location.pathname);
  const isLoadingCurrentUser = status === 'loading';
  const hasWorkspace = workspaceRoutes.some((path) =>
    permitsRoute(workspaceUser, path),
  );
  const canOpenRoute = permitsRoute(currentUser, location.pathname);
  const isAttendanceKiosk =
    location.pathname.toLowerCase().replace(/\/+$/, '') ===
    '/admin/attendance/kiosk';
  const searchItems = getSearchItems(currentUser, hasWorkspace);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch (error) {
      navigate('/', {
        replace: true,
        state: error?.status === 401 ? undefined : { logoutUnconfirmed: true },
      });
    } finally {
      setSigningOut(false);
    }
  }

  useEffect(() => {
    const handleSearchShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleSearchShortcut);
    return () => window.removeEventListener('keydown', handleSearchShortcut);
  }, []);

  if (isAttendanceKiosk && status === 'unauthenticated') {
    return <Navigate to="/" replace />;
  }
  if (isAttendanceKiosk && status === 'authenticated' && canOpenRoute) {
    return <Outlet context={{ currentUser, signOut: handleSignOut }} />;
  }

  return (
    <div className="flex h-screen w-full bg-gray-50 font-sans">
      {isLoadingCurrentUser ? (
        <aside
          aria-label="Primary navigation"
          className={`flex h-screen shrink-0 flex-col border-r border-gray-200 bg-white transition-[width] ${
            isSidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="flex h-[70px] shrink-0 items-center justify-center border-b border-gray-100 px-2">
            <ChurchBrand logoOnly compact={isSidebarCollapsed} />
          </div>
        </aside>
      ) : hasWorkspace ? (
        <AdminSidebar
          user={workspaceUser}
          isCollapsed={isSidebarCollapsed}
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogout={handleSignOut}
          signingOut={signingOut}
        />
      ) : (
        <aside
          className={`flex h-screen shrink-0 flex-col border-r border-gray-200 bg-white transition-[width] ${
            isSidebarCollapsed ? 'w-16' : 'w-56'
          }`}
        >
          <div className="flex h-[70px] shrink-0 items-center justify-center border-b border-gray-100 px-2">
            <ChurchBrand logoOnly compact={isSidebarCollapsed} />
          </div>
          <nav aria-label="Main navigation" className="flex-1 p-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search pages"
              title={isSidebarCollapsed ? 'Search' : undefined}
              className={`mb-2 flex h-9 w-full items-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 ${
                isSidebarCollapsed ? 'justify-center' : 'gap-2 px-2'
              }`}
            >
              <Search aria-hidden="true" size={15} />
              {!isSidebarCollapsed && <span className="text-sm">Search</span>}
            </button>
            <Link
              to="/dashboard"
              aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
              aria-label={isSidebarCollapsed ? 'Dashboard' : undefined}
              title={isSidebarCollapsed ? 'Dashboard' : undefined}
              className={`mb-2 flex min-h-9 items-center rounded-md text-sm font-medium transition-colors ${
                isSidebarCollapsed ? 'justify-center' : 'gap-2 px-2'
              } ${
                location.pathname === '/dashboard'
                  ? 'bg-heroes-light text-heroes-green'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <LayoutDashboard aria-hidden="true" size={15} />
              {!isSidebarCollapsed && 'Dashboard'}
            </Link>
            {permitsRoute(currentUser, '/church-id') && (
              <Link
                to="/church-id"
                aria-current={location.pathname === '/church-id' ? 'page' : undefined}
                aria-label={isSidebarCollapsed ? 'My Church ID' : undefined}
                title={isSidebarCollapsed ? 'My Church ID' : undefined}
                className={`mb-2 flex min-h-9 items-center rounded-md text-sm font-medium transition-colors ${
                  isSidebarCollapsed ? 'justify-center' : 'gap-2 px-2'
                } ${
                  location.pathname === '/church-id'
                    ? 'bg-heroes-light text-heroes-green'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <IdCard aria-hidden="true" size={15} />
                {!isSidebarCollapsed && 'My Church ID'}
              </Link>
            )}

          </nav>
          <div className="shrink-0 border-t border-gray-100 p-2">
            <Link
              to="/profile"
              aria-current={location.pathname === '/profile' ? 'page' : undefined}
              aria-label={isSidebarCollapsed ? 'Profile' : undefined}
              title={isSidebarCollapsed ? 'Profile' : undefined}
              className={`flex min-h-9 items-center rounded-md text-sm font-medium transition-colors ${
                isSidebarCollapsed ? 'justify-center' : 'gap-2 px-2'
              } ${
                location.pathname === '/profile'
                  ? 'bg-heroes-light text-heroes-green'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <CircleUserRound aria-hidden="true" size={15} />
              {!isSidebarCollapsed && 'Profile'}
            </Link>
          </div>
        </aside>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <DashboardTopBar
          currentUser={currentUser}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() =>
            setIsSidebarCollapsed((current) => !current)
          }
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogout={handleSignOut}
          signingOut={signingOut}
          hasSession={Boolean(getToken())}
        />

        <main className="thin-scrollbar flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:p-8">
          {status === 'loading' && (
            <PageSkeleton
              label="Loading page"
              variant={getPageSkeletonVariant(location.pathname)}
            />
          )}
          {status === 'unauthenticated' && <p role="status"><Link to="/" className="underline">Sign in</Link> to continue.</p>}
          {status === 'error' && <p role="alert">Unable to verify access. <button type="button" onClick={retry} className="underline">Try again</button></p>}
          {(status === 'unauthorized' || (status === 'authenticated' && !canOpenRoute)) &&
            <p role="alert">Your account does not have access to this page. <Link to="/dashboard" className="underline">Dashboard</Link></p>}
          {status === 'authenticated' && canOpenRoute && <Outlet context={{ currentUser, isLoadingCurrentUser }} />}
        </main>
      </div>
      <GlobalSearchDialog
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        items={searchItems}
      />
    </div>
  );
};

export default DashboardLayout;
