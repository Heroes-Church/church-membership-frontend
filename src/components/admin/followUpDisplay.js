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

const manilaDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit',
});

const eligibilityReasons = {
  archived: 'Member is deactivated',
  not_recognized_active: 'Membership status is not monitored',
  unknown_membership_start: 'Date joined is missing',
  no_verified_attendance_since_joining: 'No check-ins since joining',
  membership_started_inside_window: 'Joined recently',
  missing_certified_coverage: 'Attendance coverage not certified for this period',
};

const openFollowUpStatuses = ['pending', 'in_progress', 'contacted', 'unable_to_contact'];

function manilaDayStamp(date) {
  const [year, month, day] = manilaDay.format(date).split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function relativeTime(value, now = new Date()) {
  if (!value) return null;
  const date = new Date(value);
  const ref = new Date(now);
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(ref.getTime())) return null;
  const days = Math.round((manilaDayStamp(ref) - manilaDayStamp(date)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} wk ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)} yr ago`;
}

export function eligibilityText(reason) {
  if (!reason) return '';
  return eligibilityReasons[reason] || statusLabel(reason) || '';
}

export function followUpState(member) {
  const deferred = member?.attendance_summary?.deferred_until;
  if (deferred) {
    return { label: 'Deferred', tone: 'gray', detail: 'until ' + (displayDate(deferred) || deferred) };
  }
  const status = member?.follow_up_summary?.status;
  if (openFollowUpStatuses.includes(status)) {
    return { label: statusLabel(status), tone: 'blue', detail: null };
  }
  if (member?.attendance_summary?.may_start_follow_up === true) {
    return { label: 'Due – not started', tone: 'amber', detail: null };
  }
  if (status === 'resolved') {
    return { label: 'Resolved', tone: 'emerald', detail: null };
  }
  return null;
}

export function memberInitials(member) {
  const parts = [member?.first_name, member?.last_name]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  const source = parts.length > 0
    ? parts
    : (typeof member?.name === 'string' ? member.name.trim().split(/\s+/).filter(Boolean) : []);
  const letters = source.slice(0, 2).map((word) => word[0].toUpperCase()).join('');
  return letters || '?';
}

export function directoryFilterState(chip, prevArchived = false) {
  const archived = chip === 'archived';
  return {
    archived,
    dueOnly: chip === 'due',
    page: 1,
    shouldCloseProfile: archived !== prevArchived,
  };
}

export function followUpError(error) {
  if (error.status === 401) return 'Your sign-in has expired. Sign in again to continue.';
  if (error.status === 403) return 'Your account does not have permission for this action.';
  if (error.status === 404) return 'This follow-up record is unavailable.';
  if (error.status === 422) return 'Review the highlighted fields and try again.';
  if (error.status === 409) return error.message;
  return 'Could not complete the request. Try again.';
}
