import { apiRequest, getToken } from './api.js';

const FALLBACK_MINISTRIES = [
  { id: 1, name: 'Engage', description: 'Welcoming guests, ushering, and Sunday service hospitality.', is_active: true },
  { id: 2, name: 'Serves', description: 'Volunteer coordination and church-wide serving opportunities.', is_active: true },
  { id: 3, name: 'Gathers', description: 'Coordinating church gatherings, fellowships, and special events.', is_active: true },
  { id: 4, name: 'Create', description: 'Creative arts, worship media, and visual production.', is_active: true },
  { id: 5, name: 'Tech', description: 'Audio, projection, livestream, and technical support.', is_active: true },
  { id: 6, name: 'Little Heroes', description: 'Caring for and discipling children during Sunday services.', is_active: true },
  { id: 7, name: 'Youth Ministry', description: 'Mentoring teens and young adults in faith and community.', is_active: true },
  { id: 8, name: 'Heroes Social', description: 'Sharing church stories and updates across social media.', is_active: true },
];

const FALLBACK_LIGHTHOUSES = [
  {
    id: 1,
    name: 'Lighthouse North — Hope Group',
    description: 'Weekly fellowship, prayer, and Bible study for North / Quezon City households.',
    schedule: 'Wednesdays · 7:00 PM',
    area: 'Quezon City',
    leader_name: 'Juan Santos',
  },
  {
    id: 2,
    name: 'Lighthouse South — Grace Group',
    description: 'Midweek encouragement, sharing, and prayer for South / Makati households.',
    schedule: 'Thursdays · 7:30 PM',
    area: 'Makati City',
    leader_name: 'Ana Reyes',
  },
  {
    id: 3,
    name: 'Lighthouse Central — Faith Group',
    description: 'Young professionals & families gathering for worship and discussion.',
    schedule: 'Fridays · 7:00 PM',
    area: 'BGC / Taguig',
    leader_name: 'Church Leadership',
  },
];

function isFallbackError(error) {
  return error?.status === 404 || error?.status === 405 || error instanceof TypeError;
}

export async function getMyMinistriesData() {
  const token = getToken();
  try {
    const response = await apiRequest('/api/v1/my/ministries', { token });
    return {
      fallback: false,
      activeMinistries: response.active_ministries ?? response.ministries ?? [],
      requests: response.requests ?? response.serving_requests ?? [],
      openMinistries: response.open_ministries ?? response.available_ministries ?? [],
    };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    const dashboard = await apiRequest('/api/v1/dashboard', { token });
    const activeMinistries = (dashboard?.ministries ?? []).map((m) => ({
      id: m.id,
      ministry_id: m.id,
      name: m.name,
      role: m.role || 'Team Member',
      leader_name: m.leader_name || null,
      next_serving_date: m.next_serving_date || null,
    }));

    const mergedByName = new Map(FALLBACK_MINISTRIES.map((m) => [m.name.toLowerCase(), m]));
    for (const active of activeMinistries) {
      if (!mergedByName.has(active.name.toLowerCase())) {
        mergedByName.set(active.name.toLowerCase(), {
          id: active.id,
          name: active.name,
          description: 'Active church serving team.',
          is_active: true,
        });
      } else {
        const existing = mergedByName.get(active.name.toLowerCase());
        mergedByName.set(active.name.toLowerCase(), { ...existing, id: active.id });
      }
    }

    return {
      fallback: true,
      activeMinistries,
      requests: [],
      openMinistries: Array.from(mergedByName.values()),
    };
  }
}

export async function submitServingRequest(ministry, notes = '') {
  const token = getToken();
  try {
    const response = await apiRequest('/api/v1/my/serving-requests', {
      token,
      method: 'POST',
      body: {
        ministry_id: ministry.id,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
    });
    return { fallback: false, request: response.data ?? response.request ?? response };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return {
      fallback: true,
      request: {
        id: Date.now(),
        ministry_id: ministry.id,
        ministry_name: ministry.name,
        status: 'pending',
        notes: notes.trim() || null,
        expressed_at: new Date().toISOString(),
      },
    };
  }
}

export async function withdrawServingRequest(requestId) {
  const token = getToken();
  try {
    const response = await apiRequest(`/api/v1/my/serving-requests/${requestId}/withdraw`, {
      token,
      method: 'PATCH',
    });
    return { fallback: false, request: response.data ?? response.request ?? { id: requestId, status: 'withdrawn' } };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return { fallback: true, request: { id: requestId, status: 'withdrawn' } };
  }
}

export async function getMyLighthouseData() {
  const token = getToken();
  try {
    const response = await apiRequest('/api/v1/my/lighthouse', { token });
    return {
      fallback: false,
      groups: response.groups ?? (response.group ? [response.group] : []),
      gathering: response.gathering ?? null,
      announcements: response.announcements ?? [],
      roster: response.roster ?? [],
      rsvp: response.rsvp ?? null,
      joinRequests: response.join_requests ?? [],
      pendingJoinRequestGroupIds: response.pending_join_request_group_ids ?? [],
      availableGroups: response.available_groups ?? [],
      timezone: response.timezone || 'Asia/Manila',
    };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    const dashboard = await apiRequest('/api/v1/dashboard', { token });
    const groups = (dashboard?.groups ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description || 'Weekly small group for fellowship, prayer, and encouragement.',
      leader_name: g.leader_name || 'Lighthouse Leader',
      schedule: g.schedule || 'Weekly fellowship',
      area: g.area || null,
    }));
    const lighthouseAnnouncements = (dashboard?.announcements ?? []).filter((a) => {
      const text = `${a.title || ''} ${a.body || ''}`.toLowerCase();
      return text.includes('lighthouse') || text.includes('gathering') || text.includes('small group');
    });
    const firstName = (dashboard?.name || '').trim().split(/\s+/)[0];
    const roster = groups.length > 0 && firstName
      ? [{ id: 'self', first_name: firstName }]
      : [];

    return {
      fallback: true,
      groups,
      gathering: dashboard?.gathering ?? null,
      announcements: lighthouseAnnouncements,
      roster,
      rsvp: null,
      joinRequests: [],
      pendingJoinRequestGroupIds: [],
      availableGroups: FALLBACK_LIGHTHOUSES,
      timezone: dashboard?.timezone || 'Asia/Manila',
    };
  }
}

export async function submitLighthouseRsvp(gatheringId, status) {
  const token = getToken();
  try {
    const response = await apiRequest('/api/v1/my/lighthouse/rsvp', {
      token,
      method: 'POST',
      body: { gathering_id: gatheringId ?? null, status },
    });
    return { fallback: false, status: response.status ?? status };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return { fallback: true, status };
  }
}

export async function requestJoinLighthouse(group) {
  const token = getToken();
  try {
    const response = await apiRequest('/api/v1/my/lighthouse/join-requests', {
      token,
      method: 'POST',
      body: { community_group_id: group.id },
    });
    return { fallback: false, request: response.data ?? response };
  } catch (error) {
    if (!isFallbackError(error)) throw error;
    return { fallback: true, request: { id: Date.now(), community_group_id: group.id, group_name: group.name, status: 'pending' } };
  }
}

export async function withdrawLighthouseJoinRequest(requestId) {
  const token = getToken();
  const response = await apiRequest(`/api/v1/my/lighthouse/join-requests/${requestId}/withdraw`, {
    token,
    method: 'PATCH',
  });
  return response.data ?? response;
}
