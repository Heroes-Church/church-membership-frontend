const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const pendingRequests = new Map();

export async function requestJson(path, { token, method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return null;

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const validationMessage = Object.values(data?.errors || {}).flat()[0];
    throw new Error(validationMessage || data?.message || 'The request could not be completed.');
  }

  return response.json();
}

export const getJson = (path, { token } = {}) => {
  const requestKey = `${token || ''}:${path}`;
  const pendingRequest = pendingRequests.get(requestKey);

  if (pendingRequest) {
    return pendingRequest;
  }

  const request = requestJson(path, { token }).finally(() => {
    pendingRequests.delete(requestKey);
  });

  pendingRequests.set(requestKey, request);
  return request;
};
