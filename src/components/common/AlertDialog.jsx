import { useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, Info, Trash2 } from 'lucide-react';

const variants = {
  info: {
    icon: Info,
    iconClassName: 'bg-sky-50 text-sky-700',
    actionClassName: 'bg-heroes-green text-white hover:opacity-90',
  },
  warning: {
    icon: CircleAlert,
    iconClassName: 'bg-amber-50 text-amber-700',
    actionClassName: 'bg-amber-700 text-white hover:bg-amber-800',
  },
  destructive: {
    icon: Trash2,
    iconClassName: 'bg-red-50 text-red-700',
    actionClassName: 'bg-red-700 text-white hover:bg-red-800',
  },
};

export default function AlertDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'info',
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  const config = variants[variant] || variants.info;
  const Icon = config.icon;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      const completed = await onConfirm();
      if (completed !== false) onClose();
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      role="alertdialog"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-slate-950/45"
    >
      <div className="p-6 sm:p-8">
        <div className={`grid size-14 place-items-center rounded-2xl ${config.iconClassName}`}>
          <Icon aria-hidden="true" size={27} />
        </div>
        <h2 id={titleId} className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-2 text-sm leading-6 text-gray-600 sm:text-base">
            {description}
          </p>
        )}
        <footer className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
          <button
            type="button"
            className="min-h-11 rounded-lg border border-gray-300 bg-white px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            onClick={onClose}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`min-h-11 rounded-lg px-5 text-sm font-semibold disabled:cursor-wait disabled:opacity-60 ${config.actionClassName}`}
            onClick={confirm}
            disabled={busy}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
