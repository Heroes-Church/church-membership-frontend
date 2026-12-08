import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { createServer } from 'vite';
import { decideEnrollment, enrollmentPermissions } from '../src/services/membershipEnrollmentApi.js';

let vite;
let MembershipEnrollmentDialog;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });
  const mod = await vite.ssrLoadModule('/src/components/admin/MembershipEnrollmentDialog.jsx');
  MembershipEnrollmentDialog = mod.default;
});

after(async () => {
  await vite?.close();
});

function createHarness(Component, props) {
  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const slots = new Map();
  let pendingEffects = [];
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
        state = { hooks: [], cleanups: [] };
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
          if (!(idx in state.hooks)) {
            state.hooks[idx] = { current: init };
          }
          return state.hooks[idx];
        },
        useId() {
          const idx = cursor++;
          if (!(idx in state.hooks)) {
            state.hooks[idx] = `id-${key}-${idx}`;
          }
          return state.hooks[idx];
        },
        useEffect(fn, deps) {
          const idx = cursor++;
          const prev = state.hooks[idx];
          const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev[i]));
          if (changed) {
            state.hooks[idx] = deps;
            pendingEffects.push({ state, idx, fn });
          }
        },
      };
      let out;
      try {
        out = node.type(node.props);
      } finally {
        internals.H = prevH;
      }
      return {
        type: node.type,
        props: node.props,
        rendered: renderNode(out, key),
      };
    }
    if (node.type === 'dialog' && node.props?.ref && typeof node.props.ref === 'object') {
      node.props.ref.current ??= { showModal() {}, close() {} };
    }
    if (node.props && 'children' in node.props) {
      return { ...node, props: { ...node.props, children: renderNode(node.props.children, `${path}.${String(node.type)}`) } };
    }
    return node;
  }

  function render() {
    pendingEffects = [];
    tree = renderNode(React.createElement(Component, props), 'root');
    const effects = pendingEffects;
    pendingEffects = [];
    for (const eff of effects) {
      if (eff.state.cleanups[eff.idx]) eff.state.cleanups[eff.idx]();
      const cleanup = eff.fn();
      eff.state.cleanups[eff.idx] = typeof cleanup === 'function' ? cleanup : null;
    }
    return tree;
  }

  async function flush() {
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 0));
      render();
    }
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

  return { render, flush, findAll, textContent };
}

