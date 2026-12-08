import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  CircleUserRound,
  LogOut,
  Settings,
} from 'lucide-react';
import ChurchBrand from '../common/ChurchBrand';
import { permitsRoute } from '../../services/authorization';
import CollapsedSidebarFlyout from './CollapsedSidebarFlyout';
import { adminNavigationSections } from './adminNavigation';

const getSectionId = (title) =>
  `admin-section-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

const getVisibleItems = (section, user) =>
  section.items.filter(({ to }) => !to || permitsRoute(user, to));

const closeDetailsMenu = (event) => {
  const details = event.currentTarget.closest('details');
  if (details) details.open = false;
};

const findActiveSection = (pathname) =>
  adminNavigationSections.find(
    (section) =>
      section.title &&
      section.collapsible !== false &&
      section.items.some(
        ({ to }) =>
          to &&
          (pathname === to || pathname.startsWith(`${to}/`)),
      ),
  );

const AdminSidebar = ({
  user,
  isCollapsed,
  onLogout,
  signingOut,
  inboxUnreadCount = 0,
}) => {
  const location = useLocation();
  const [expandedSections, setExpandedSections] = useState(() => {
    const expanded = new Set(
      adminNavigationSections
        .filter((section) => section.title && section.defaultExpanded)
        .map((section) => section.title),
    );
    const activeSection = findActiveSection(location.pathname);
    if (activeSection) expanded.add(activeSection.title);
    return expanded;
  });
  const [flyout, setFlyout] = useState(null);
  const [flyoutPosition, setFlyoutPosition] = useState(null);
  const closeTimer = useRef(null);
  const flyoutRef = useRef(null);
  const flyoutTriggerRef = useRef(null);
  const isCompact = isCollapsed;
  const userName =
    typeof user?.name === 'string' && user.name.trim()
      ? user.name.trim()
      : 'Administrator';
  const userEmail =
    typeof user?.email === 'string' && user.email.trim()
      ? user.email.trim()
      : 'Account';
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const closeFlyout = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setFlyout(null);
    setFlyoutPosition(null);
  };

  const scheduleFlyoutClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(closeFlyout, 150);
  };

  const openFlyout = (section, event) => {
    if (section.collapsible === false) return;
    const items = getVisibleItems(section, user);
    if (!section.title || !items.length) return;

    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }

    const trigger = event.currentTarget;
    const bounds = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(
      window.innerHeight - 16,
      items.length * 36 + 58,
    );

    flyoutTriggerRef.current = trigger;
    setFlyout({ section, items });
    setFlyoutPosition({
      left: Math.min(bounds.right, window.innerWidth - 232),
      top: Math.max(
        8,
        Math.min(bounds.top, window.innerHeight - estimatedHeight - 8),
      ),
    });
  };

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const handleFlyoutKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeFlyout();
      flyoutTriggerRef.current?.focus();
    }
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

        <nav
          aria-label="Admin navigation"
          onScroll={closeFlyout}
          className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-3"
        >
          {adminNavigationSections.map((section, sectionIndex) => {
            const visibleItems = getVisibleItems(section, user);
            if (!visibleItems.length) return null;

            const isActiveSection = section.items.some(
              ({ to }) =>
                to &&
                (location.pathname === to ||
                  location.pathname.startsWith(`${to}/`)),
            );
            const SectionIcon = section.icon || section.items[0]?.icon;

            return (
              <section
                key={section.title || `overview-${sectionIndex}`}
                onMouseLeave={
                  isCompact && section.title && section.collapsible !== false
                    ? scheduleFlyoutClose
                    : undefined
                }
                className={
                  section.dividerBefore
                    ? 'mt-2 border-t border-gray-200 pt-2'
                    : sectionIndex > 0
                      ? 'mt-1'
                      : ''
                }
              >
                {section.title && section.collapsible !== false ? (
                  <>
                    {!isCompact ? (
                      <button
                        type="button"
                        aria-expanded={expandedSections.has(section.title)}
                        aria-controls={getSectionId(section.title)}
                        onClick={() => setExpandedSections((current) => {
                          const next = new Set(current);
                          if (next.has(section.title)) next.delete(section.title);
                          else next.add(section.title);
                          return next;
                        })}
                        className={`group flex h-9 w-full items-center justify-between rounded-md border px-2.5 text-left text-[12px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green ${
                          isActiveSection
                            ? 'border-gray-200 bg-gray-50 font-semibold text-gray-900'
                            : 'border-transparent font-medium text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {SectionIcon && (
                            <SectionIcon
                              aria-hidden="true"
                              size={15}
                              className="shrink-0 text-gray-500"
                            />
                          )}
                          <span className="truncate">{section.title}</span>
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          size={14}
                          className={`shrink-0 text-gray-400 transition-transform duration-150 ${
                            expandedSections.has(section.title) ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`${section.title} navigation`}
                        aria-haspopup="true"
                        aria-expanded={flyout?.section.title === section.title}
                        aria-controls={`admin-flyout-${section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        title={section.title}
                        onMouseEnter={(event) => openFlyout(section, event)}
                        onFocus={(event) => openFlyout(section, event)}
                        onClick={(event) => openFlyout(section, event)}
                        onBlur={(event) => {
                          if (!flyoutRef.current?.contains(event.relatedTarget)) {
                            scheduleFlyoutClose();
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'ArrowDown') {
                            event.preventDefault();
                            openFlyout(section, event);
                            window.requestAnimationFrame(() =>
                              flyoutRef.current?.querySelector('a')?.focus(),
                            );
                          }
                          if (event.key === 'Escape') closeFlyout();
                        }}
                        className={`flex h-9 w-full items-center justify-center rounded-md border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green ${
                          isActiveSection
                            ? 'border-gray-200 bg-gray-50 text-gray-900'
                            : 'border-transparent text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {SectionIcon && (
                          <SectionIcon aria-hidden="true" size={16} />
                        )}
                      </button>
                    )}

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                        isCompact || !expandedSections.has(section.title)
                          ? 'grid-rows-[0fr] opacity-0'
                          : 'grid-rows-[1fr] opacity-100'
                      }`}
                    >
                      <div className="relative min-h-0 overflow-hidden">
                        <ul
                          id={getSectionId(section.title)}
                          aria-hidden={Boolean(
                            isCompact || !expandedSections.has(section.title),
                          )}
                          inert={Boolean(
                            isCompact || !expandedSections.has(section.title),
                          )}
                          className="mt-1 space-y-0.5"
                        >
                          {visibleItems.map(({ label, to }) => (
                            <li key={label}>
                              {to ? (
                                <NavLink
                                  to={to}
                                  end={to !== '/admin/ministries'}
                                  onClick={() => setExpandedSections((current) =>
                                    new Set(current).add(section.title),
                                  )}
                                  className={({ isActive }) =>
                                    `group flex h-8 min-h-8 items-center gap-2.5 rounded-md border px-2.5 pl-8 text-[12px] leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green ${
                                      isActive
                                        ? 'border-heroes-green bg-white font-semibold text-gray-900 shadow-sm'
                                        : 'border-transparent font-normal text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                                    }`
                                  }
                                >
                                  <span className="min-w-0 flex-1 truncate">
                                    {label}
                                  </span>
                                </NavLink>
                              ) : (
                                <span
                                  title="Coming soon"
                                  aria-disabled="true"
                                  className="flex h-8 min-h-8 items-center justify-between gap-2 rounded-md px-2.5 pl-8 text-[12px] text-gray-400"
                                >
                                  <span className="min-w-0 truncate">
                                    {label}
                                  </span>
                                  <span className="shrink-0 rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-gray-400">
                                    Soon
                                  </span>
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {section.title && !isCompact && (
                      <p className="mb-1 px-2.5 pt-1 text-[10px] font-semibold tracking-[0.12em] text-gray-400">
                        {section.title}
                      </p>
                    )}
                    <ul className="space-y-0.5">
                      {visibleItems.map(({ label, to, icon: Icon }) => (
                        <li key={label}>
                          {to ? (
                            <NavLink
                              to={to}
                              end
                              title={isCompact ? label : undefined}
                              className={({ isActive }) =>
                                `group flex h-9 min-h-9 items-center rounded-md border text-[12px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green ${
                                  isCompact
                                    ? 'justify-center px-0'
                                    : 'gap-2.5 px-2.5'
                                } ${
                                  isActive
                                    ? 'border-heroes-green bg-white font-semibold text-gray-900 shadow-sm'
                                    : 'border-transparent font-normal text-gray-700 hover:bg-gray-50'
                                }`
                              }
                            >
                              <Icon
                                aria-hidden="true"
                                size={15}
                                className="shrink-0 text-gray-500"
                              />
                              {!isCompact && (
                                <>
                                  <span className="min-w-0 flex-1 truncate">{label}</span>
                                  {to === '/inbox' && inboxUnreadCount > 0 && (
                                    <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold leading-none text-amber-800">
                                      {inboxUnreadCount > 99 ? '99+' : inboxUnreadCount}
                                    </span>
                                  )}
                                </>
                              )}
                            </NavLink>
                          ) : (
                            <span
                              title={
                                isCompact ? `${label} (coming soon)` : 'Coming soon'
                              }
                              aria-disabled="true"
                              className={`flex h-9 min-h-9 items-center rounded-md text-[12px] text-gray-400 ${
                                isCompact
                                  ? 'justify-center px-0'
                                  : 'gap-2.5 px-2.5'
                              }`}
                            >
                              <Icon
                                aria-hidden="true"
                                size={15}
                                className="shrink-0"
                              />
                              {!isCompact && (
                                <>
                                  <span className="min-w-0 flex-1 truncate">{label}</span>
                                  <span className="shrink-0 rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-gray-400">
                                    Soon
                                  </span>
                                </>
                              )}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            );
          })}
        </nav>

        {isCompact && flyout && flyoutPosition && (
          <CollapsedSidebarFlyout
            section={flyout.section}
            items={flyout.items}
            position={flyoutPosition}
            flyoutRef={flyoutRef}
            onMouseEnter={() => {
              if (closeTimer.current) {
                window.clearTimeout(closeTimer.current);
                closeTimer.current = null;
              }
            }}
            onMouseLeave={scheduleFlyoutClose}
            onFocus={() => {
              if (closeTimer.current) {
                window.clearTimeout(closeTimer.current);
                closeTimer.current = null;
              }
            }}
            onBlur={(event) => {
              if (
                !flyoutRef.current?.contains(event.relatedTarget) &&
                event.relatedTarget !== flyoutTriggerRef.current
              ) {
                scheduleFlyoutClose();
              }
            }}
            onKeyDown={handleFlyoutKeyDown}
            onNavigate={closeFlyout}
          />
        )}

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
            <CircleUserRound aria-hidden="true" size={15} />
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
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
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
                    {initials || 'A'}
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
              {permitsRoute(user, '/profile') && (
                <Link
                  to="/profile"
                  onClick={closeDetailsMenu}
                  className="mt-1 flex h-8 items-center gap-2 rounded-md px-2.5 text-[12px] text-gray-700 hover:bg-gray-50"
                >
                  <CircleUserRound aria-hidden="true" size={14} />
                  View profile
                </Link>
              )}
              {permitsRoute(user, '/settings') && (
                <Link
                  to="/settings"
                  onClick={closeDetailsMenu}
                  className="flex h-8 items-center gap-2 rounded-md px-2.5 text-[12px] text-gray-700 hover:bg-gray-50"
                >
                  <Settings aria-hidden="true" size={14} />
                  Account settings
                </Link>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={(event) => {
                    closeDetailsMenu(event);
                    onLogout();
                  }}
                  disabled={signingOut}
                  className="mt-1 flex h-8 w-full items-center gap-2 border-t border-gray-100 px-2.5 pt-1 text-left text-[12px] text-gray-700 hover:text-red-700 disabled:opacity-60"
                >
                  <LogOut aria-hidden="true" size={14} />
                  {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              )}
            </div>
          </details>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
