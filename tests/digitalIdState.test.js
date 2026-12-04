import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digitalIdState } from '../src/services/digitalIdState.js';

test('only an active credential in the Phase C format enables QR rendering', () => {
  const qr_payload = 'HCATT:v1:' + 'A'.repeat(43);
  assert.equal(digitalIdState({ credential_status: 'active', qr_payload }), 'active');
  assert.equal(digitalIdState({ credential_status: 'active', qr_payload: qr_payload + '\n' }), 'unavailable');
  assert.equal(digitalIdState({ credential_status: 'active', qr_payload: 'invalid' }), 'unavailable');
  assert.equal(digitalIdState({ credential_status: 'active' }), 'unavailable');
  assert.equal(digitalIdState({ credential_status: 'revoked', qr_payload }), 'revoked');
  assert.equal(digitalIdState({ credential_status: 'not_issued' }), 'not_issued');
  assert.equal(digitalIdState(null), 'unavailable');
});
