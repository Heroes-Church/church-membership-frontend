import { apiRequest, getToken } from './api';

const attendanceBase = '/api/v1/attendance/sessions';

export function listAttendanceSessions(page = 1) {
  return apiRequest(`${attendanceBase}?page=${page}`, { token: getToken() });
}

export function createAttendanceSession({ title, serviceId }) {
  const body = { title };
  if (serviceId != null) body.service_id = serviceId;
  return apiRequest(attendanceBase, { token: getToken(), method: 'POST', body });
}

export function getAttendanceSession(sessionId) {
  return apiRequest(`${attendanceBase}/${sessionId}`, { token: getToken() });
}

export function listAttendanceRecords(sessionId, page = 1) {
  return apiRequest(`${attendanceBase}/${sessionId}/records?page=${page}`, { token: getToken() });
}

export function checkInMember(sessionId, userId) {
  return apiRequest(`${attendanceBase}/${sessionId}/check-ins`, {
    token: getToken(),
    method: 'POST',
    body: { user_id: userId },
  });
}

export function closeAttendanceSession(sessionId) {
  return apiRequest(`${attendanceBase}/${sessionId}/close`, {
    token: getToken(),
    method: 'PATCH',
  });
}

export function listEligibleMembers(page = 1) {
  return apiRequest(`/api/v1/members?page=${page}`, { token: getToken() });
}
