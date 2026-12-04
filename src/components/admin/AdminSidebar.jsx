import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import ChurchBrand from '../common/ChurchBrand';
import { permitsRoute } from '../../services/authorization';
import { adminNavigationSections } from './adminNavigation';

const AdminSidebar = ({ user }) => {
  const [isCollapsed, setIsCollapsed] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  const [collapsedSections, setCollapsedSections] = useState({});
  const userName = user?.name || 'Administrator';
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <aside
      className={`relative z-20 flex h-screen shrink-0 flex-col overflow-visible border-r border-gray-200 bg-white transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isCollapsed ? 'w-16' : 'w-52'
      }`}
    >
      <div
        className="flex h-[70px] shrink-0 items-center justify-center border-b border-gray-100 px-2"
      >
        <ChurchBrand
          className="flex w-full items-center justify-center"
          logoOnly
          compact={isCollapsed}
        />
      </div>

      <div className="relative z-30 flex h-12 shrink-0 items-center justify-center border-b border-gray-100">
        <NavLink
          to="/account/link-requests"
          aria-label="My Account"
          title={isCollapsed ? 'My Account' : undefined}
          className={({ isActive }) => `flex h-full w-full items-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-heroes-green ${
            isActive ? 'bg-heroes-light' : 'hover:bg-gray-50'
          } ${
            isCollapsed
              ? 'justify-center'
              : 'gap-2 pl-5 pr-5'
          }`}
        >
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt=""
              className="h-5 w-5 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#027d6e] text-[8.5px] font-semibold text-white"
            >
              {initials || 'A'}
            </span>
          )}

          {!isCollapsed && (
            <span className="min-w-0 text-left">
              <span className="block text-xs font-semibold text-heroes-green">My Account</span>
              <span className="block truncate text-[10.5px] text-gray-700">{userName}</span>
            </span>
          )}
        </NavLink>

        <button
          type="button"
          onClick={() => setIsCollapsed((current) => !current)}
          aria-label={
            isCollapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'
          }
          aria-expanded={!isCollapsed}
          className="absolute -right-2.5 top-1/2 z-50 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-500 shadow-sm hover:bg-gray-50"
        >
          <ChevronLeft
            aria-hidden="true"
            size={12}
            className={isCollapsed ? 'rotate-180' : ''}
          />
        </button>
      </div>

      <nav
        aria-label="Admin navigation"
        className={`thin-scrollbar min-h-0 flex-1 overflow-y-auto pb-10 ${
          isCollapsed ? 'px-2' : 'px-5'
        }`}
      >
        {adminNavigationSections.map((section, sectionIndex) => (
          <section
            key={section.title || 'overview'}
            className={
              sectionIndex > 0
                ? 'mt-3 border-t border-gray-200 pt-2'
                : 'pt-2'
            }
          >
            <div>
              {section.title && !isCollapsed && (
                <button
                  type="button"
                  aria-expanded={!collapsedSections[section.title]}
                  aria-controls={`admin-section-${section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  onClick={() =>
                    setCollapsedSections((current) => ({
                      ...current,
                      [section.title]: !current[section.title],
                    }))
                  }
                  className="mb-2 flex w-full items-center justify-between px-5 text-left text-[8.5px] font-medium text-gray-500 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#027d6e]"
                >
                  <span>{section.title}</span>
                  <ChevronDown
                    aria-hidden="true"
                    size={10}
                    className={`transition-transform ${
                      collapsedSections[section.title] ? '-rotate-90' : ''
                    }`}
                  />
                </button>
              )}

              <ul
                id={
                  section.title
                    ? `admin-section-${section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
                    : undefined
                }
                hidden={Boolean(section.title && collapsedSections[section.title])}
                className="space-y-1"
              >
                {section.items.filter(({ to }) => !to || permitsRoute(user, to)).map(({ label, to, icon: Icon }) => (
                  <li key={label}>
                    {to ? (
                      <NavLink
                        to={to}
                        end={to !== '/admin/ministries'}
                        title={isCollapsed ? label : undefined}
                        className={({ isActive }) =>
                          `flex h-6 min-h-6 items-center rounded-md text-[10.5px] leading-none transition-colors ${
                            isCollapsed
                              ? 'justify-center px-0'
                              : 'justify-start gap-2 pl-5 pr-1 text-left'
                          } ${
                            isActive
                              ? 'bg-[#027d6e] font-semibold text-white'
                              : 'text-gray-800 hover:bg-gray-100'
                          }`
                        }
                      >
                        <Icon
                          aria-hidden="true"
                          size={12}
                          className="shrink-0"
                        />
                        {!isCollapsed && (
                          <span
                            aria-hidden={isCollapsed}
                            className={`overflow-hidden whitespace-nowrap text-left transition-[max-width,opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
                              isCollapsed
                                ? 'max-w-0 -translate-x-1 opacity-0'
                                : 'max-w-[150px] translate-x-0 opacity-100'
                            }`}
                          >
                            {label}
                          </span>
                        )}
                      </NavLink>
                    ) : (
                      <span
                        title={
                          isCollapsed ? `${label} (coming soon)` : 'Coming soon'
                        }
                        aria-disabled="true"
                        className={`flex h-6 min-h-6 items-center rounded-md text-[10.5px] leading-none text-gray-400 ${
                          isCollapsed
                            ? 'justify-center px-0'
                            : 'justify-start gap-2 pl-5 pr-2 text-left'
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          size={12}
                          className="shrink-0"
                        />
                        {!isCollapsed && (
                          <span className="whitespace-nowrap text-left">
                            {label}
                          </span>
                        )}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </nav>
    </aside>
  );
};

export default AdminSidebar;
