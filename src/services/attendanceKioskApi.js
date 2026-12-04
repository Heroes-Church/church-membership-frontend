import { apiRequest } from './api';

const base = '/api/v1/attendance/sessions';

export async function openKioskSessions(signal) {
  const sessions = [];
  let page = 1;
  let lastPage;
  do {
    const response = await apiRequest(base + '?' + new URLSearchParams({ status: 'open', page }), { signal });
    sessions.push(...response.data);
    lastPage = response.last_page;
    page += 1;
  } while (page <= lastPage);
  return sessions;
}

export function kioskSession(id, signal) {
  return apiRequest(base + '/' + id, { signal });
}

export function searchKioskMembers(id, q, signal) {
  return apiRequest(base + '/' + id + '/eligible-members?' + new URLSearchParams({ q }), { signal });
}

export function resolveKioskQr(id, payload, signal) {
  return apiRequest(base + '/' + id + '/qr/resolve', {
    method: 'POST', body: { qr_payload: payload }, signal,
  });
}

export function recordKioskAttendance(id, person, signal) {
  const qr = person.confirmation_reference != null;
  return apiRequest(base + '/' + id + (qr ? '/qr/confirm' : '/check-ins'), {
    method: 'POST',
    body: qr ? { confirmation_reference: person.confirmation_reference } : { user_id: person.id },
    signal,
  });
}
