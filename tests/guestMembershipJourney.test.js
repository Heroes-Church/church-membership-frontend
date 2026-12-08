import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { createServer } from 'vite';
import { expressMembershipInterest } from '../src/services/membershipEnrollmentApi.js';

let vite;
let MemberDashboard;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });
  const mod = await vite.ssrLoadModule('/src/components/dashboard/MemberDashboard.jsx');
  MemberDashboard = mod.default;
});

after(async () => {
  await vite?.close();
});

function createHarness(Component, props) {
  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const slots = new Map();
  let tree = null;

  function renderNode(node, path) {
    if (node == null || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
      return node;
    }
    if (Array.isArray(node)) {
      return node.map((child, i) => renderNode(child, `${path}[${i}]`));
    }
    if (node.type === React.Fragment) {
      return { ...node, props: { ...node.props, children: renderNode(node.props.children, `${path}.f`) } };
    }
    if (typeof node.type === 'function') {
      const key = `${path}:${node.type.name || 'anon'}:${node.key ?? ''}`;
      let state = slots.get(key);
      if (!state) {
        state = { hooks: [] };
        slots.set(key, state);
      }
      let cursor = 0;
      const prevH = internals.H;
      internals.H = {
        useState(init) {
          const idx = cursor++;
          if (!(idx in state.hooks)) {
            state.hooks[idx] = typeof init === 'function' ? init() : init;
          }
          const setter = (next) => {
            state.hooks[idx] = typeof next === 'function' ? next(state.hooks[idx]) : next;
          };
          return [state.hooks[idx], setter];
        },
        useRef(init) {
          const idx = cursor++;
          if (!(idx in state.hooks)) state.hooks[idx] = { current: init };
          return state.hooks[idx];
        },
        useId() {
          const idx = cursor++;
          if (!(idx in state.hooks)) state.hooks[idx] = `id-${key}-${idx}`;
          return state.hooks[idx];
        },
        useEffect() {},
      };
      let out;
      try {
        out = node.type(node.props);
      } finally {
        internals.H = prevH;
      }
      return { type: node.type, props: node.props, rendered: renderNode(out, key) };
    }
    if (node.props && 'children' in node.props) {
      return { ...node, props: { ...node.props, children: renderNode(node.props.children, `${path}.${String(node.type)}`) } };
    }
    return node;
  }

  function render() {
    tree = renderNode(React.createElement(Component, props), 'root');
    return tree;
  }

  function findAll(predicate, node = tree, out = [], seen = new WeakSet()) {
    if (!node || typeof node !== 'object') return out;
    if (seen.has(node)) return out;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const child of node) findAll(predicate, child, out, seen);
      return out;
    }
    if (predicate(node)) out.push(node);
    if ('rendered' in node) findAll(predicate, node.rendered, out, seen);
    else if (node.props?.children) findAll(predicate, node.props.children, out, seen);
    return out;
  }

  function textContent(node = tree, seen = new WeakSet()) {
    if (node == null || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (typeof node === 'object') {
      if (seen.has(node)) return '';
      seen.add(node);
    }
    if (Array.isArray(node)) return node.map((c) => textContent(c, seen)).join('');
    if ('rendered' in node) return textContent(node.rendered, seen);
    if (node.props?.children) return textContent(node.props.children, seen);
    return '';
  }

  return { render, findAll, textContent };
}

function mockSession(t) {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => 'test-token', setItem() {}, removeItem() {} },
  });
  globalThis.window = new EventTarget();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    requests.push({ url: String(url), method, body });
    return new Response(JSON.stringify({ data: { willing: body?.willing ?? true, confirmed_at: '2026-12-08T14:00:00Z' } }), {
      status: 201,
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

test('expressMembershipInterest posts to my-membership willingness endpoint', async (t) => {
  const requests = mockSession(t);
  await expressMembershipInterest({ willing: true });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'POST');
  assert.match(requests[0].url, /\/api\/v1\/my-membership\/willingness$/);
  assert.deepEqual(requests[0].body, { willing: true });
});

test('Guest can express membership interest in one click from dashboard', async (t) => {
  const requests = mockSession(t);
  let refreshed = 0;
  const harness = createHarness(MemberDashboard, {
    d: {
      guest: true,
      timezone: 'Asia/Manila',
      links: [],
      membership_journey: {
        can_express_interest: true,
        willingness: null,
        process_stages: ['Orientation', 'Membership Class'],
        enrollment: null,
        last_decision: null,
      },
    },
    refresh: () => { refreshed += 1; },
  });

  harness.render();
  const text = harness.textContent();
  assert.match(text, /Ready to become a member\?/);
  assert.match(text, /1\. Orientation/);
  assert.match(text, /2\. Membership Class/);

  const btn = harness.findAll((n) => n.type === 'button').find((b) => harness.textContent(b) === 'Express Interest in Membership');
  assert.ok(btn, 'Express Interest button should render');
  await btn.props.onClick();

  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].body, { willing: true });
  assert.equal(refreshed, 1);
});

test('Guest with submitted interest can withdraw it', async (t) => {
  const requests = mockSession(t);
  let refreshed = 0;
  const harness = createHarness(MemberDashboard, {
    d: {
      guest: true,
      timezone: 'Asia/Manila',
      links: [],
      membership_journey: {
        can_express_interest: true,
        willingness: { willing: true, confirmed_at: '2026-12-08T14:00:00Z' },
        process_stages: ['Orientation'],
        enrollment: null,
        last_decision: null,
      },
    },
    refresh: () => { refreshed += 1; },
  });

  harness.render();
  assert.match(harness.textContent(), /Membership Interest Submitted/);
  const withdrawBtn = harness.findAll((n) => n.type === 'button').find((b) => harness.textContent(b) === 'Withdraw interest');
  assert.ok(withdrawBtn);
  await withdrawBtn.props.onClick();

  assert.deepEqual(requests[0].body, { willing: false });
  assert.equal(refreshed, 1);
});

test('Enrolled guest sees current stage and verified milestones', () => {
  const harness = createHarness(MemberDashboard, {
    d: {
      guest: true,
      timezone: 'Asia/Manila',
      links: [],
      membership_journey: {
        can_express_interest: false,
        willingness: { willing: true, confirmed_at: '2026-12-08T14:00:00Z' },
        process_stages: ['Orientation'],
        enrollment: {
          status: 'in_progress',
          stage: 'Orientation',
          stages: [{ label: 'Orientation', current: true, completed: false }],
          milestones: ['Attend Orientation Class'],
        },
        last_decision: null,
      },
    },
    refresh: () => {},
  });

  harness.render();
  const text = harness.textContent();
  assert.match(text, /My Membership Journey/);
  assert.match(text, /Current step · Orientation/);
  assert.match(text, /Attend Orientation Class/);
  const buttons = harness.findAll((n) => n.type === 'button').map((b) => harness.textContent(b));
  assert.ok(!buttons.includes('Express Interest in Membership'));
});
