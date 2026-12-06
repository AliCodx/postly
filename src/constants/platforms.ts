import { colors } from '@/theme/tokens';
import type { PlatformId, PostType } from '@/types/global.types';

export interface PlatformMeta {
  id: PlatformId;
  name: string;
  color: string;
  /** Which post types this platform supports */
  supportedTypes: PostType[];
  /** Maximum caption length in characters */
  charLimit: number;
  /** Optional concise publishing caveat */
  publishNote?: string;
}

export const PLATFORMS: PlatformMeta[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    color: colors.inkPrimary,
    supportedTypes: ['image', 'short', 'video'],
    charLimit: 2200,
  },
  {
    id: 'facebook',
    name: 'Facebook',
    color: colors.inkPrimary,
    supportedTypes: ['image', 'short', 'video'],
    charLimit: 63206,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    color: colors.inkPrimary,
    supportedTypes: ['short', 'video'],
    charLimit: 5000,
    publishNote: 'Posts as private',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    color: colors.inkPrimary,
    supportedTypes: ['short', 'video'],
    charLimit: 2200,
    publishNote: 'Posts as private',
  },
];

export function getPlatformById(id: PlatformId): PlatformMeta | undefined {
  return PLATFORMS.find((p) => p.id === id);
}

/** Post type display metadata */
export interface PostTypeMeta {
  id: PostType;
  label: string;
  shortLabel: string;
  description: string;
}

export const POST_TYPES: PostTypeMeta[] = [
  {
    id: 'image',
    label: 'Image',
    shortLabel: 'Image',
    description: 'Share a photo with a caption',
  },
  {
    id: 'short',
    label: 'Short',
    shortLabel: 'Short',
    description: 'Short vertical video (Reels, Shorts, TikTok)',
  },
  {
    id: 'video',
    label: 'Video',
    shortLabel: 'Video',
    description: 'Long-form video content',
  },
];
