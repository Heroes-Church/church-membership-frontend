import { apiRequest, getToken } from './api.js';

const attendanceBase = '/api/v1/attendance/sessions';

export function listAttendanceSessions(page = 1, query = '') {
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set('q', query.trim());
  return apiRequest(`${attendanceBase}?${params.toString()}`, { token: getToken() });
}

export function createAttendanceSession({ title, serviceId, sessionType, congregation, venue }) {
  const body = { title };
  if (serviceId != null) body.service_id = serviceId;
  if (sessionType != null) body.session_type = sessionType;
  if (congregation != null) body.congregation = congregation;
  if (venue != null) body.venue = venue;
  return apiRequest(attendanceBase, { token: getToken(), method: 'POST', body });
}

export function updateAttendanceSessionClassification(sessionId, sessionType, congregation, venue) {
  return apiRequest(`${attendanceBase}/${sessionId}/type`, {
    token: getToken(),
    method: 'PATCH',
    body: {
      session_type: sessionType,
      ...(congregation != null ? { congregation } : {}),
      ...(venue != null ? { venue } : {}),
    },
  });
}

export function getAttendanceSession(sessionId) {
  return apiRequest(`${attendanceBase}/${sessionId}`, { token: getToken() });
}

export function listAttendanceRecords(sessionId, page = 1, query = '') {
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set('q', query.trim());
  return apiRequest(`${attendanceBase}/${sessionId}/records?${params.toString()}`, { token: getToken() });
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

export function getPublicAttendanceLink(sessionId) {
  return apiRequest(`${attendanceBase}/${sessionId}/public-link`, {
    token: getToken(),
    method: 'POST',
  });
}

export function deleteAttendanceSession(sessionId) {
  return apiRequest(`${attendanceBase}/${sessionId}`, {
    token: getToken(),
    method: 'DELETE',
  });
}

export function deleteAttendanceRecord(sessionId, recordId) {
  return apiRequest(`${attendanceBase}/${sessionId}/records/${recordId}`, {
    token: getToken(),
    method: 'DELETE',
  });
}

const recurringAttendanceBase = '/api/v1/attendance/recurring-schedules';

export function listRecurringAttendanceSchedules(page = 1) {
  return apiRequest(`${recurringAttendanceBase}?page=${page}`, { token: getToken() });
}

export function createRecurringAttendanceSchedule({ title, congregation, serviceTime }) {
  return apiRequest(recurringAttendanceBase, {
    token: getToken(),
    method: 'POST',
    body: { title, congregation, service_time: serviceTime },
  });
}

export function updateRecurringAttendanceSchedule(scheduleId, changes) {
  return apiRequest(`${recurringAttendanceBase}/${scheduleId}`, {
    token: getToken(),
    method: 'PATCH',
    body: changes,
  });
}

export function getPublicAttendanceInfo(token) {
  return apiRequest(`/api/v1/public/attendance/${token}`, { token: null });
}

export function submitPublicAttendanceCheckIn(token, data, idempotencyKey) {
  return apiRequest(`/api/v1/public/attendance/${token}`, {
    token: null,
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: data,
  });
}

export function submitSelfAttendanceCheckIn(token, attendanceMode = 'in_person') {
  return apiRequest(`/api/v1/attendance/self-check-in/${token}`, {
    token: getToken(),
    method: 'POST',
    body: { attendance_mode: attendanceMode },
  });
}

export function checkInVisitor(sessionId, body) {
  return apiRequest(`${attendanceBase}/${sessionId}/visitor-check-ins`, {
    token: getToken(),
    method: 'POST',
    body,
  });
}

export function linkAttendanceRecordToVisitor(sessionId, recordId, body) {
  return apiRequest(`${attendanceBase}/${sessionId}/records/${recordId}/link-visitor`, {
    token: getToken(),
    method: 'POST',
    body,
  });
}

export function listVisitorsForAttendance(page = 1, query = '') {
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set('q', query.trim());
  return apiRequest(`/api/v1/visitors?${params.toString()}`, { token: getToken() });
}

export function listEligibleMembers(page = 1) {
  return apiRequest(`/api/v1/members?page=${page}`, { token: getToken() });
}
