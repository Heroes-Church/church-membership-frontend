import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import AlertDialog from '../common/AlertDialog';
import { statusLabel } from './followUpDisplay';
import { enrollmentError } from './useEnrollmentRequest';

const outline = 'rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50';
const primary = 'rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50';
const input = 'mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm';

export function EnrollmentButton({ primaryAction, ...props }) {
  return <button type="button" className={primaryAction ? primary : outline} {...props} />;
}

export function RequestError({ error }) {
  if (!error) return null;
  return <p className="my-2 rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
    {enrollmentError(error)}{' '}
    {error.status === 401 && <Link to="/" className="underline">Sign in</Link>}
  </p>;
}

export function EnrollmentPagination({ meta, page, onPage }) {
  if (meta && page > meta.last_page) {
    return <EnrollmentButton onClick={() => onPage(meta.last_page)}>Back to results</EnrollmentButton>;
  }
  if (!meta || meta.last_page <= 1) return null;
  return <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
    <EnrollmentButton disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</EnrollmentButton>
    <span>Page {meta.current_page} of {meta.last_page}</span>
    <EnrollmentButton disabled={page >= meta.last_page} onClick={() => onPage(page + 1)}>Next</EnrollmentButton>
  </div>;
}

export function EnrollmentDialog({ title, onClose, children }) {
  const id = useId();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose(); }}
    className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/40">
    <header className="flex items-center justify-between border-b border-gray-200 p-4">
      <h2 id={id} className="text-lg font-semibold">{title}</h2>
      <button type="button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button>
    </header>
    <div className="p-4">{children}</div>
  </dialog>;
}

export function EnrollmentForm({
  fields,
  label = 'Save',
  save,
  onSaved,
  onCancel,
  children,
  formClassName,
  columnsClassName,
  confirmation,
}) {
  const pending = useRef(false);
  const prefix = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState(null);
  const errors = error?.data?.errors || {};

  async function saveValues(values) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const response = await save(values);
      onSaved(response.data);
      return true;
    } catch (failure) {
      setError(failure);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (confirmation) {
      setPendingValues(values);
      setConfirmOpen(true);
      return;
    }
    await saveValues(values);
  }

  async function confirmSave() {
    if (!pendingValues) return false;
    await saveValues(pendingValues);
    setConfirmOpen(false);
    setPendingValues(null);
    return true;
  }

  return <>
    <form className={formClassName ?? 'mt-3 space-y-3 rounded-md border border-emerald-200 bg-white p-3'} onSubmit={submit}>
      <RequestError error={error} />
      {children}
      <fieldset disabled={busy} className={columnsClassName ?? 'grid gap-3 sm:grid-cols-2'}>
        {fields.map(({ name, label: fieldLabel, options, type = 'text', initial = '', required, maxLength, autoComplete, placeholder, rows, readOnly = false }) => {
          const messages = errors[name];
          const props = {
            name, required, defaultValue: initial, className: input, placeholder,
            'aria-invalid': Boolean(messages), 'aria-describedby': messages ? prefix + name : undefined,
          };
          return <label key={name} className={type === 'textarea' ? 'text-sm sm:col-span-2' : 'text-sm'}>
            {fieldLabel}
            {options ? <select {...props}>
              <option value="">Select</option>
              {options.map((option) => {
                const { value, text } = typeof option === 'string' ? { value: option, text: statusLabel(option) } : option;
                return <option key={value} value={value}>{text}</option>;
              })}
            </select> : type === 'textarea' ? <textarea {...props} rows={rows ?? 2} maxLength={maxLength ?? 500} /> :
              <input {...props} type={type} autoComplete={autoComplete} maxLength={maxLength} readOnly={readOnly}
                {...(type === 'checkbox' ? { defaultValue: '1', className: 'ml-2 accent-emerald-700' } : {})}
                min={type === 'number' ? 1 : undefined} />}
            {messages && <span id={prefix + name} className="text-red-700">{messages.join(' ')}</span>}
          </label>;
        })}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primary} disabled={busy}>{busy ? 'Saving…' : label}</button>
        <EnrollmentButton onClick={onCancel} disabled={busy}>Cancel</EnrollmentButton>
      </div>
    </form>
    {confirmation && <AlertDialog
      open={confirmOpen}
      onClose={() => {
        setConfirmOpen(false);
        setPendingValues(null);
      }}
      onConfirm={confirmSave}
      title={confirmation.title}
      description={confirmation.description}
      confirmLabel={confirmation.confirmLabel}
      variant={confirmation.variant}
    />}
  </>;
}
