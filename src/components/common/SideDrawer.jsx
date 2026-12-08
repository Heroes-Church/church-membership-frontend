import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import './SideDrawer.css';

export default function SideDrawer({
  open,
  title,
  description,
  onClose,
  size = 'default',
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={`app-side-drawer ${size === 'wide' ? 'app-side-drawer-wide' : ''}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="app-side-drawer-panel">
        <header className="app-side-drawer-header">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-lg font-semibold tracking-tight text-gray-900 sm:text-xl">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-sm leading-5 text-gray-600">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close details"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-heroes-green"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </header>
        <div className="app-side-drawer-content">{children}</div>
      </div>
    </dialog>
  );
}
