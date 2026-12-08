import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CircleUserRound, IdCard, LayoutDashboard, LogOut } from 'lucide-react';
import ChurchBrand from '../common/ChurchBrand';
import AdminSidebar from '../admin/AdminSidebar';
import AdminSidebarSkeleton from '../admin/AdminSidebarSkeleton';
import { useAuthorization } from '../../hooks/useAuthorization';
import { permitsRoute, workspaceRoutes } from '../../services/authorization';

const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const { status, user: currentUser, workspaceUser, retry, signOut } = useAuthorization(location.pathname);
  const isLoadingCurrentUser = status === 'loading';
  const hasWorkspace = workspaceRoutes.some(path => permitsRoute(workspaceUser, path));
  const canOpenRoute = permitsRoute(currentUser, location.pathname);
  const kiosk = location.pathname.toLowerCase().replace(/\/+$/, '') === '/admin/attendance/kiosk';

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

  if (kiosk && status === 'unauthenticated') return <Navigate to="/" replace />;
  if (kiosk && status === 'authenticated' && canOpenRoute) {
    return <Outlet context={{ currentUser, signOut: handleSignOut }} />;
  }
  const pageTitles = {
    '/dashboard': 'Dashboard',
    '/profile': 'My Profile',
    '/church-id': 'My Church ID',
    '/account/link-requests': 'My Account',
    '/members': 'Members',
    '/admin/members': 'Member Management',
    '/admin/attendance': 'Attendance',
    '/admin/audit-logs': 'Audit Logs',
    '/admin/access': 'Roles & Permissions',
    '/settings': 'Settings',
  };
  const pageTitle = location.pathname.startsWith('/admin/ministries') ? 'Ministry Management' :
    pageTitles[location.pathname] ||
    location.pathname.split('/').filter(Boolean).pop() ||
    'Dashboard';

  return (
    <div className="flex h-screen w-full bg-gray-50 font-sans">
      {isLoadingCurrentUser && !workspaceUser ? (
        <AdminSidebarSkeleton />
      ) : hasWorkspace ? (
        <AdminSidebar user={workspaceUser} />
      ) : (
        <aside className="flex h-screen w-16 shrink-0 flex-col border-r border-gray-200 bg-white sm:w-56">
          <div className="border-b border-gray-100 px-2 py-6 text-center sm:px-6">
            <div className="sm:hidden"><ChurchBrand logoOnly compact /></div>
            <div className="hidden sm:block"><ChurchBrand logoOnly /></div>
          </div>

          <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-4">
            <Link
              to="/dashboard"
              aria-current={
                location.pathname === '/dashboard' ? 'page' : undefined
              }
              className={`mb-2 flex items-center justify-center gap-2 rounded-md p-3 font-medium transition-colors sm:justify-start ${
                location.pathname === '/dashboard'
                  ? 'bg-heroes-light text-heroes-green'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <LayoutDashboard size={18} className="shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Dashboard</span>
            </Link>
            {currentUser && (
              <Link
                to="/profile"
                aria-current={location.pathname === '/profile' ? 'page' : undefined}
                className={`mb-2 flex items-center justify-center gap-2 rounded-md p-3 font-medium transition-colors sm:justify-start ${
                  location.pathname === '/profile'
                    ? 'bg-heroes-light text-heroes-green'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <CircleUserRound size={18} className="shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">My Profile</span>
              </Link>
            )}
            {currentUser?.modules?.church_id && (
              <Link
                to="/church-id"
                aria-current={location.pathname === '/church-id' ? 'page' : undefined}
                className={`mb-2 flex items-center justify-center gap-2 rounded-md p-3 font-medium transition-colors sm:justify-start ${
                  location.pathname === '/church-id'
                    ? 'bg-heroes-light text-heroes-green'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <IdCard size={18} className="shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">My Church ID</span>
              </Link>
            )}

          </nav>
        </aside>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm sm:px-8">
          {location.pathname.startsWith('/admin/ministries') ? <p className="text-sm font-semibold text-gray-700">{pageTitle}</p> :
          <h1 className="text-xl font-semibold capitalize text-gray-800">
            {pageTitle}
          </h1>}
          {currentUser && (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="ml-auto inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-heroes-dark hover:bg-heroes-light disabled:opacity-60"
            >
              <LogOut size={16} aria-hidden="true" />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          )}
        </header>

        <main className="thin-scrollbar flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:p-8">
          {status === 'loading' && <p role="status">Checking access…</p>}
          {status === 'unauthenticated' && <p role="status"><Link to="/" className="underline">Sign in</Link> to continue.</p>}
          {status === 'error' && <p role="alert">Unable to verify access. <button type="button" onClick={retry} className="underline">Try again</button></p>}
          {(status === 'unauthorized' || (status === 'authenticated' && !canOpenRoute)) &&
            <p role="alert">Your account does not have access to this page. <Link to="/dashboard" className="underline">Dashboard</Link></p>}
          {status === 'authenticated' && canOpenRoute && <Outlet context={{ currentUser, isLoadingCurrentUser }} />}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
