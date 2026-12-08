import { NavLink } from 'react-router-dom';

const getSectionId = (title) =>
  `admin-flyout-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

const CollapsedSidebarFlyout = ({
  section,
  items,
  position,
  flyoutRef,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  onKeyDown,
  onNavigate,
}) => {
  const SectionIcon = section.icon;

  return (
    <div
      ref={flyoutRef}
      id={getSectionId(section.title)}
      aria-label={`${section.title} navigation`}
      className="fixed z-[60] w-56 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2 shadow-xl"
      style={{ left: position.left, top: position.top, maxHeight: 'calc(100vh - 1rem)' }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocusCapture={onFocus}
      onBlurCapture={onBlur}
      onKeyDown={onKeyDown}
    >
      <div className="mb-1 flex items-center gap-2.5 border-b border-gray-100 px-2 pb-2 text-[12px] font-semibold text-gray-900">
        {SectionIcon && <SectionIcon aria-hidden="true" size={15} className="text-gray-500" />}
        <span>{section.title}</span>
      </div>
      <ul className="space-y-0.5">
        {items.map(({ label, to }) => (
          <li key={label}>
            {to ? (
              <NavLink
                to={to}
                end
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group flex h-8 min-h-8 items-center gap-2 rounded-md border px-2.5 text-[12px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green ${
                    isActive
                      ? 'border-heroes-green font-semibold text-gray-900'
                      : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                <span className="min-w-0 truncate">
                  {label}
                </span>
              </NavLink>
            ) : (
              <span
                aria-disabled="true"
                title="Coming soon"
                className="flex h-8 min-h-8 items-center gap-2 rounded-md px-2.5 text-[12px] text-gray-400"
              >
                <span className="min-w-0 truncate">{label}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CollapsedSidebarFlyout;
