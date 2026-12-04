import { apiRequest } from './api';
import { visitorPath } from './membershipEnrollmentApi';

export const visitorLinkInbox = '/api/v1/auth/visitor-link-requests';

export function visitorAccountPath(id, action) {
  return visitorPath(id) + '/account/' + action;
}

export function visitorAccountAction(id, action, body) {
  return apiRequest(visitorAccountPath(id, action), { method: 'POST', body });
}

export function visitorActivation(action, body) {
  return apiRequest('/api/v1/auth/visitor-activation/' + action, { method: 'POST', token: null, body });
}

export function respondToVisitorLink(id, confirm) {
  return apiRequest(visitorLinkInbox + '/' + id + '/respond', { method: 'POST', body: { confirm } });
}
