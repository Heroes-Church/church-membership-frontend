import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import ChurchBrand from '../common/ChurchBrand';
import { adminNavigationSections } from './adminNavigation';

const AdminSidebar = ({ user }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const userName = user?.name || 'Administrator';
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col border-r border-gray-200 bg-white transition-[width] duration-200 ${
        isCollapsed ? 'w-16' : 'w-48'
      }`}
    >
      <div
        className={`flex h-[70px] shrink-0 items-center ${
          isCollapsed ? 'justify-center' : 'gap-2.5 px-5'
        }`}
      >
        {user?.avatar_url ? (
          <img
            src={user.avatar_url}
            alt=""
            className="h-7 w-7 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#027d6e] text-[10px] font-semibold text-white"
          >
            {initials || 'A'}
          </span>
        )}

        {!isCollapsed && (
          <span className="truncate text-[11px] font-medium text-gray-700">
            {userName}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsCollapsed((current) => !current)}
        aria-label={isCollapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'}
        aria-expanded={!isCollapsed}
        className="absolute -right-2.5 top-8 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50"
      >
        <ChevronLeft
          aria-hidden="true"
          size={14}
          className={isCollapsed ? 'rotate-180' : ''}
        />
      </button>

      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-2.5 pb-4"
      >
        {adminNavigationSections.map((section, sectionIndex) => (
          <section
            key={section.title || 'overview'}
            className={
              sectionIndex > 0
                ? 'mt-4 border-t border-gray-200 pt-3'
                : 'pt-2'
            }
          >
            {section.title && !isCollapsed && (
              <h2 className="mb-2 px-2 text-[9px] font-medium text-gray-500">
                {section.title}
              </h2>
            )}

            <ul className="space-y-1">
              {section.items.map(({ label, to, icon: Icon }) => (
                <li key={label}>
                  {to ? (
                    <NavLink
                      to={to}
                      end
                      title={isCollapsed ? label : undefined}
                      className={({ isActive }) =>
                        `flex min-h-[34px] items-center rounded-lg px-2 text-[11px] transition-colors ${
                          isCollapsed ? 'justify-center' : 'gap-2.5'
                        } ${
                          isActive
                            ? 'bg-[#027d6e] font-semibold text-white'
                            : 'text-gray-800 hover:bg-gray-100'
                        }`
                      }
                    >
                      <Icon aria-hidden="true" size={14} />
                      {!isCollapsed && (
                        <span className="truncate">{label}</span>
                      )}
                    </NavLink>
                  ) : (
                    <span
                      title={
                        isCollapsed ? `${label} (coming soon)` : 'Coming soon'
                      }
                      aria-disabled="true"
                      className={`flex min-h-[34px] cursor-not-allowed items-center rounded-lg px-2 text-[11px] text-gray-400 ${
                        isCollapsed ? 'justify-center' : 'gap-2.5'
                      }`}
                    >
                      <Icon aria-hidden="true" size={14} />
                      {!isCollapsed && (
                        <span className="truncate">{label}</span>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      <div className="shrink-0 border-t border-gray-100 p-3">
        <ChurchBrand logoOnly compact />
      </div>
    </aside>
  );
};

export default AdminSidebar;