function mockSession(t, handler) {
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
    const result = handler({ url: String(url), method, body });
    return new Response(JSON.stringify(result), {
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

function baseRecord(overrides = {}) {
  return {
    id: 12,
    status: 'referred_for_review',
    current_stage_id: 7,
    enrolled_at: '2026-12-01T08:00:00Z',
    enrolled_by: 3,
    assigned_to: null,
    visitor: { id: 5, name: 'Elena Marie Cruz' },
    stages: [{ id: 7, label: 'Final Review' }],
    requirements: [],
    available_actions: { decide: true },
    final_decision: null,
    applicant_profile: {
      exists: false,
      suggested_first_name: 'Elena',
      suggested_last_name: 'Marie Cruz',
    },
    ...overrides,
  };
}

test('decideEnrollment posts to the decision endpoint and permission constant is exported', async (t) => {
  assert.equal(enrollmentPermissions.decide, 'membership-enrollments.decide');
  const requests = mockSession(t, () => ({ data: { id: 12 } }));
  await decideEnrollment(12, { decision: 'approved', expected_stage_id: 7 });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'POST');
  assert.match(requests[0].url, /\/api\/v1\/membership-enrollments\/12\/decision$/);
  assert.deepEqual(requests[0].body, { decision: 'approved', expected_stage_id: 7 });
});

test('Approve flow without existing applicant_profile pre-fills names and submits decision', async (t) => {
  let record = baseRecord();
  const requests = mockSession(t, ({ method }) => {
    if (method === 'POST') {
      record = baseRecord({
        available_actions: {},
        final_decision: { decision: 'approved', decided_by: 4, decided_at: '2026-12-08T10:00:00Z' },
      });
    }
    return { data: record };
  });

  let updatedCount = 0;
  const harness = createHarness(MembershipEnrollmentDialog, {
    id: 12,
    permissions: [enrollmentPermissions.review, enrollmentPermissions.decide],
    onUpdate: () => { updatedCount += 1; },
    onClose: () => {},
  });

  harness.render();
  await harness.flush();

  const buttons = harness.findAll((n) => n.type === 'button');
  const approveBtn = buttons.find((b) => harness.textContent(b) === 'Approve Membership');
  const declineBtn = buttons.find((b) => harness.textContent(b) === 'Decline Application');
  assert.ok(approveBtn, 'Approve Membership button should render');
  assert.ok(declineBtn, 'Decline Application button should render');

  approveBtn.props.onClick();
  harness.render();

  const formNode = harness.findAll((n) => typeof n.type === 'function' && n.type.name === 'EnrollmentForm')[0];
  assert.ok(formNode, 'Approve EnrollmentForm should render');
  assert.equal(formNode.props.label, 'Approve Membership');

  const firstField = formNode.props.fields.find((f) => f.name === 'first_name');
  const lastField = formNode.props.fields.find((f) => f.name === 'last_name');
  const reasonField = formNode.props.fields.find((f) => f.name === 'reason');
  assert.equal(firstField?.initial, 'Elena');
  assert.equal(firstField?.required, true);
  assert.equal(lastField?.initial, 'Marie Cruz');
  assert.equal(lastField?.required, true);
  assert.equal(reasonField?.label, 'Approval note (optional)');
  assert.ok(!reasonField?.required);

  await formNode.props.save({ first_name: 'Elena', last_name: 'Cruz', reason: 'Welcome aboard' });
  formNode.props.onSaved();
  await harness.flush();

  const post = requests.find((r) => r.method === 'POST');
  assert.ok(post);
  assert.match(post.url, /\/api\/v1\/membership-enrollments\/12\/decision$/);
  assert.deepEqual(post.body, {
    decision: 'approved',
    expected_stage_id: 7,
    first_name: 'Elena',
    last_name: 'Cruz',
    reason: 'Welcome aboard',
  });
  assert.equal(updatedCount, 1);
});

test('Approve flow with existing applicant_profile omits name fields', async (t) => {
  const requests = mockSession(t, () => ({
    data: baseRecord({
      applicant_profile: { exists: true, suggested_first_name: 'Elena', suggested_last_name: 'Cruz' },
    }),
  }));

  const harness = createHarness(MembershipEnrollmentDialog, {
    id: 12,
    permissions: [enrollmentPermissions.review, enrollmentPermissions.decide],
    onUpdate: () => {},
    onClose: () => {},
  });

  harness.render();
  await harness.flush();

  const approveBtn = harness.findAll((n) => n.type === 'button').find((b) => harness.textContent(b) === 'Approve Membership');
  approveBtn.props.onClick();
  harness.render();

  const formNode = harness.findAll((n) => typeof n.type === 'function' && n.type.name === 'EnrollmentForm')[0];
  assert.deepEqual(formNode.props.fields.map((f) => f.name), ['reason']);

  await formNode.props.save({ reason: '' });
  const post = requests.find((r) => r.method === 'POST');
  assert.deepEqual(post.body, {
    decision: 'approved',
    expected_stage_id: 7,
    reason: '',
  });
});

test('Decline flow requires reason and submits declined decision', async (t) => {
  const requests = mockSession(t, () => ({ data: baseRecord() }));

  const harness = createHarness(MembershipEnrollmentDialog, {
    id: 12,
    permissions: [enrollmentPermissions.review, enrollmentPermissions.decide],
    onUpdate: () => {},
    onClose: () => {},
  });

  harness.render();
  await harness.flush();

  const declineBtn = harness.findAll((n) => n.type === 'button').find((b) => harness.textContent(b) === 'Decline Application');
  declineBtn.props.onClick();
  harness.render();

  const formNode = harness.findAll((n) => typeof n.type === 'function' && n.type.name === 'EnrollmentForm')[0];
  assert.equal(formNode.props.label, 'Decline Application');
  assert.equal(formNode.props.fields.length, 1);
  assert.equal(formNode.props.fields[0].name, 'reason');
  assert.equal(formNode.props.fields[0].label, 'Reason for declining');
  assert.equal(formNode.props.fields[0].required, true);

  await formNode.props.save({ reason: 'Incomplete orientation' });
  const post = requests.find((r) => r.method === 'POST');
  assert.deepEqual(post.body, {
    decision: 'declined',
    expected_stage_id: 7,
    reason: 'Incomplete orientation',
  });
});

test('Read-only final_decision display hides decision actions and shows reviewer metadata', async (t) => {
  mockSession(t, () => ({
    data: baseRecord({
      available_actions: {},
      final_decision: {
        decision: 'declined',
        decided_by: 9,
        decided_at: '2026-12-08T10:30:00Z',
      },
    }),
  }));

  const harness = createHarness(MembershipEnrollmentDialog, {
    id: 12,
    permissions: [enrollmentPermissions.review, enrollmentPermissions.decide],
    onUpdate: () => {},
    onClose: () => {},
  });

  harness.render();
  await harness.flush();

  const text = harness.textContent();
  assert.match(text, /#12 · Declined/);
  assert.match(text, /Final decision/);
  assert.match(text, /Staff user #9/);
  const buttons = harness.findAll((n) => n.type === 'button').map((b) => harness.textContent(b));
  assert.ok(!buttons.includes('Approve Membership'));
  assert.ok(!buttons.includes('Decline Application'));
});

test('Review-only user without decide permission does not see decision buttons', async (t) => {
  mockSession(t, () => ({ data: baseRecord() }));

  const harness = createHarness(MembershipEnrollmentDialog, {
    id: 12,
    permissions: [enrollmentPermissions.review],
    onUpdate: () => {},
    onClose: () => {},
  });

  harness.render();
  await harness.flush();

  const buttons = harness.findAll((n) => n.type === 'button').map((b) => harness.textContent(b));
  assert.ok(!buttons.includes('Approve Membership'));
  assert.ok(!buttons.includes('Decline Application'));
});
