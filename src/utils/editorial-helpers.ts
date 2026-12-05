import { getPlatformById, type PlatformMeta } from '@/constants/platforms';
import type { PlatformConnection } from '@/features/connections/types/connection.types';
import type { PublishedPost } from '@/features/posts/types/post.types';
import type { PlatformId } from '@/types/global.types';

export type ConnectionFilter = 'all' | 'connected' | 'available';

export function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split('@')[0] || 'P';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function getPasswordHint(password: string): string {
  if (!password) {
    return 'Minimum 6 characters. Mix letters and numbers for stronger security.';
  }
  if (password.length < 6) {
    const remaining = 6 - password.length;
    return `${remaining} more character${remaining === 1 ? '' : 's'} required.`;
  }
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  if (password.length >= 10 && hasNumber && hasSymbol) {
    return 'Strong password.';
  }
  if (password.length >= 8 && (hasNumber || hasSymbol)) {
    return 'Good length. Add a symbol or number if you like.';
  }
  return 'Meets minimum length. 8+ characters recommended.';
}

export function getEffectiveCharLimit(selectedPlatforms: PlatformId[]): number {
  if (selectedPlatforms.length === 0) return 2200;
  const limits = selectedPlatforms
    .map((id) => getPlatformById(id)?.charLimit)
    .filter((l): l is number => typeof l === 'number');
  return limits.length > 0 ? Math.min(...limits) : 2200;
}

export function getLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime24h(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '--:--';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatHistorySectionTitle(
  dateStr: string,
  referenceNow: Date = new Date(),
): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Earlier';

  const todayKey = getLocalDayKey(referenceNow);
  const yesterday = new Date(referenceNow);
  yesterday.setDate(referenceNow.getDate() - 1);
  const yesterdayKey = getLocalDayKey(yesterday);

  const postKey = getLocalDayKey(date);
  const shortMonthDay = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (postKey === todayKey) return `Today · ${shortMonthDay}`;
  if (postKey === yesterdayKey) return `Yesterday · ${shortMonthDay}`;

  if (date.getFullYear() !== referenceNow.getFullYear()) {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  return shortMonthDay;
}

export interface HistoryDateGroup {
  title: string;
  data: PublishedPost[];
}

export function groupPostsByDate(
  posts: PublishedPost[],
  referenceNow: Date = new Date(),
): HistoryDateGroup[] {
  const groups = new Map<string, HistoryDateGroup>();
  for (const post of posts) {
    const date = new Date(post.createdAt);
    const key = Number.isNaN(date.getTime()) ? 'unknown' : getLocalDayKey(date);
    const existing = groups.get(key);
    if (existing) {
      existing.data.push(post);
    } else {
      groups.set(key, {
        title: formatHistorySectionTitle(post.createdAt, referenceNow),
        data: [post],
      });
    }
  }
  return Array.from(groups.values());
}

export function filterPlatformsByQuery(
  platforms: PlatformMeta[],
  getConnection: (id: PlatformId) => PlatformConnection | undefined,
  filter: ConnectionFilter,
  searchQuery: string,
): PlatformMeta[] {
  const query = searchQuery.trim().toLowerCase();

  return platforms.filter((platform) => {
    const connection = getConnection(platform.id);
    const isActive = connection?.status === 'active';

    if (filter === 'connected' && !isActive) return false;
    if (filter === 'available' && isActive) return false;

    if (!query) return true;

    const nameMatch = platform.name.toLowerCase().includes(query);
    const accountMatch =
      connection?.accountName?.toLowerCase().includes(query) ?? false;
    return nameMatch || accountMatch;
  });
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
