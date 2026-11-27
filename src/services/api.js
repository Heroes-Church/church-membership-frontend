const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const pendingRequests = new Map();

export const getJson = (path, { token } = {}) => {
  const requestKey = `${token || ''}:${path}`;
  const pendingRequest = pendingRequests.get(requestKey);

  if (pendingRequest) {
    return pendingRequest;
  }

  const headers = { Accept: 'application/json' };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const request = fetch(`${API_BASE_URL}${path}`, { headers })
    .then(async (response) => {
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'The request could not be completed.');
      }

      return data;
    })
    .finally(() => {
      pendingRequests.delete(requestKey);
    });

  pendingRequests.set(requestKey, request);
  return request;
};
