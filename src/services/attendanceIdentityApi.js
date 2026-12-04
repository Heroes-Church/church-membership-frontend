import { apiRequest } from './api';

export function getMyDigitalId(signal) {
  return apiRequest('/api/v1/attendance/my-id', { signal });
}
