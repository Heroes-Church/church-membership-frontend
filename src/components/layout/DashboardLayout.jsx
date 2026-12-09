import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bot,
  CalendarDays,
  ChevronDown,
  CircleUserRound,
  HandHeart,
  HeartHandshake,
  IdCard,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';
import ChurchBrand from '../common/ChurchBrand';
import AlertDialog from '../common/AlertDialog';
import { PageSkeleton } from '../common/PageLayout';
import AdminSidebar from '../admin/AdminSidebar';
import { adminNavigationSections } from '../admin/adminNavigation';
import DashboardTopBar from './DashboardTopBar';
import GlobalSearchDialog from './GlobalSearchDialog';
import { useAuthorization } from '../../hooks/useAuthorization';
import { useInbox } from '../../hooks/useInbox';
import { permitsRoute, workspaceRoutes } from '../../services/authorization';
import { getToken } from '../../services/api';

const getSearchItems = (user, hasWorkspace) => {
  if (!hasWorkspace) {
    return [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, group: 'Main' },
      { label: 'Inbox', to: '/inbox', icon: Inbox, group: 'Main' },
      ...(permitsRoute(user, '/church-id')
        ? [{ label: 'My Church ID', to: '/church-id', icon: IdCard, group: 'Main' }]
        : []),
      ...(permitsRoute(user, '/my-ministries')
        ? [{ label: 'My Ministries', to: '/my-ministries', icon: HandHeart, group: 'My Church Life' }]
        : []),
      ...(permitsRoute(user, '/my-lighthouse')
        ? [{ label: 'My Lighthouse', to: '/my-lighthouse', icon: UsersRound, group: 'My Church Life' }]
        : []),
      ...(permitsRoute(user, '/profile')
        ? [{ label: 'Profile', to: '/profile', icon: CircleUserRound, group: 'Account' }]
        : []),
      ...(permitsRoute(user, '/admin/members')
        ? [{ label: 'Member Management', to: '/admin/members', icon: UserRoundPlus, group: 'Navigation' }]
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
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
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
  const inbox = useInbox(currentUser, hasWorkspace);
  const canOpenRoute = permitsRoute(currentUser, location.pathname);
  const isAttendanceKiosk =
    location.pathname.toLowerCase().replace(/\/+$/, '') ===
    '/admin/attendance/kiosk';
  const searchItems = getSearchItems(currentUser, hasWorkspace);

  function requestSignOut() {
    if (signingOut) return;
    setConfirmSignOutOpen(true);
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      setConfirmSignOutOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      setConfirmSignOutOpen(false);
      navigate('/', {
        replace: true,
        state: error?.status === 401 ? undefined : { logoutUnconfirmed: true },
      });
    } finally {
      setSigningOut(false);
    }
  }

  const signOutDialog = (
    <AlertDialog
      open={confirmSignOutOpen}
      onClose={() => {
        if (!signingOut) setConfirmSignOutOpen(false);
      }}
      onConfirm={handleSignOut}
      title="Sign out?"
      description="You will need to sign in again to access your account."
      confirmLabel={signingOut ? 'Signing out…' : 'Sign out'}
      cancelLabel="Cancel"
      variant="warning"
    />
  );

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
    return (
      <>
        <Outlet context={{ currentUser, signOut: requestSignOut }} />
        {signOutDialog}
      </>
    );
  }

  return (
    <div className="flex h-screen w-full bg-gray-50 font-sans">
      {isLoadingCurrentUser ? (
        <aside
          aria-label="Primary navigation"
          className={`relative z-20 h-screen shrink-0 p-2 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isSidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="flex h-full flex-col overflow-visible rounded-xl border border-gray-200 bg-white">
            <div className="flex h-12 shrink-0 items-center justify-center border-b border-gray-100 px-2">
              <ChurchBrand logoOnly compact={isSidebarCollapsed} />
            </div>
          </div>
        </aside>
      ) : hasWorkspace ? (
        <AdminSidebar
          user={workspaceUser}
          isCollapsed={isSidebarCollapsed}
          onLogout={requestSignOut}
          signingOut={signingOut}
          inboxUnreadCount={inbox.counts.unread}
        />
      ) : (() => {
        const isCompact = isSidebarCollapsed;
        const userName =
          typeof currentUser?.name === 'string' && currentUser.name.trim()
            ? currentUser.name.trim()
            : 'Member';
        const userEmail =
          typeof currentUser?.email === 'string' && currentUser.email.trim()
            ? currentUser.email.trim()
            : 'Account';
        const initials = userName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join('');
        const closeDetailsMenu = (event) => {
          const details = event.currentTarget.closest('details');
          if (details) details.open = false;
        };

        return (
          <aside
            aria-label="Primary navigation"
            className={`relative z-20 h-screen shrink-0 p-2 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              isCompact ? 'w-16' : 'w-64'
            }`}
          >
            <div className="flex h-full flex-col overflow-visible rounded-xl border border-gray-200 bg-white">
              <div
                className={`flex h-12 shrink-0 items-center border-b border-gray-100 ${
                  isCompact ? 'justify-center px-2' : 'px-3'
                }`}
              >
                {isCompact ? (
                  <ChurchBrand
                    className="flex w-full items-center justify-center"
                    logoOnly
                    compact
                  />
                ) : (
                  <ChurchBrand
                    inline
                    className="min-w-0 flex-1 text-[13px] font-semibold text-gray-900"
                  />
                )}
              </div>

              <nav aria-label="Main navigation" className="thin-scrollbar flex-1 overflow-y-auto px-2 py-3">
                {[
                  {
                    title: 'Main',
                    items: [
                      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
                      ...(permitsRoute(currentUser, '/church-id')
                        ? [{ label: 'My Church ID', to: '/church-id', icon: IdCard }]
                        : []),
                      { label: 'Inbox', to: '/inbox', icon: Inbox, badge: inbox.counts.unread },
                    ],
                  },
                  {
                    title: 'My Church Life',
                    dividerBefore: true,
                    items: [
                      { label: 'My Ministries', to: '/my-ministries', icon: HandHeart },
                      { label: 'My Lighthouse', to: '/my-lighthouse', icon: UsersRound },
                      { label: 'Events', to: null, icon: CalendarDays },
                      { label: 'Announcements', to: null, icon: Megaphone },
                    ],
                  },
                  {
                    title: 'Care & Support',
                    dividerBefore: true,
                    items: [
                      { label: 'Prayer & Counseling', to: null, icon: HeartHandshake },
                      { label: 'ChatBot', to: null, icon: Bot },
                    ],
                  },
                ].map((section) => (
                  <section
                    key={section.title}
                    className={section.dividerBefore ? 'mt-3 border-t border-gray-100 pt-3' : ''}
                  >
                    {!isCompact && (
                      <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        {section.title}
                      </p>
                    )}
                    <div className="space-y-0.5">
                      {section.items.map(({ label, to, icon: Icon, badge }) => (
                        to ? (
                          <Link
                            key={label}
                            to={to}
                            aria-current={location.pathname === to ? 'page' : undefined}
                            aria-label={isCompact ? label : undefined}
                            title={isCompact ? label : undefined}
                            className={`flex h-9 items-center rounded-md text-[12px] font-medium transition-colors ${
                              isCompact ? 'justify-center px-1' : 'gap-2.5 px-2.5'
                            } ${
                              location.pathname === to
                                ? 'bg-heroes-light text-heroes-green'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            <Icon aria-hidden="true" size={15} className="shrink-0" />
                            {!isCompact && (
                              <>
                                <span className="min-w-0 flex-1 truncate">{label}</span>
                                {badge > 0 && (
                                  <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold leading-none text-amber-800">
                                    {badge > 99 ? '99+' : badge}
                                  </span>
                                )}
                              </>
                            )}
                          </Link>
                        ) : (
                          <span
                            key={label}
                            title={isCompact ? `${label} (coming soon)` : 'Coming soon'}
                            aria-disabled="true"
                            className={`flex h-9 items-center rounded-md text-[12px] text-gray-400 ${
                              isCompact ? 'justify-center px-1' : 'gap-2.5 px-2.5'
                            }`}
                          >
                            <Icon aria-hidden="true" size={15} className="shrink-0" />
                            {!isCompact && (
                              <>
                                <span className="min-w-0 flex-1 truncate">{label}</span>
                                <span className="shrink-0 rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-gray-400">
                                  Soon
                                </span>
                              </>
                            )}
                          </span>
                        )
                      ))}
                    </div>
                  </section>
                ))}
              </nav>

              <div className="shrink-0 border-t border-gray-100 p-2">
                <Link
                  to="/profile"
                  aria-current={location.pathname === '/profile' ? 'page' : undefined}
                  aria-label={isCompact ? 'Profile' : undefined}
                  title={isCompact ? 'Profile' : undefined}
                  className={`mb-2 flex h-9 items-center rounded-md text-[12px] font-medium transition-colors ${
                    isCompact ? 'justify-center px-1' : 'gap-2.5 px-2.5'
                  } ${
                    location.pathname === '/profile'
                      ? 'bg-heroes-light text-heroes-green'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <CircleUserRound aria-hidden="true" size={15} className="shrink-0" />
                  {!isCompact && 'Profile'}
                </Link>
                <details className="group relative">
                  <summary
                    aria-label={`Account menu for ${userName}`}
                    title={isCompact ? userName : undefined}
                    className={`flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-gray-200 p-1.5 transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green [&::-webkit-details-marker]:hidden ${
                      isCompact ? 'justify-center' : 'gap-2'
                    }`}
                  >
                    <span className="relative block shrink-0">
                      {currentUser?.avatar_url ? (
                        <img
                          src={currentUser.avatar_url}
                          alt=""
                          className="h-8 w-8 rounded-full object-cover"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-heroes-light text-[11px] font-semibold text-heroes-green"
                        >
                          {initials || 'M'}
                        </span>
                      )}
                      <span
                        aria-label="Signed in"
                        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                      />
                    </span>
                    {!isCompact && (
                      <>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-[12px] font-semibold leading-4 text-gray-900">
                            {userName}
                          </span>
                          <span className="block truncate text-[11px] leading-4 text-gray-500">
                            {userEmail}
                          </span>
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          size={14}
                          className="shrink-0 text-gray-400 transition-transform group-open:rotate-180"
                        />
                      </>
                    )}
                  </summary>

                  <div
                    className={`absolute bottom-[calc(100%+0.5rem)] z-[70] w-60 rounded-lg border border-gray-200 bg-white p-1.5 text-gray-800 shadow-xl ${
                      isCompact ? 'left-[calc(100%+0.5rem)]' : 'left-0'
                    }`}
                  >
                    <div className="border-b border-gray-100 px-2.5 py-2">
                      <p className="truncate text-[12px] font-semibold">{userName}</p>
                      <p className="mt-0.5 truncate text-[11px] text-gray-500">
                        {userEmail}
                      </p>
                    </div>
                    {permitsRoute(currentUser, '/profile') && (
                      <Link
                        to="/profile"
                        onClick={closeDetailsMenu}
                        className="mt-1 flex h-8 items-center gap-2 rounded-md px-2.5 text-[12px] text-gray-700 hover:bg-gray-50"
                      >
                        <CircleUserRound aria-hidden="true" size={14} />
                        View profile
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={(event) => {
                        closeDetailsMenu(event);
                        requestSignOut();
                      }}
                      disabled={signingOut}
                      className="mt-1 flex h-8 w-full items-center gap-2 border-t border-gray-100 px-2.5 pt-1 text-left text-[12px] text-gray-700 hover:text-red-700 disabled:opacity-60"
                    >
                      <LogOut aria-hidden="true" size={14} />
                      {signingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </div>
                </details>
              </div>
            </div>
          </aside>
        );
      })()}

      <div className="flex flex-1 flex-col overflow-hidden">
        <DashboardTopBar
          currentUser={currentUser}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() =>
            setIsSidebarCollapsed((current) => !current)
          }
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogout={requestSignOut}
          signingOut={signingOut}
          hasSession={Boolean(getToken())}
          inbox={inbox}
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
          {status === 'authenticated' && canOpenRoute && <Outlet context={{ currentUser, isLoadingCurrentUser, hasWorkspace, inbox }} />}
        </main>
      </div>
      <GlobalSearchDialog
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        items={searchItems}
      />
      {signOutDialog}
    </div>
  );
};

export default DashboardLayout;
