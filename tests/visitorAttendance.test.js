import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  checkInVisitor,
  linkAttendanceRecordToVisitor,
  submitSelfAttendanceCheckIn,
} from '../src/services/attendanceApi.js';

function mockApi(t, responseBody = { message: 'ok' }) {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => 'auth-token', setItem() {}, removeItem() {} },
  });
  globalThis.window = new EventTarget();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    requests.push({
      url: String(url),
      method: init.method || 'GET',
      body: init.body ? JSON.parse(init.body) : null,
      headers: init.headers,
    });
    return new Response(JSON.stringify(responseBody), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  t.after(() => {
    delete globalThis.window;
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  });
  return requests;
}

test('submitSelfAttendanceCheckIn posts attendance mode to authenticated self-check-in endpoint', async (t) => {
  const requests = mockApi(t);
  const token = 'a'.repeat(64);
  await submitSelfAttendanceCheckIn(token, 'online');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'POST');
  assert.match(requests[0].url, new RegExp(`/api/v1/attendance/self-check-in/${token}$`));
  assert.deepEqual(requests[0].body, { attendance_mode: 'online' });
});

test('checkInVisitor posts existing visitor or quick-register payload', async (t) => {
  const requests = mockApi(t);
  await checkInVisitor(5, { visitor_profile_id: 9, attendance_mode: 'in_person' });
  await checkInVisitor(5, { name: 'Walkin Person', attendance_mode: 'online' });
  assert.equal(requests.length, 2);
  assert.match(requests[0].url, /\/api\/v1\/attendance\/sessions\/5\/visitor-check-ins$/);
  assert.deepEqual(requests[0].body, { visitor_profile_id: 9, attendance_mode: 'in_person' });
  assert.deepEqual(requests[1].body, { name: 'Walkin Person', attendance_mode: 'online' });
});

test('linkAttendanceRecordToVisitor posts reconciliation payload', async (t) => {
  const requests = mockApi(t);
  await linkAttendanceRecordToVisitor(5, 42, { create_visitor: true });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'POST');
  assert.match(requests[0].url, /\/api\/v1\/attendance\/sessions\/5\/records\/42\/link-visitor$/);
  assert.deepEqual(requests[0].body, { create_visitor: true });
});
