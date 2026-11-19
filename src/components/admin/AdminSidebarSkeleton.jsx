import Skeleton from '../common/Skeleton';
import { adminNavigationSections } from './adminNavigation';

const AdminSidebarSkeleton = () => (
  <aside
    aria-label="Primary navigation"
    aria-busy="true"
    className="relative flex h-screen w-48 shrink-0 flex-col border-r border-gray-200 bg-white"
  >
    <div className="flex h-[70px] shrink-0 items-center gap-2.5 px-5">
      <Skeleton className="h-7 w-7 rounded-full" />
      <Skeleton className="h-3 w-20" />
    </div>

    <Skeleton className="absolute -right-2.5 top-8 h-6 w-6 rounded-md" />

    <nav aria-hidden="true" className="flex-1 overflow-y-auto px-2.5 pb-4">
      {adminNavigationSections.map((section, sectionIndex) => (
        <section
          key={section.title || 'overview'}
          className={
            sectionIndex > 0
              ? 'mt-4 border-t border-gray-200 pt-3'
              : 'pt-2'
          }
        >
          {section.title && (
            <Skeleton className="mb-2 ml-2 h-2.5 w-16" />
          )}

          <ul className="space-y-1">
            {section.items.map(({ label }) => (
              <li key={label}>
                <div className="flex min-h-[34px] items-center gap-2.5 rounded-lg px-2">
                  <Skeleton className="h-3.5 w-3.5 rounded-sm" />
                  <Skeleton
                    className={`h-2.5 ${
                      label.length > 12 ? 'w-20' : 'w-14'
                    }`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>

    <div className="flex h-12 shrink-0 items-center gap-2 border-t border-gray-100 px-3">
      <Skeleton className="h-4 w-4 rounded-full" />
      <Skeleton className="h-2.5 w-16" />
    </div>
  </aside>
);

export default AdminSidebarSkeleton;
