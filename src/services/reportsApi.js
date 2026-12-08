import { apiRequest, getToken } from './api.js';

function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value != null && value !== '') query.set(key, String(value));
  });
  return query.toString();
}

export function getAttendanceReport({ from, to, sessionType = 'all', attendanceMode = 'all', exportAudit = false }) {
  const qs = buildQuery({
    from,
    to,
    session_type: sessionType,
    attendance_mode: attendanceMode,
    ...(exportAudit ? { export: 1 } : {}),
  });
  return apiRequest(`/api/v1/reports/attendance?${qs}`, { token: getToken() });
}

export function getMembershipReport({ from, to, exportAudit = false }) {
  const qs = buildQuery({
    from,
    to,
    ...(exportAudit ? { export: 1 } : {}),
  });
  return apiRequest(`/api/v1/reports/membership?${qs}`, { token: getToken() });
}

export function getFollowUpReport({ from, to, exportAudit = false }) {
  const qs = buildQuery({
    from,
    to,
    ...(exportAudit ? { export: 1 } : {}),
  });
  return apiRequest(`/api/v1/reports/follow-up?${qs}`, { token: getToken() });
}

export function getMinistriesReport({ from, to, exportAudit = false }) {
  const qs = buildQuery({
    from,
    to,
    ...(exportAudit ? { export: 1 } : {}),
  });
  return apiRequest(`/api/v1/reports/ministries?${qs}`, { token: getToken() });
}
