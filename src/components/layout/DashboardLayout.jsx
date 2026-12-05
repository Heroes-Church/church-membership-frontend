import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import ChurchBrand from '../common/ChurchBrand';
import AdminSidebar from '../admin/AdminSidebar';
import AdminSidebarSkeleton from '../admin/AdminSidebarSkeleton';
import { getJson } from '../../services/api';

const DashboardLayout = () => {
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoadingCurrentUser, setIsLoadingCurrentUser] = useState(() =>
    Boolean(localStorage.getItem('token'))
  );
  const [navigationError, setNavigationError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      return;
    }

    const loadCurrentUser = async () => {
      try {
        const data = await getJson('/api/v1/auth/me', { token });

        setCurrentUser(data.user ? {
          ...data.user,
          effectivePermissions: Array.isArray(data.effective_permissions) ? data.effective_permissions : [],
        } : null);
        setNavigationError('');
        setIsLoadingCurrentUser(false);
      } catch (error) {
        setCurrentUser(null);
        setNavigationError(
          error instanceof Error
            ? error.message
            : 'Could not load role-based navigation.'
        );
        setIsLoadingCurrentUser(false);
      }
    };

    void loadCurrentUser();
  }, []);

  const isAdmin = currentUser?.roles?.includes('Admin') || false;
  const canViewMembers = currentUser?.effectivePermissions.includes('members.view');
  const canManageMembers = canViewMembers || currentUser?.effectivePermissions.includes('members.create');

  const pageTitles = {
    '/dashboard': 'Dashboard',
    '/members': 'Members',
    '/admin/members': 'Member Management',
    '/admin/attendance': 'Attendance',
    '/admin/audit-logs': 'Audit Logs',
    '/admin/access': 'Roles & Permissions',
    '/settings': 'Settings',
  };
  const pageTitle =
    pageTitles[location.pathname] ||
    location.pathname.split('/').filter(Boolean).pop() ||
    'Dashboard';

  return (
    <div className="flex h-screen w-full bg-gray-50 font-sans">
      {isLoadingCurrentUser ? (
        <AdminSidebarSkeleton />
      ) : isAdmin ? (
        <AdminSidebar user={currentUser} />
      ) : (
        <aside className="flex h-screen w-16 sm:w-56 shrink-0 flex-col border-r border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-1 py-6 sm:px-6 text-center">
            <ChurchBrand logoOnly />
          </div>

          <nav aria-label="Main navigation" className="flex-1 p-1 sm:p-4">
            <Link
              to="/dashboard"
              aria-current={
                location.pathname === '/dashboard' ? 'page' : undefined
              }
              aria-label="Dashboard" className={`mb-2 block rounded-md px-1 py-3 text-center text-[10px] sm:p-3 sm:text-left sm:text-base font-medium transition-colors ${
                location.pathname === '/dashboard'
                  ? 'bg-heroes-light text-heroes-green'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Dashboard
            </Link>

            {canManageMembers && (
              <Link
                to="/admin/members"
                aria-current={
                  location.pathname === '/admin/members' ? 'page' : undefined
                }
                className={`block rounded-md px-1 py-3 text-center text-[10px] sm:p-3 sm:text-left sm:text-base font-medium transition-colors ${
                  location.pathname === '/admin/members'
                    ? 'bg-heroes-light text-heroes-green'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Member Management
              </Link>
            )}

            {navigationError && (
              <p className="mt-4 px-3 text-xs text-red-700" role="status">
                Your role-based navigation could not be loaded: {navigationError}
              </p>
            )}
          </nav>
        </aside>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm sm:px-8">
          <h1 className="text-xl font-semibold capitalize text-gray-800">
            {pageTitle}
          </h1>
        </header>

        <main className="thin-scrollbar flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:p-8">
          <Outlet context={{ currentUser, isLoadingCurrentUser }} />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
