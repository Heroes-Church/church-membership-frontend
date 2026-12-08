import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeUser, permitsRoute } from '../src/services/authorization.js';
import {
  addLighthouseMember,
  createLighthouse,
  getLighthouse,
  lighthousePermissions,
  listEligibleLighthouseMembers,
  listLighthouses,
  publishLighthouseAnnouncement,
  removeLighthouseMember,
  reviewLighthouseJoinRequest,
  updateLighthouse,
  updateLighthouseMemberRole,
  updateLighthouseStatus,
} from '../src/services/lighthouseApi.js';

function withMockFetch(fn) {
  const originalFetch = globalThis.fetch;
  const originalStorage = globalThis.localStorage;
  const calls = [];
  globalThis.localStorage = { getItem: () => 'test-token', setItem: () => {}, removeItem: () => {} };
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method ?? 'GET', body: options.body ? JSON.parse(options.body) : null });
    return new Response(JSON.stringify({ data: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return Promise.resolve()
    .then(() => fn(calls))
    .finally(() => {
      globalThis.fetch = originalFetch;
      globalThis.localStorage = originalStorage;
    });
}

test('permitsRoute enforces modules.lighthouses for /admin/lighthouses and detail routes', () => {
  const allowed = normalizeUser({ user: { id: 1, roles: ['Admin'] }, modules: { lighthouses: true } });
  const denied = normalizeUser({ user: { id: 2, roles: ['Member'] }, modules: { lighthouses: false } });

  assert.equal(permitsRoute(allowed, '/admin/lighthouses'), true);
  assert.equal(permitsRoute(allowed, '/admin/lighthouses/12'), true);
  assert.equal(permitsRoute(denied, '/admin/lighthouses'), false);
  assert.equal(permitsRoute(denied, '/admin/lighthouses/12'), false);
  assert.equal(permitsRoute(null, '/admin/lighthouses'), false);
});

test('lighthousePermissions exposes all seven backend permission keys', () => {
  assert.deepEqual(Object.values(lighthousePermissions), [
    'lighthouses.view',
    'lighthouses.create',
    'lighthouses.update',
    'lighthouses.deactivate',
    'lighthouses.members.view',
    'lighthouses.members.manage',
    'lighthouses.announcements.manage',
  ]);
});

test('lighthouseApi builds expected endpoint paths, HTTP methods, and payloads', async () => {
  await withMockFetch(async (calls) => {
    await listLighthouses({ page: 2, q: 'North', status: 'inactive' });
    await getLighthouse(7);
    await createLighthouse({ name: 'Lighthouse North', area: 'QC' });
    await updateLighthouse(7, { schedule: 'Fridays 7 PM' });
    await updateLighthouseStatus(7, false);
    await listEligibleLighthouseMembers(7, 'Ana');
    await addLighthouseMember(7, { member_id: 9, role: 'Member' });
    await updateLighthouseMemberRole(7, 44, 'Co-Leader');
    await removeLighthouseMember(7, 44);
    await publishLighthouseAnnouncement(7, { title: 'Gathering', body: 'See you!' });
    await reviewLighthouseJoinRequest(7, 99, { decision: 'approve' });

    assert.equal(calls.length, 11);
    assert.match(calls[0].url, /\/api\/v1\/lighthouses\?page=2&status=inactive&q=North$/);
    assert.equal(calls[0].method, 'GET');

    assert.match(calls[1].url, /\/api\/v1\/lighthouses\/7$/);
    assert.equal(calls[1].method, 'GET');

    assert.match(calls[2].url, /\/api\/v1\/lighthouses$/);
    assert.equal(calls[2].method, 'POST');
    assert.deepEqual(calls[2].body, { name: 'Lighthouse North', area: 'QC' });

    assert.match(calls[3].url, /\/api\/v1\/lighthouses\/7$/);
    assert.equal(calls[3].method, 'PATCH');

    assert.match(calls[4].url, /\/api\/v1\/lighthouses\/7\/status$/);
    assert.equal(calls[4].method, 'PATCH');
    assert.deepEqual(calls[4].body, { is_active: false });

    assert.match(calls[5].url, /\/api\/v1\/lighthouses\/7\/eligible-members\?q=Ana$/);
    assert.equal(calls[5].method, 'GET');

    assert.match(calls[6].url, /\/api\/v1\/lighthouses\/7\/members$/);
    assert.equal(calls[6].method, 'POST');
    assert.deepEqual(calls[6].body, { member_id: 9, role: 'Member' });

    assert.match(calls[7].url, /\/api\/v1\/lighthouses\/7\/members\/44$/);
    assert.equal(calls[7].method, 'PATCH');
    assert.deepEqual(calls[7].body, { role: 'Co-Leader' });

    assert.match(calls[8].url, /\/api\/v1\/lighthouses\/7\/members\/44$/);
    assert.equal(calls[8].method, 'DELETE');

    assert.match(calls[9].url, /\/api\/v1\/lighthouses\/7\/announcements$/);
    assert.equal(calls[9].method, 'POST');

    assert.match(calls[10].url, /\/api\/v1\/lighthouses\/7\/join-requests\/99$/);
    assert.equal(calls[10].method, 'PATCH');
    assert.deepEqual(calls[10].body, { decision: 'approve' });
  });
});
