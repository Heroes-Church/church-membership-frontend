import Skeleton from '../common/Skeleton';
import { adminNavigationSections } from './adminNavigation';

const AdminSidebarSkeleton = () => (
  <aside
    aria-label="Primary navigation"
    aria-busy="true"
    className="relative z-20 flex h-screen w-52 shrink-0 flex-col overflow-visible border-r border-gray-200 bg-white"
  >
    <div className="flex h-[70px] shrink-0 items-center justify-center border-b border-gray-100 px-2">
      <Skeleton className="mx-auto h-8 w-24" />
    </div>

    <div className="relative z-30 flex h-12 shrink-0 items-center border-b border-gray-100 pl-9 pr-8">
      <Skeleton className="h-5 w-5 rounded-full" />
      <Skeleton className="ml-1 h-2.5 w-16" />
      <Skeleton className="absolute -right-2.5 top-1/2 z-50 h-6 w-6 -translate-y-1/2 rounded-md" />
    </div>

    <nav
      aria-hidden="true"
      className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-10"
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
            {section.title && (
              <Skeleton className="mb-2 ml-5 h-2 w-14" />
            )}

            <ul className="space-y-1">
              {section.items.map(({ label }) => (
                <li key={label}>
                  <div className="flex h-6 min-h-6 items-center gap-2 overflow-hidden pl-5 pr-2">
                    <Skeleton className="h-3 w-3 shrink-0 rounded-sm" />
                    <Skeleton className={`h-2.5 ${label.length > 12 ? 'w-16' : 'w-12'}`} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </nav>
  </aside>
);

export default AdminSidebarSkeleton;
