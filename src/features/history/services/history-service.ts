import postService from '@/features/posts/services/post-service';
import type { PublishedPost } from '@/features/posts/types/post.types';

class HistoryService {
  async getPosts(): Promise<PublishedPost[]> {
    return postService.getPosts();
  }

  async deletePost(id: string): Promise<void> {
    return postService.deletePost(id);
  }

  async retryTargets(postId: string, retryTargetIds: string[]): Promise<void> {
    return postService.retryTargets(postId, retryTargetIds);
  }

  async clearHistory(): Promise<void> {
    return postService.clearAll();
  }

  subscribe(listener: (posts: PublishedPost[]) => void): () => void {
    return postService.subscribe(listener);
  }
}

const historyService = new HistoryService();
export default historyService;
