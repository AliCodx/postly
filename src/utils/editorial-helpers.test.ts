import test from 'node:test';
import assert from 'node:assert/strict';
import { PLATFORMS } from '../constants/platforms';
import { colors } from '../theme/tokens';
import type { PlatformConnection } from '../features/connections/types/connection.types';
import type { PublishedPost } from '../features/posts/types/post.types';
import {
  contrastRatio,
  filterPlatformsByQuery,
  formatHistorySectionTitle,
  formatTime24h,
  getEffectiveCharLimit,
  getInitials,
  getPasswordHint,
  groupPostsByDate,
} from './editorial-helpers';

test('getInitials generates 2-letter uppercase monograms', () => {
  assert.equal(getInitials('Alex Rivers', 'alex@example.com'), 'AR');
  assert.equal(getInitials('Postly', null), 'PO');
  assert.equal(getInitials(null, 'studio@postly.app'), 'ST');
  assert.equal(getInitials(null, null), 'P');
});

test('getPasswordHint guides user progressively', () => {
  assert.match(getPasswordHint(''), /Minimum 6 characters/);
  assert.equal(getPasswordHint('abc'), '3 more characters required.');
  assert.equal(getPasswordHint('abcde'), '1 more character required.');
  assert.equal(getPasswordHint('abcdef'), 'Meets minimum length. 8+ characters recommended.');
  assert.equal(getPasswordHint('abcdef12'), 'Good length. Add a symbol or number if you like.');
  assert.equal(getPasswordHint('StrongPass1!'), 'Strong password.');
});

test('getEffectiveCharLimit chooses the strictest selected platform limit', () => {
  assert.equal(getEffectiveCharLimit([]), 2200);
  assert.equal(getEffectiveCharLimit(['facebook']), 63206);
  assert.equal(getEffectiveCharLimit(['facebook', 'youtube']), 5000);
  assert.equal(getEffectiveCharLimit(['facebook', 'instagram', 'youtube']), 2200);
});

test('formatHistorySectionTitle labels Today, Yesterday, and older dates cleanly', () => {
  const ref = new Date(2026, 10, 20, 15, 0, 0); // Nov 20, 2026
  const today = new Date(2026, 10, 20, 9, 30, 0).toISOString();
  const yesterday = new Date(2026, 10, 19, 18, 15, 0).toISOString();
  const earlier = new Date(2026, 10, 12, 11, 0, 0).toISOString();

  assert.equal(formatHistorySectionTitle(today, ref), 'Today · Nov 20');
  assert.equal(formatHistorySectionTitle(yesterday, ref), 'Yesterday · Nov 19');
  assert.equal(formatHistorySectionTitle(earlier, ref), 'Nov 12');
  assert.equal(formatHistorySectionTitle('invalid-date', ref), 'Earlier');
});

test('formatTime24h returns padded 24-hour time', () => {
  const d = new Date(2026, 10, 20, 8, 5, 0);
  assert.equal(formatTime24h(d.toISOString()), '08:05');
  assert.equal(formatTime24h('not-a-date'), '--:--');
});

test('groupPostsByDate groups posts chronologically into date sections', () => {
  const ref = new Date(2026, 10, 20, 15, 0, 0);
  const posts: PublishedPost[] = [
    {
      id: '1',
      userId: 'user-1',
      type: 'image',
      caption: 'Morning shot',
      status: 'published',
      platforms: [],
      createdAt: new Date(2026, 10, 20, 14, 22, 0).toISOString(),
    },
    {
      id: '2',
      userId: 'user-1',
      type: 'short',
      caption: 'Afternoon reel',
      status: 'published',
      platforms: [],
      createdAt: new Date(2026, 10, 20, 11, 10, 0).toISOString(),
    },
    {
      id: '3',
      userId: 'user-1',
      type: 'video',
      caption: 'Yesterday update',
      status: 'published',
      platforms: [],
      createdAt: new Date(2026, 10, 19, 17, 45, 0).toISOString(),
    },
  ];

  const grouped = groupPostsByDate(posts, ref);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].title, 'Today · Nov 20');
  assert.equal(grouped[0].data.length, 2);
  assert.equal(grouped[1].title, 'Yesterday · Nov 19');
  assert.equal(grouped[1].data.length, 1);
});

test('filterPlatformsByQuery filters by status and search text', () => {
  const activeInstagram: PlatformConnection = {
    id: 'conn-1',
    platformId: 'instagram',
    accountId: 'ig-1',
    accountName: '@editorialstudio',
    status: 'active',
    isConnected: true,
    connectedAt: '2026-11-20T10:00:00Z',
  };
  const getConn = (id: string) => (id === 'instagram' ? activeInstagram : undefined);

  assert.equal(filterPlatformsByQuery(PLATFORMS, getConn, 'all', '').length, 4);
  assert.equal(filterPlatformsByQuery(PLATFORMS, getConn, 'connected', '').length, 1);
  assert.equal(filterPlatformsByQuery(PLATFORMS, getConn, 'available', '').length, 3);
  assert.equal(filterPlatformsByQuery(PLATFORMS, getConn, 'all', 'editorial').length, 1);
  assert.equal(filterPlatformsByQuery(PLATFORMS, getConn, 'all', 'youtube')[0]?.id, 'youtube');
});

test('Swiss editorial palette meets WCAG AA contrast >= 4.5:1 on primary canvas', () => {
  assert.ok(contrastRatio(colors.inkPrimary, colors.bgPrimary) >= 12);
  assert.ok(contrastRatio(colors.inkMuted, colors.bgPrimary) >= 4.5);
  assert.ok(contrastRatio(colors.accent, colors.bgPrimary) >= 4.5);
  assert.ok(contrastRatio(colors.onAccent, colors.accent) >= 4.5);
  assert.ok(contrastRatio(colors.inkPrimary, colors.bgSubtle) >= 12);
  assert.ok(contrastRatio(colors.inkMuted, colors.bgSubtle) >= 4.5);
});
