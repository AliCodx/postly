/** Supported social media platforms */
export type PlatformId = 'instagram' | 'facebook' | 'youtube' | 'tiktok';

/** Type of post content */
export type PostType = 'image' | 'short' | 'video';

/** Status of a published post on a single platform */
export type PublishStatus = 'pending' | 'processing' | 'published' | 'failed';

/** Overall status of a post across all target platforms */
export type PostOverallStatus =
  | 'draft'
  | 'publishing'
  | 'published'
  | 'partial'
  | 'failed';

/** Status of a social platform connection */
export type ConnectionStatus = 'active' | 'expired' | 'revoked';
