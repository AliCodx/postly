import type { PublishedPost } from '@/features/posts/types/post.types';

// Re-export for convenience — history consumes the same shape
export type { PublishedPost };

export interface HistoryFilters {
  platformId?: string;
  dateRange?: { from: string; to: string };
}

