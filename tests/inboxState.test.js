import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeUser, permitsRoute } from '../src/services/authorization.js';
import {
  buildFallbackInboxItems,
  categoryMeta,
  filterInboxItems,
  inboxCategories,
  inboxCounts,
} from '../src/services/inboxState.js';

const SAMPLE_ITEMS = [
  {
    id: '1',
    category: 'follow_up',
    title: 'Follow-up due: Maria',
    body: 'Check in this week',
    requires_action: true,
    assigned_to_me: true,
    created_at: '2026-12-08T10:00:00Z',
    read_at: null,
    resolved_at: null,
  },
  {
    id: '2',
    category: 'enrollment',
    title: 'Membership review pending',
    body: 'Applicant referred',
    requires_action: true,
    assigned_to_me: false,
    created_at: '2026-12-09T08:00:00Z',
    read_at: '2026-12-09T08:30:00Z',
    resolved_at: '2026-12-09T09:00:00Z',
  },
  {
    id: '3',
    category: 'announcement',
    title: 'Sunday Worship Update',
    body: '9:00 AM service',
    requires_action: false,
    assigned_to_me: false,
    created_at: '2026-12-09T07:00:00Z',
    read_at: null,
    resolved_at: null,
  },
  {
    id: '4',
    category: 'account_link',
    title: 'Guest account awaiting approval',
    body: 'Approve link',
    requires_action: true,
    assigned_to_me: false,
    created_at: '2026-12-09T09:00:00Z',
    read_at: '2026-12-09T09:05:00Z',
    resolved_at: null,
  },
];

test('categoryMeta returns expected labels and tones for all known categories and fallback', () => {
  for (const cat of inboxCategories) {
    const meta = categoryMeta(cat);
    assert.ok(meta.label.length > 0);
    assert.ok(['amber', 'blue', 'emerald', 'gray'].includes(meta.tone));
  }
  assert.deepEqual(categoryMeta('unknown_type'), { label: 'General', tone: 'gray' });
});

test('inboxCounts accurately tallies total, unread, actionNeeded, and assignedToMe', () => {
  assert.deepEqual(inboxCounts(SAMPLE_ITEMS), {
    total: 4,
    unread: 2,
    actionNeeded: 2, // item 2 is resolved so excluded
    assignedToMe: 1,
  });
  assert.deepEqual(inboxCounts([]), {
    total: 0,
    unread: 0,
    actionNeeded: 0,
    assignedToMe: 0,
  });
});

test('filterInboxItems filters by all, unread, action, assigned, and category', () => {
  // all: unresolved action items prioritized, newest first
  const all = filterInboxItems(SAMPLE_ITEMS, { tab: 'all', isAdmin: true });
  assert.deepEqual(all.map((i) => i.id), ['4', '1', '2', '3']);

  // unread
  const unread = filterInboxItems(SAMPLE_ITEMS, { tab: 'unread', isAdmin: true });
  assert.deepEqual(unread.map((i) => i.id), ['3', '1']);

  // action: resolved_at excludes item 2
  const action = filterInboxItems(SAMPLE_ITEMS, { tab: 'action', isAdmin: true });
  assert.deepEqual(action.map((i) => i.id), ['4', '1']);

  // assigned: admin only
  const assignedAdmin = filterInboxItems(SAMPLE_ITEMS, { tab: 'assigned', isAdmin: true });
  assert.deepEqual(assignedAdmin.map((i) => i.id), ['1']);
  const assignedMember = filterInboxItems(SAMPLE_ITEMS, { tab: 'assigned', isAdmin: false });
  assert.deepEqual(assignedMember, []);

  // category filter
  const followUps = filterInboxItems(SAMPLE_ITEMS, { tab: 'all', category: 'follow_up', isAdmin: true });
  assert.deepEqual(followUps.map((i) => i.id), ['1']);
});

test('buildFallbackInboxItems synthesizes Member dashboard data and handles empty/null safely', () => {
  assert.deepEqual(buildFallbackInboxItems(null, false), []);
  assert.deepEqual(buildFallbackInboxItems({}, false), []);

  const memberItems = buildFallbackInboxItems({
    links: [{ id: 10, title: 'Confirm visitor link', created_at: '2026-12-09T06:00:00Z' }],
    gathering: { id: 20, title: 'Friday Prayer', confirmed_gathering_at: '2026-12-12T19:00:00Z' },
    missing: ['phone', 'address'],
    announcements: [{ id: 30, title: 'Christmas Eve Service', body: 'Join us!', published_at: '2026-12-08T12:00:00Z' }],
  }, false);

  assert.equal(memberItems.length, 4);
  assert.equal(memberItems[0].category, 'account_link');
  assert.equal(memberItems[0].requires_action, true);
  assert.equal(memberItems[0].action_url, '/account/link-requests');

  assert.equal(memberItems[1].category, 'lighthouse');
  assert.equal(memberItems[1].action_url, '/my-lighthouse');

  assert.equal(memberItems[2].category, 'profile');
  assert.equal(memberItems[2].action_url, '/profile');

  assert.equal(memberItems[3].category, 'announcement');
});

test('buildFallbackInboxItems synthesizes Admin dashboard data and handles empty/null safely', () => {
  assert.deepEqual(buildFallbackInboxItems(null, true), []);
  assert.deepEqual(buildFallbackInboxItems({}, true), []);

  const adminItems = buildFallbackInboxItems({
    follow: { items: [{ id: 5, name: 'Juan Dela Cruz', assigned_to_me: true }] },
    accounts: 2,
    reviews: 3,
    tasks: [{ id: 8, title: 'Prepare Sunday roster' }],
  }, true);

  assert.equal(adminItems.length, 4);
  assert.equal(adminItems[0].category, 'follow_up');
  assert.equal(adminItems[0].assigned_to_me, true);
  assert.equal(adminItems[1].category, 'account_link');
  assert.equal(adminItems[1].requires_action, true);
  assert.equal(adminItems[2].category, 'enrollment');
  assert.equal(adminItems[2].requires_action, true);
  assert.equal(adminItems[3].assigned_to_me, true);
});

test('permitsRoute allows /inbox for signed-in users and blocks null', () => {
  const member = normalizeUser({ user: { id: 1, roles: ['Member'] }, modules: {} });
  const admin = normalizeUser({ user: { id: 2, roles: ['Admin'] }, modules: {} });

  assert.equal(permitsRoute(member, '/inbox'), true);
  assert.equal(permitsRoute(admin, '/inbox'), true);
  assert.equal(permitsRoute(null, '/inbox'), false);
});
