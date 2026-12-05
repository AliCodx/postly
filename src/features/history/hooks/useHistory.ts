import { useCallback, useEffect, useState } from 'react';
import type { PublishedPost } from '@/features/posts/types/post.types';
import historyService from '@/features/history/services/history-service';

export function useHistory() {
  const [posts, setPosts] = useState<PublishedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    historyService
      .getPosts()
      .then((data) => {
        if (mounted) {
          setPosts(data);
          setError(null);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.error('Failed to fetch history:', e);
        if (mounted) {
          setError(e instanceof Error ? e.message : 'Failed to load publish history.');
          setLoading(false);
        }
      });

    const unsubscribe = historyService.subscribe((updated) => {
      if (mounted) {
        setPosts(updated);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const data = await historyService.getPosts();
      setPosts(data);
    } catch (e) {
      console.error('Failed to refresh history:', e);
      setError(e instanceof Error ? e.message : 'Failed to refresh publish history.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const deletePost = useCallback(async (id: string) => {
    try {
      await historyService.deletePost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (e) {
      console.error('Failed to delete post:', e);
    }
  }, []);

  const retryTargets = useCallback(async (postId: string, targetIds: string[]) => {
    await historyService.retryTargets(postId, targetIds);
  }, []);

  return { posts, loading, refreshing, error, refresh, deletePost, retryTargets };
}
