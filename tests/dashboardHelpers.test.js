import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  announcementCategory,
  DAILY_VERSES,
  getDailyVerse,
  greetingFirstName,
  manilaDayOfYear,
  relativeAnnouncementDate,
} from '../src/services/dashboardHelpers.js';

test('getDailyVerse returns deterministic non-empty verse and reference for any date', () => {
  assert.ok(DAILY_VERSES.length >= 14);
  const jan1 = new Date('2026-01-01T02:00:00Z'); // Jan 1 Manila
  const jan1Later = new Date('2026-01-01T14:00:00Z'); // Still Jan 1 Manila (22:00)
  const jan2 = new Date('2026-01-02T02:00:00Z'); // Jan 2 Manila

  const v1 = getDailyVerse(jan1);
  const v1Again = getDailyVerse(jan1Later);
  const v2 = getDailyVerse(jan2);

  assert.ok(v1.text.length > 0 && v1.reference.length > 0);
  assert.deepEqual(v1, v1Again);
  assert.notDeepEqual(v1, v2);
  assert.equal(manilaDayOfYear(jan1), 1);
  assert.equal(manilaDayOfYear(jan2), 2);

  // Invalid date falls back safely to a valid verse
  const fallback = getDailyVerse('not-a-date');
  assert.ok(fallback.text.length > 0 && fallback.reference.length > 0);
});

test('announcementCategory classifies Lighthouse, Sunday Service, and General announcements', () => {
  assert.equal(announcementCategory({ title: 'Lighthouse North Gathering', body: '' }).label, 'Lighthouse');
  assert.equal(announcementCategory({ title: 'Sunday Worship Celebration', body: '' }).label, 'Sunday Service');
  assert.equal(announcementCategory({ title: 'Building Maintenance Notice', body: 'Parking update' }).label, 'General');
});

test('relativeAnnouncementDate formats Today, Yesterday, days ago, and weeks ago in Manila time', () => {
  const now = new Date('2026-12-09T02:00:00Z');
  assert.equal(relativeAnnouncementDate('2026-12-09T01:00:00Z', now), 'Today');
  assert.equal(relativeAnnouncementDate('2026-12-08T02:00:00Z', now), 'Yesterday');
  assert.equal(relativeAnnouncementDate('2026-12-06T02:00:00Z', now), '3 days ago');
  assert.equal(relativeAnnouncementDate('2026-11-25T02:00:00Z', now), '2 wk ago');
  assert.equal(relativeAnnouncementDate(null, now), '');
});

test('greetingFirstName greets the user name and replaces generic HeroesCIMS developer name', () => {
  assert.equal(greetingFirstName({ name: 'Elena Marie Cruz' }), 'Elena');
  assert.equal(greetingFirstName({ name: 'HeroesCIMS Local Developer' }), 'Admin');
  assert.equal(greetingFirstName({ first_name: 'Juan', name: 'Juan Santos' }), 'Juan');
  assert.equal(greetingFirstName(null), 'Admin');
});
