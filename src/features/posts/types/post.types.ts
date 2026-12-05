import type {
  PlatformId,
  PostOverallStatus,
  PostType,
  PublishStatus,
} from '@/types/global.types';

export interface PostDraft {
  type: PostType;
  caption: string;
  platforms: PlatformId[];
  mediaUri: string;
  mediaMime?: string;
  mediaSize?: number;
}

export interface PlatformPublishResult {
  id?: string;
  platformId: PlatformId;
  status: PublishStatus;
  externalId?: string | null;
  externalUrl?: string | null;
  error?: string | null;
}

export interface PublishedPost {
  id: string;
  type: PostType;
  caption: string;
  mediaUri?: string;
  mediaPath?: string | null;
  status?: PostOverallStatus;
  platforms: PlatformPublishResult[];
  createdAt: string;
  userId: string;
}
