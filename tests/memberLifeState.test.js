import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeUser, permitsRoute } from '../src/services/authorization.js';
import {
  canRequestMinistry,
  lighthouseState,
  servingRequestBadge,
} from '../src/services/memberLifeState.js';

test('servingRequestBadge returns expected label and tone for all statuses plus fallback', () => {
  assert.deepEqual(servingRequestBadge('pending'), { label: 'Pending', tone: 'amber' });
  assert.deepEqual(servingRequestBadge('accepted'), { label: 'Accepted', tone: 'emerald' });
  assert.deepEqual(servingRequestBadge('declined'), { label: 'Declined', tone: 'gray' });
  assert.deepEqual(servingRequestBadge('withdrawn'), { label: 'Withdrawn', tone: 'gray' });
  assert.deepEqual(servingRequestBadge('under_review'), { label: 'Under Review', tone: 'gray' });
  assert.deepEqual(servingRequestBadge(null), { label: 'Unknown', tone: 'gray' });
});

test('canRequestMinistry blocks active teams and pending requests while allowing withdrawn or declined re-requests', () => {
  const active = [{ id: 1, name: 'Engage' }];
  const requests = [
    { id: 10, ministry_id: 2, status: 'pending' },
    { id: 11, ministry_id: 3, status: 'withdrawn' },
    { id: 12, ministry_id: 4, status: 'declined' },
  ];

  assert.deepEqual(canRequestMinistry(1, active, requests), { allowed: false, reason: 'Already serving' });
  assert.deepEqual(canRequestMinistry(2, active, requests), { allowed: false, reason: 'Request pending' });
  assert.deepEqual(canRequestMinistry(3, active, requests), { allowed: true, reason: null });
  assert.deepEqual(canRequestMinistry(4, active, requests), { allowed: true, reason: null });
  assert.deepEqual(canRequestMinistry(5, active, requests), { allowed: true, reason: null });
});

test('lighthouseState distinguishes assigned vs unassigned groups', () => {
  assert.equal(lighthouseState([{ id: 1, name: 'Lighthouse North' }], null), 'assigned');
  assert.equal(lighthouseState([], null), 'unassigned');
  assert.equal(lighthouseState(null, null), 'unassigned');
});

test('permitsRoute allows /my-ministries and /my-lighthouse for signed-in users and blocks null', () => {
  const member = normalizeUser({ user: { id: 10, roles: ['Member'] }, modules: {} });
  const guest = normalizeUser({ user: { id: 11, roles: ['Guest'] }, modules: {} });

  assert.equal(permitsRoute(member, '/my-ministries'), true);
  assert.equal(permitsRoute(member, '/my-lighthouse'), true);
  assert.equal(permitsRoute(guest, '/my-ministries'), true);
  assert.equal(permitsRoute(guest, '/my-lighthouse'), true);
  assert.equal(permitsRoute(null, '/my-ministries'), false);
  assert.equal(permitsRoute(null, '/my-lighthouse'), false);
});
