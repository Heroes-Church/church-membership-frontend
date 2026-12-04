import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apiRequest, clearToken, getJson, getToken, setToken } from '../src/services/api.js';
import { serializeRefresh } from '../src/services/authorizationRefresh.js';

function sessionFixture(t) {
  const values = new Map();
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  } });
  const events = new EventTarget();
  globalThis.window = events;
  t.after(() => {
    delete globalThis.window;
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  });
  return events;
}

test('same-session capability requests deduplicate and expiry clears only the current session', async t => {
  sessionFixture(t);
  let complete;
  const fetch = t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { complete = resolve; }));
  setToken('old');
  const first = getJson('/api/v1/auth/me');
  assert.equal(first, getJson('/api/v1/auth/me'));
  assert.equal(fetch.mock.callCount(), 1);
  clearToken();
  setToken('new');
  complete(new Response('{}', { status: 401, headers: { 'Content-Type': 'application/json' } }));
  await assert.rejects(first, { status: 401 });
  assert.equal(getToken(), 'new');
  const current = getJson('/api/v1/auth/me');
  complete(new Response('{}', { status: 401 }));
  await assert.rejects(current, { status: 401 });
  assert.equal(getToken(), null);
});

test('403 notifies access review without clearing the token or recursively notifying for auth/me', async t => {
  const events = sessionFixture(t);
  let denials = 0;
  events.addEventListener('heroes-access-denied', () => denials++);
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 403 }));
  setToken('fixture');
  await assert.rejects(apiRequest('/api/v1/ministries'), { status: 403 });
  await assert.rejects(getJson('/api/v1/auth/me'), { status: 403 });
  assert.equal(denials, 1);
  assert.equal(getToken(), 'fixture');
});

test('authorization invalidations during a pending request coalesce into one follow-up', async () => {
  let release;
  const calls = [];
  const refresh = serializeRefresh(force => {
    calls.push(force);
    if (calls.length === 1) return new Promise(resolve => { release = resolve; });
  });
  const initial = refresh();
  await refresh();
  await refresh(true);
  await refresh(true);
  assert.deepEqual(calls, [false]);
  release();
  await initial;
  assert.deepEqual(calls, [false, true]);
});
