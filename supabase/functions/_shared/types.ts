export type PlatformId = 'instagram' | 'facebook' | 'youtube' | 'tiktok';
export type PostType = 'image' | 'short' | 'video';
export type TargetStatus = 'pending' | 'processing' | 'published' | 'failed';

export const PLATFORM_IDS: readonly PlatformId[] = ['instagram', 'facebook', 'youtube', 'tiktok'];

export const PLATFORM_RULES: Record<PlatformId, { name: string; supportedTypes: PostType[]; charLimit: number }> = {
  instagram: { name: 'Instagram', supportedTypes: ['image', 'short', 'video'], charLimit: 2200 },
  facebook: { name: 'Facebook', supportedTypes: ['image', 'short', 'video'], charLimit: 63206 },
  youtube: { name: 'YouTube', supportedTypes: ['short', 'video'], charLimit: 5000 },
  tiktok: { name: 'TikTok', supportedTypes: ['short', 'video'], charLimit: 2200 },
};

export function isPlatformId(value: unknown): value is PlatformId {
  return typeof value === 'string' && (PLATFORM_IDS as readonly string[]).includes(value);
}

export interface ConnectionRow {
  id: string;
  user_id: string;
  platform: PlatformId;
  account_id: string;
  account_name: string;
  avatar_url: string | null;
  status: 'active' | 'expired' | 'revoked';
  metadata: Record<string, unknown>;
}

export interface PostRow {
  id: string;
  user_id: string;
  type: PostType;
  caption: string;
  media_path: string | null;
  media_mime: string | null;
  media_size: number | null;
  status: 'draft' | 'publishing' | 'published' | 'partial' | 'failed';
}

export interface PostTargetRow {
  id: string;
  post_id: string;
  connection_id: string | null;
  platform: PlatformId;
  status: TargetStatus;
  external_id: string | null;
  external_url: string | null;
  provider_state: Record<string, unknown>;
  error: string | null;
  attempts: number;
  updated_at: string;
}
