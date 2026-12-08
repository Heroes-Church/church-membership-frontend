import { apiRequest, getToken } from './api.js';

export const lighthousePermissions = {
  view: 'lighthouses.view',
  create: 'lighthouses.create',
  update: 'lighthouses.update',
  deactivate: 'lighthouses.deactivate',
  membersView: 'lighthouses.members.view',
  membersManage: 'lighthouses.members.manage',
  announcementsManage: 'lighthouses.announcements.manage',
};

const base = '/api/v1/lighthouses';

export function listLighthouses({ page = 1, q = '', status = 'active' } = {}) {
  const params = new URLSearchParams({ page: String(page), status });
  if (q.trim()) params.set('q', q.trim());
  return apiRequest(`${base}?${params.toString()}`, { token: getToken() });
}

export function getLighthouse(id) {
  return apiRequest(`${base}/${id}`, { token: getToken() });
}

export function createLighthouse(body) {
  return apiRequest(base, { token: getToken(), method: 'POST', body });
}

export function updateLighthouse(id, body) {
  return apiRequest(`${base}/${id}`, { token: getToken(), method: 'PATCH', body });
}

export function updateLighthouseStatus(id, isActive) {
  return apiRequest(`${base}/${id}/status`, {
    token: getToken(),
    method: 'PATCH',
    body: { is_active: isActive },
  });
}

export function listEligibleLighthouseMembers(id, q = '') {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  const qs = params.toString();
  return apiRequest(`${base}/${id}/eligible-members${qs ? `?${qs}` : ''}`, { token: getToken() });
}

export function addLighthouseMember(id, body) {
  return apiRequest(`${base}/${id}/members`, { token: getToken(), method: 'POST', body });
}

export function updateLighthouseMemberRole(id, membershipId, role) {
  return apiRequest(`${base}/${id}/members/${membershipId}`, {
    token: getToken(),
    method: 'PATCH',
    body: { role },
  });
}

export function removeLighthouseMember(id, membershipId) {
  return apiRequest(`${base}/${id}/members/${membershipId}`, {
    token: getToken(),
    method: 'DELETE',
  });
}

export function publishLighthouseAnnouncement(id, body) {
  return apiRequest(`${base}/${id}/announcements`, {
    token: getToken(),
    method: 'POST',
    body,
  });
}

export function reviewLighthouseJoinRequest(id, requestId, body) {
  return apiRequest(`${base}/${id}/join-requests/${requestId}`, {
    token: getToken(),
    method: 'PATCH',
    body,
  });
}
