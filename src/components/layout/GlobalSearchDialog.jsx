import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const GlobalSearchDialog = ({ isOpen, onClose, items }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const normalizedQuery = query.trim().toLowerCase();
  const results = items.filter(({ label, group }) =>
    `${label} ${group || ''}`.toLowerCase().includes(normalizedQuery),
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="global-search-title"
        className="w-full max-w-xl overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
      >
        <h2 id="global-search-title" className="sr-only">
          Search pages
        </h2>
        <label className="flex items-center gap-3 border-b border-gray-100 px-4">
          <Search aria-hidden="true" size={18} className="shrink-0 text-gray-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages and sections..."
            className="min-w-0 flex-1 bg-transparent py-4 text-sm text-gray-900 outline-none placeholder:text-gray-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </label>
        <ul className="max-h-[55vh] overflow-y-auto p-2">
          {results.length ? (
            results.map(({ label, to, group, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 transition-colors hover:bg-heroes-light hover:text-heroes-dark"
                >
                  {Icon && (
                    <Icon
                      aria-hidden="true"
                      size={16}
                      className="shrink-0 text-gray-400"
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  {group && (
                    <span className="shrink-0 text-[10px] text-gray-400">
                      {group}
                    </span>
                  )}
                </Link>
              </li>
            ))
          ) : (
            <li className="px-3 py-8 text-center text-sm text-gray-500">
              No pages match that search.
            </li>
          )}
        </ul>
        <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2 text-[10px] text-gray-400">
          <span>Navigate to a page</span>
          <kbd className="rounded border border-gray-200 px-1.5 py-0.5">
            ESC
          </kbd>
        </div>
      </section>
    </div>
  );
};

export default GlobalSearchDialog;
