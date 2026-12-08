const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const pendingRequests = new Map();

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getToken() {
  return localStorage.getItem('token');
}

export function setToken(token) {
  localStorage.setItem('token', token);
  window.dispatchEvent(new Event('heroes-session-changed'));
}

export function clearToken() {
  localStorage.removeItem('token');
  window.dispatchEvent(new Event('heroes-session-changed'));
}

export async function apiRequest(
  path,
  { method = 'GET', token = getToken(), body, headers = {}, signal } = {}
) {
  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body:
      body === undefined || isFormData
        ? body
        : JSON.stringify(body),
    signal,
  });

  if (token && token === getToken()) {
    if (response.status === 401) clearToken();
    if (response.status === 403 && path !== '/api/v1/auth/me') {
      window.dispatchEvent(new Event('heroes-access-denied'));
    }
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  const isJson =
    contentType.includes('application/json') || contentType.includes('+json');

  if (response.status !== 204 && isJson) {
    data = await response.json();
  }

  if (!response.ok) {
    const validationMessage = Object.values(data?.errors || {}).flat()[0];
    const message =
      validationMessage ||
      data?.message ||
      `The request failed (${response.status}).`;

    throw new ApiError(message, response.status, data);
  }

  if (response.status !== 204 && !isJson) {
    throw new ApiError(
      'The server returned a response that was not JSON.',
      response.status
    );
  }

  return data;
}

export async function apiDownload(path, { token = getToken(), headers = {} } = {}) {
  const requestHeaders = { Accept: 'text/csv, application/octet-stream', ...headers };
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${path}`, { headers: requestHeaders });
  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch {
      // Error responses can be non-JSON; use the standard status message below.
    }
    const validationMessage = Object.values(data?.errors || {}).flat()[0];
    throw new ApiError(
      validationMessage || data?.message || `The request failed (${response.status}).`,
      response.status,
      data
    );
  }

  return response.blob();
}

export function getJson(path, { token = getToken(), ...options } = {}) {
  const requestKey = `${token || ''}:${path}`;
  const pendingRequest = pendingRequests.get(requestKey);

  if (pendingRequest) {
    return pendingRequest;
  }

  const request = apiRequest(path, {
    ...options,
    method: 'GET',
    token,
  }).finally(() => {
    pendingRequests.delete(requestKey);
  });

  pendingRequests.set(requestKey, request);
  return request;
}
