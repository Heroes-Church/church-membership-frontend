import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeUser, permitsRoute, workspaceRoutes } from '../src/services/authorization.js';

test('workspace and deep links follow capabilities regardless of role label', () => {
  const user = normalizeUser({ user: { roles: ['Custom'] }, modules: { access_management: true } });
  assert.deepEqual(workspaceRoutes.filter(route => permitsRoute(user, route)), ['/admin/access']);
  assert.equal(permitsRoute(user, '/admin/ministries/42'), false);
  assert.equal(permitsRoute(user, '/profile'), true);
  assert.equal(permitsRoute(null, '/dashboard'), false);
});

test('create only ministry access does not authorize a detail request', () => {
  const user = normalizeUser({
    user: { roles: ['Admin'] },
    modules: { ministries: true, ministry_create: true, ministry_detail: false },
  });
  assert.equal(permitsRoute(user, '/admin/ministries/'), true);
  assert.equal(permitsRoute(user, '/admin/ministries/42'), false);
  assert.equal(permitsRoute(user, '/admin/audit-logs'), false);
});

test('explicit denial takes precedence and legacy flags work when a module flag is absent', () => {
  const denied = normalizeUser({ user: {}, modules: { ministries: false }, can_access_ministries: true });
  const allowed = normalizeUser({ user: {}, can_access_ministries: true });
  assert.equal(permitsRoute(denied, '/admin/ministries'), false);
  assert.equal(permitsRoute(allowed, '/Admin/Ministries/42/'), true);
});

test('action-only ministry access opens the workspace without opening detail routes', () => {
  const user = normalizeUser({
    user: {}, modules: { ministries: false, ministry_operations: true },
    ministry_entry_actions: { 'ministries.members.assign': true },
  });
  assert.equal(permitsRoute(user, '/admin/ministries'), true);
  assert.equal(permitsRoute(user, '/admin/ministries/42'), false);
  assert.equal(user.ministryEntryActions['ministries.members.assign'], true);
});

test('staff workspace preserves personal routes independently of account classification', () => {
  const cases = [
    ['Admin', { ministries: true, access_management: true, audit: true }, true],
    ['Admin', {}, false],
    ['Developer', { settings: true }, true],
    ['Superadmin', { attendance: true }, true],
    ['Member', { church_id: true, ministries: true }, true],
    ['Member', { church_id: true }, false],
    ['Guest', {}, false],
    [null, {}, false],
  ];
  for (const [role, modules, hasWorkspace] of cases) {
    const user = normalizeUser({ user: { roles: role ? [role] : [] }, modules });
    assert.equal(workspaceRoutes.some(route => permitsRoute(user, route)), hasWorkspace);
    assert.equal(permitsRoute(user, '/profile'), true);
    assert.equal(permitsRoute(user, '/church-id'), modules.church_id === true);
    assert.equal(permitsRoute(user, '/admin/audit-logs'), modules.audit === true);
  }
});
