import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import ChurchBrand from '../common/ChurchBrand';
import AdminSidebar from '../admin/AdminSidebar';
import AdminSidebarSkeleton from '../admin/AdminSidebarSkeleton';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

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
      return undefined;
    }

    const controller = new AbortController();

    const loadCurrentUser = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Could not load your account role.');
        }

        setCurrentUser(data.user || null);
        setNavigationError('');
        setIsLoadingCurrentUser(false);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setCurrentUser(null);
          setNavigationError(
            error instanceof Error
              ? error.message
              : 'Could not load role-based navigation.'
          );
          setIsLoadingCurrentUser(false);
        }
      }
    };

    void loadCurrentUser();

    return () => controller.abort();
  }, []);

  const isAdmin = currentUser?.roles?.includes('Admin') || false;
  const canViewMembers =
    isAdmin || currentUser?.roles?.includes('Leader') || false;

  const pageTitles = {
    '/dashboard': 'Dashboard',
    '/members': 'Members',
    '/admin/members': 'Newcomers',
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
        <aside className="flex h-screen w-56 shrink-0 flex-col border-r border-gray-200 bg-white">
          <div className="border-b border-gray-100 p-6 text-center">
            <ChurchBrand />
          </div>

          <nav aria-label="Main navigation" className="flex-1 p-4">
            <Link
              to="/dashboard"
              aria-current={
                location.pathname === '/dashboard' ? 'page' : undefined
              }
              className={`mb-2 block rounded-md p-3 font-medium transition-colors ${
                location.pathname === '/dashboard'
                  ? 'bg-heroes-light text-heroes-green'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Dashboard
            </Link>

            {canViewMembers && (
              <Link
                to="/members"
                aria-current={
                  location.pathname === '/members' ? 'page' : undefined
                }
                className={`block rounded-md p-3 font-medium transition-colors ${
                  location.pathname === '/members'
                    ? 'bg-heroes-light text-heroes-green'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Member Directory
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
        <header className="z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-8 shadow-sm">
          <h1 className="text-xl font-semibold capitalize text-gray-800">
            {pageTitle}
          </h1>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto p-8">
          <Outlet context={{ currentUser, isLoadingCurrentUser }} />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;