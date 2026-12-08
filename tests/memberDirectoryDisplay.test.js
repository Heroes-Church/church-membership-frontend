import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  directoryFilterState,
  displayDate,
  eligibilityText,
  followUpState,
  memberInitials,
  relativeTime,
} from '../src/components/admin/followUpDisplay.js';

test('relativeTime formats today, yesterday, days, weeks, months, years, Manila boundary, and invalid values', () => {
  // 2026-12-08 10:00 Asia/Manila === 2026-12-08T02:00:00Z
  const now = new Date('2026-12-08T02:00:00Z');

  assert.equal(relativeTime('2026-12-08T01:00:00Z', now), 'today');
  assert.equal(relativeTime('2026-12-09T01:00:00Z', now), 'today'); // future clamps to today
  assert.equal(relativeTime('2026-12-07T02:00:00Z', now), 'yesterday');
  assert.equal(relativeTime('2026-12-05T02:00:00Z', now), '3 days ago');
  assert.equal(relativeTime('2026-12-02T02:00:00Z', now), '6 days ago');
  assert.equal(relativeTime('2026-12-01T02:00:00Z', now), '1 wk ago');
  assert.equal(relativeTime('2026-11-24T02:00:00Z', now), '2 wk ago');
  assert.equal(relativeTime('2026-11-08T02:00:00Z', now), '1 mo ago');
  assert.equal(relativeTime('2026-06-08T02:00:00Z', now), '6 mo ago');
  assert.equal(relativeTime('2025-12-08T02:00:00Z', now), '1 yr ago');
  assert.equal(relativeTime('2024-01-01T02:00:00Z', now), '2 yr ago');

  // Asia/Manila day boundary:
  // 2026-12-07T15:30:00Z is 2026-12-07 23:30 Manila
  // 2026-12-07T16:30:00Z is 2026-12-08 00:30 Manila (1 hour later, next calendar day in Manila)
  assert.equal(relativeTime('2026-12-07T15:30:00Z', new Date('2026-12-07T16:30:00Z')), 'yesterday');
  assert.equal(relativeTime('2026-12-07T16:05:00Z', new Date('2026-12-07T16:30:00Z')), 'today');

  assert.equal(relativeTime(null, now), null);
  assert.equal(relativeTime('', now), null);
  assert.equal(relativeTime('not-a-date', now), null);
});

test('eligibilityText maps all 6 known reasons and falls back cleanly', () => {
  assert.equal(eligibilityText('archived'), 'Member is deactivated');
  assert.equal(eligibilityText('not_recognized_active'), 'Membership status is not monitored');
  assert.equal(eligibilityText('unknown_membership_start'), 'Date joined is missing');
  assert.equal(eligibilityText('no_verified_attendance_since_joining'), 'No check-ins since joining');
  assert.equal(eligibilityText('membership_started_inside_window'), 'Joined recently');
  assert.equal(eligibilityText('missing_certified_coverage'), 'Attendance coverage not certified for this period');
  assert.equal(eligibilityText('custom_unknown_reason'), 'Custom Unknown Reason');
  assert.equal(eligibilityText(null), '');
  assert.equal(eligibilityText(''), '');
});

test('followUpState evaluates strict priority order', () => {
  // 1. deferred_until beats open case and may_start_follow_up
  const deferredDate = '2026-12-20';
  assert.deepEqual(
    followUpState({
      attendance_summary: { deferred_until: deferredDate, may_start_follow_up: true },
      follow_up_summary: { status: 'in_progress' },
    }),
    { label: 'Deferred', tone: 'gray', detail: 'until ' + displayDate(deferredDate) },
  );

  // 2. open case beats may_start_follow_up
  for (const [status, expectedLabel] of [
    ['pending', 'Pending'],
    ['in_progress', 'In Progress'],
    ['contacted', 'Contacted'],
    ['unable_to_contact', 'Unable To Contact'],
  ]) {
    assert.deepEqual(
      followUpState({
        attendance_summary: { may_start_follow_up: true },
        follow_up_summary: { status },
      }),
      { label: expectedLabel, tone: 'blue', detail: null },
    );
  }

  // 3. may_start_follow_up beats resolved
  assert.deepEqual(
    followUpState({
      attendance_summary: { may_start_follow_up: true },
      follow_up_summary: { status: 'resolved' },
    }),
    { label: 'Due – not started', tone: 'amber', detail: null },
  );

  // 4. resolved when not newly due
  assert.deepEqual(
    followUpState({
      attendance_summary: { may_start_follow_up: false },
      follow_up_summary: { status: 'resolved' },
    }),
    { label: 'Resolved', tone: 'emerald', detail: null },
  );

  // 5. no case & not due -> null
  assert.equal(
    followUpState({
      attendance_summary: { may_start_follow_up: false },
      follow_up_summary: { status: null },
    }),
    null,
  );
  assert.equal(followUpState({}), null);
  assert.equal(followUpState(null), null);
});

test('memberInitials derives uppercase initials with fallbacks', () => {
  assert.equal(memberInitials({ first_name: 'Elena', last_name: 'Cruz' }), 'EC');
  assert.equal(memberInitials({ first_name: '  juan ', last_name: ' santos ' }), 'JS');
  assert.equal(memberInitials({ first_name: 'Madonna' }), 'M');
  assert.equal(memberInitials({ name: 'Pedro Dela Cruz' }), 'PD');
  assert.equal(memberInitials({ name: 'Solo' }), 'S');
  assert.equal(memberInitials({}), '?');
  assert.equal(memberInitials(null), '?');
});

test('directoryFilterState maps chip selections and tracks crossing archived boundary', () => {
  assert.deepEqual(directoryFilterState('current', false), {
    archived: false, dueOnly: false, page: 1, shouldCloseProfile: false,
  });
  assert.deepEqual(directoryFilterState('due', false), {
    archived: false, dueOnly: true, page: 1, shouldCloseProfile: false,
  });
  assert.deepEqual(directoryFilterState('archived', false), {
    archived: true, dueOnly: false, page: 1, shouldCloseProfile: true,
  });
  assert.deepEqual(directoryFilterState('archived', true), {
    archived: true, dueOnly: false, page: 1, shouldCloseProfile: false,
  });
  assert.deepEqual(directoryFilterState('current', true), {
    archived: false, dueOnly: false, page: 1, shouldCloseProfile: true,
  });
  assert.deepEqual(directoryFilterState('due', true), {
    archived: false, dueOnly: true, page: 1, shouldCloseProfile: true,
  });
});
