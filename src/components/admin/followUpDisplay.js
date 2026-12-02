const manilaDate = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila', dateStyle: 'medium',
});
const manilaDateTime = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short',
});
const manilaInput = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function displayDate(value, withTime = false) {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return (withTime ? manilaDateTime : manilaDate).format(date);
}

export function manilaLocalInput(value = new Date()) {
  return manilaInput.format(new Date(value)).replace(' ', 'T');
}

export function statusLabel(code) {
  return code?.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function followUpError(error) {
  if (error.status === 401) return 'Your sign-in has expired. Sign in again to continue.';
  if (error.status === 403) return 'Your account does not have permission for this action.';
  if (error.status === 404) return 'This follow-up record is unavailable.';
  if (error.status === 422) return 'Review the highlighted fields and try again.';
  if (error.status === 409) return error.message;
  return 'Could not complete the request. Try again.';
}
