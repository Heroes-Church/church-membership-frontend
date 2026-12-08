import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeUser, permitsRoute } from '../src/services/authorization.js';
import {
  getAttendanceReport,
  getFollowUpReport,
  getMembershipReport,
  getMinistriesReport,
} from '../src/services/reportsApi.js';
import {
  buildCsv,
  funnelConversionRates,
  reportDateRange,
  sanitizeCsvCell,
} from '../src/services/reportsUtils.js';

test('reportDateRange computes presets in Asia/Manila', () => {
  const now = new Date('2026-12-09T02:00:00Z'); // 2026-12-09 10:00 Manila
  assert.deepEqual(reportDateRange('30d', now), { from: '2026-11-10', to: '2026-12-09' });
  assert.deepEqual(reportDateRange('90d', now), { from: '2026-09-11', to: '2026-12-09' });
  assert.deepEqual(reportDateRange('ytd', now), { from: '2026-01-01', to: '2026-12-09' });
  assert.deepEqual(reportDateRange('1y', now), { from: '2025-12-10', to: '2026-12-09' });
});

test('sanitizeCsvCell neutralizes spreadsheet formula injection and escapes quotes/commas', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(sanitizeCsvCell('+cmd'), "'+cmd");
  assert.equal(sanitizeCsvCell('-1+1'), "'-1+1");
  assert.equal(sanitizeCsvCell('@evil'), "'@evil");
  assert.equal(sanitizeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  assert.equal(sanitizeCsvCell(null), '');
  assert.equal(buildCsv(['Name', 'Count'], [['Sunday, AM', 12]]), 'Name,Count\r\n"Sunday, AM",12');
});

test('funnelConversionRates calculates step and overall retention safely', () => {
  const rates = funnelConversionRates([
    { key: 'visitors', label: 'Visitors', count: 20 },
    { key: 'willing', label: 'Willing', count: 10 },
    { key: 'enrolled', label: 'Enrolled', count: 5 },
    { key: 'approved', label: 'Approved', count: 0 },
  ]);
  assert.equal(rates[0].stepRate, 100);
  assert.equal(rates[1].stepRate, 50);
  assert.equal(rates[2].stepRate, 50);
  assert.equal(rates[2].overallRate, 25);
  assert.equal(rates[3].stepRate, 0);

  const empty = funnelConversionRates([{ key: 'a', count: 0 }, { key: 'b', count: 0 }]);
  assert.equal(empty[1].stepRate, null);
  assert.equal(empty[1].overallRate, null);
});

test('permitsRoute enforces reports module capability', () => {
  const allowed = normalizeUser({ user: { id: 1 }, modules: { reports: true } });
  const denied = normalizeUser({ user: { id: 2 }, modules: { reports: false } });
  assert.equal(permitsRoute(allowed, '/admin/reports'), true);
  assert.equal(permitsRoute(denied, '/admin/reports'), false);
});

test('reportsApi builds query strings for attendance and membership reports', async (t) => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => 'tok', setItem() {}, removeItem() {} },
  });
  globalThis.window = new EventTarget();
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({ summary: {} }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  t.after(() => {
    delete globalThis.window;
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  });

  await getAttendanceReport({ from: '2026-11-01', to: '2026-12-01', sessionType: 'event', exportAudit: true });
  await getMembershipReport({ from: '2026-11-01', to: '2026-12-01' });
  await getFollowUpReport({ from: '2026-11-01', to: '2026-12-01', exportAudit: true });
  await getMinistriesReport({ from: '2026-11-01', to: '2026-12-01' });

  assert.match(urls[0], /\/api\/v1\/reports\/attendance\?from=2026-11-01&to=2026-12-01&session_type=event&attendance_mode=all&export=1$/);
  assert.match(urls[1], /\/api\/v1\/reports\/membership\?from=2026-11-01&to=2026-12-01$/);
  assert.match(urls[2], /\/api\/v1\/reports\/follow-up\?from=2026-11-01&to=2026-12-01&export=1$/);
  assert.match(urls[3], /\/api\/v1\/reports\/ministries\?from=2026-11-01&to=2026-12-01$/);
});
