import { apiRequest, getToken } from './api';

const memberPageCache = new Map();
const memberPageRequests = new Map();

export function listMembers(page = 1, { bypassCache = false } = {}) {
  if (!bypassCache && memberPageCache.has(page)) {
    return Promise.resolve(memberPageCache.get(page));
  }

  if (!bypassCache && memberPageRequests.has(page)) {
    return memberPageRequests.get(page);
  }

  const request = apiRequest(`/api/v1/members?page=${page}`, { token: getToken() })
    .then((response) => {
      memberPageCache.set(page, response);
      return response;
    })
    .finally(() => memberPageRequests.delete(page));

  if (!bypassCache) memberPageRequests.set(page, request);
  return request;
}

export function clearMemberPageCache() {
  memberPageCache.clear();
}

export function getMember(userId) {
  return apiRequest(`/api/v1/members/${userId}`, { token: getToken() });
}

export function updateMemberProfile(userId, profile) {
  return apiRequest(`/api/v1/members/${userId}`, {
    token: getToken(),
    method: 'PATCH',
    body: profile,
  });
}

export function listUsers(page = 1) {
  return apiRequest(`/api/v1/users?page=${page}`, { token: getToken() });
}

let allUsersCache = null;
let allUsersRequest = null;

export function listAllUsers() {
  if (allUsersCache) return Promise.resolve(allUsersCache);
  if (allUsersRequest) return allUsersRequest;

  allUsersRequest = apiRequest('/api/v1/users/all', { token: getToken() })
    .then((response) => {
      allUsersCache = response;
      return response;
    })
    .finally(() => {
      allUsersRequest = null;
    });

  return allUsersRequest;
}

export function clearAllUsersCache() {
  allUsersCache = null;
}

export function listFamilyGroups(page = 1) {
  return apiRequest(`/api/v1/family-groups?page=${page}`, { token: getToken() });
}

const memberRecordsPath = '/api/v1/members/records';

export function listMemberRecords(page, archived, signal, { monitoring = false, dueOnly = false, query: search = '' } = {}) {
  const query = new URLSearchParams({ page });
  if (archived) query.set('archived', '1');
  if (monitoring) query.set('include_follow_up', '1');
  if (dueOnly) query.set('attendance_status', 'follow_up_due');
  if (search) query.set('q', search);
  return apiRequest(`${memberRecordsPath}?${query}`, { signal });
}

export function getMemberRecord(id, signal, monitoring = false) {
  const query = monitoring ? '?include_follow_up=1' : '';
  return apiRequest(`${memberRecordsPath}/${id}${query}`, { signal });
}

export function createMemberRecord(body) {
  return apiRequest(memberRecordsPath, { method: 'POST', body });
}

export function updateMemberRecord(id, body) {
  return apiRequest(`${memberRecordsPath}/${id}`, { method: 'PATCH', body });
}

export function archiveMemberRecord(id, reason) {
  return apiRequest(`${memberRecordsPath}/${id}/archive`, { method: 'PATCH', body: { reason } });
}

export function restoreMemberRecord(id) {
  return apiRequest(`${memberRecordsPath}/${id}/restore`, { method: 'PATCH' });
}

export function getFamilyGroup(id, signal) {
  return apiRequest(`/api/v1/family-groups/${id}`, { signal });
}

export function issueIdentityCredential(identityId) {
  return apiRequest(`/api/v1/attendance/identities/${identityId}/credential`, { method: 'POST' });
}

export function replaceIdentityCredential(identityId, reason) {
  return apiRequest(`/api/v1/attendance/identities/${identityId}/credential/replace`, {
    method: 'POST',
    body: { reason },
  });
}

export function revokeCredential(credentialId, reason) {
  return apiRequest(`/api/v1/attendance/credentials/${credentialId}/revoke`, {
    method: 'POST',
    body: { reason },
  });
}

export function batchMemberDigitalIds({ action, memberIds, reason }) {
  return apiRequest('/api/v1/attendance/credentials/batch', {
    method: 'POST',
    body: {
      action,
      member_ids: memberIds,
      ...(reason ? { reason } : {}),
    },
  });
}
