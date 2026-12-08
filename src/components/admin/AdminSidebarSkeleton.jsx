import Skeleton from '../common/Skeleton';
import { adminNavigationSections } from './adminNavigation';

const AdminSidebarSkeleton = ({ isCollapsed = false }) => (
  <aside
    aria-label="Primary navigation"
    aria-busy="true"
    className={`relative z-20 h-screen shrink-0 p-2 ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}
  >
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div
        className={`flex h-12 shrink-0 items-center border-b border-gray-100 ${
          isCollapsed ? 'justify-center px-2' : 'px-3'
        }`}
      >
        <Skeleton
          className={`h-7 rounded-full ${
            isCollapsed ? 'w-7' : 'w-36'
          }`}
        />
      </div>

      <nav
        aria-hidden="true"
        className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-3"
      >
        <Skeleton
          className={`mb-2 h-8 rounded-md border border-gray-200 ${
            isCollapsed ? 'mx-auto w-9' : 'w-full'
          }`}
        />

        {adminNavigationSections.map((section, sectionIndex) => (
          <section
            key={section.title || `overview-${sectionIndex}`}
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
                <Skeleton
                  className={`h-9 rounded-md ${
                    isCollapsed ? 'mx-auto w-9' : 'w-full'
                  }`}
                />
                {!isCollapsed && section.defaultExpanded && (
                  <ul className="mt-1 space-y-0.5">
                    {section.items.slice(0, 2).map(({ label }) => (
                      <li key={label} className="flex h-8 items-center pl-8">
                        <Skeleton className="h-2.5 w-24" />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                {section.title && !isCollapsed && (
                  <p className="mb-1 px-2.5 pt-1 text-[10px] font-semibold tracking-[0.12em] text-gray-400">
                    {section.title}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {section.items.map(({ label }) => (
                    <li
                      key={label}
                      className={`flex h-9 items-center ${
                        isCollapsed ? 'justify-center' : 'gap-2.5 px-2.5'
                      }`}
                    >
                      <Skeleton className="h-4 w-4 shrink-0 rounded-sm" />
                      {!isCollapsed && <Skeleton className="h-2.5 w-20" />}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        ))}
      </nav>

      <div className="shrink-0 border-t border-gray-100 p-2">
        <div
          className={`mb-2 flex h-9 items-center ${
            isCollapsed ? 'justify-center' : 'gap-2.5 px-2.5'
          }`}
        >
          <Skeleton className="h-4 w-4 shrink-0 rounded-sm" />
          {!isCollapsed && <Skeleton className="h-2.5 w-12" />}
        </div>
        <div
          className={`flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 p-1.5 ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          {!isCollapsed && (
            <div className="min-w-0 flex-1 space-y-1">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-2 w-24" />
            </div>
          )}
        </div>
      </div>
    </div>
  </aside>
);

export default AdminSidebarSkeleton;
