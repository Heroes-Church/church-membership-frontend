import { apiRequest, getToken } from './api.js';
import { buildFallbackInboxItems } from './inboxState.js';

function isFallbackError(error) {
  return error?.status === 404 || error?.status === 405 || error instanceof TypeError;
}

export async function fetchInbox(isAdmin = false) {
  const token = getToken();
  try {
    const response = await apiRequest('/api/v1/inbox', { token });
    const items = Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.items)
        ? response.items
        : [];
    return { items, fallback: false };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    const dashboard = await apiRequest('/api/v1/dashboard', { token });
    return {
      items: buildFallbackInboxItems(dashboard, isAdmin),
      fallback: true,
    };
  }
}

export async function markInboxItemRead(id, read = true) {
  const token = getToken();
  try {
    await apiRequest(`/api/v1/inbox/${encodeURIComponent(id)}/read`, {
      token,
      method: 'PATCH',
      body: { read },
    });
    return { fallback: false };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return { fallback: true };
  }
}

export async function markAllInboxRead() {
  const token = getToken();
  try {
    await apiRequest('/api/v1/inbox/read-all', {
      token,
      method: 'POST',
    });
    return { fallback: false };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return { fallback: true };
  }
}

export async function resolveInboxItem(id) {
  const token = getToken();
  try {
    await apiRequest(`/api/v1/inbox/${encodeURIComponent(id)}/resolve`, {
      token,
      method: 'PATCH',
    });
    return { fallback: false };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return { fallback: true };
  }
}
