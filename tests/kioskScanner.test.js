import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kioskError, scanOnce, stopCamera } from '../src/services/kioskScanner.js';
import { normalizeUser, permitsRoute } from '../src/services/authorization.js';

test('kiosk entry requires the explicit capability', () => {
  const user = modules => normalizeUser({ user: { id: 7 }, modules });
  assert.equal(permitsRoute(user({ attendance: true }), '/admin/attendance/kiosk'), false);
  assert.equal(permitsRoute(user({ attendance_kiosk: true }), '/admin/attendance/kiosk'), true);
});

test('a detected QR ends the scan loop before it can emit again', async () => {
  let detections = 0;
  const result = new Promise(resolve => {
    scanOnce({ detect: async () => {
      detections += 1;
      return [{ rawValue: 'fixture' }];
    } }, { readyState: 2 }, resolve, assert.fail);
  });
  assert.equal(await result, 'fixture');
  assert.equal(detections, 1);
});

test('cleanup stops media tracks and discards an in-flight scan result', async () => {
  let resolve;
  let stopped = 0;
  const pending = new Promise(done => { resolve = done; });
  const cancel = scanOnce({ detect: () => pending }, { readyState: 2 }, assert.fail, assert.fail);
  cancel();
  stopCamera({ getTracks: () => [{ stop: () => stopped++ }, { stop: () => stopped++ }] });
  resolve([{ rawValue: 'stale' }]);
  await pending;
  assert.equal(stopped, 2);
});

test('closed, duplicate and uncertain recording responses remain distinct', () => {
  assert.equal(kioskError({ status: 409, message: 'This attendance session is closed.' }).kind, 'closed');
  assert.equal(kioskError({ status: 409, message: 'Member has already checked in.' }).kind, 'duplicate');
  assert.match(kioskError(new TypeError(), true).message, /could not be confirmed/);
});
