import { apiRequest } from './api';

const members = '/api/v1/members/records';
const cases = '/api/v1/member-follow-ups';
const periods = '/api/v1/attendance/monitoring-periods';

export const followUpPermissions = {
  status: 'member-follow-ups.view-status',
  details: 'member-follow-ups.view-details',
  assigned: 'member-follow-ups.manage-assigned',
  all: 'member-follow-ups.manage-all',
  coverage: 'member-follow-ups.manage-coverage',
  review: 'membership-status.review',
};

export function listFollowUps(memberId, page, signal) {
  return apiRequest(`${cases}?${new URLSearchParams({ member_id: memberId, page })}`, { signal });
}

export function listContactAttempts(caseId, page, signal) {
  return apiRequest(`${cases}/${caseId}/attempts?page=${page}`, { signal });
}

export function listDeferrals(memberId, page, signal) {
  return apiRequest(`${members}/${memberId}/follow-up-deferrals?page=${page}`, { signal });
}

export function listMonitoringPeriods(page, signal) {
  return apiRequest(`${periods}?page=${page}`, { signal });
}

export function createFollowUp(memberId, body) {
  return apiRequest(`${members}/${memberId}/follow-ups`, { method: 'POST', body });
}

export function createDeferral(memberId, body) {
  return apiRequest(`${members}/${memberId}/follow-up-deferrals`, { method: 'POST', body });
}

export function certifyCoverage(body) {
  return apiRequest(periods, { method: 'POST', body });
}

export function recordContactAttempt(caseId, body) {
  return apiRequest(`${cases}/${caseId}/attempts`, { method: 'POST', body });
}

export function assignFollowUp(caseId, body) {
  return apiRequest(`${cases}/${caseId}/assignment`, { method: 'PATCH', body });
}

export function updateFollowUpStatus(caseId, body) {
  return apiRequest(`${cases}/${caseId}/status`, { method: 'PATCH', body });
}

export function referFollowUp(caseId, body) {
  return apiRequest(`${cases}/${caseId}/refer`, { method: 'POST', body });
}

export function resolveFollowUp(caseId, body) {
  return apiRequest(`${cases}/${caseId}/resolve`, { method: 'POST', body });
}
