import { useState, useCallback } from 'react';
import type { PlatformId, PostType } from '@/types/global.types';
import type { PostDraft } from '@/features/posts/types/post.types';
import postService from '@/features/posts/services/post-service';

export function useCreatePost() {
  const [postType, setPostType] = useState<PostType>('image');
  const [caption, setCaption] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>([]);
  const [mediaUri, setMediaUri] = useState<string | undefined>();
  const [mediaMime, setMediaMime] = useState<string | undefined>();
  const [mediaSize, setMediaSize] = useState<number | undefined>();
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const setMedia = useCallback(
    (uri?: string, mime?: string, size?: number) => {
      setMediaUri(uri);
      setMediaMime(mime);
      setMediaSize(size);
    },
    [],
  );

  const togglePlatform = useCallback((platformId: PlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId)
        ? prev.filter((id) => id !== platformId)
        : [...prev, platformId],
    );
  }, []);

  const resetForm = useCallback(() => {
    setPostType('image');
    setCaption('');
    setSelectedPlatforms([]);
    setMediaUri(undefined);
    setMediaMime(undefined);
    setMediaSize(undefined);
    setError(undefined);
  }, []);

  const publish = useCallback(async (): Promise<boolean> => {
    setError(undefined);

    if (!caption.trim()) {
      setError('Please enter a caption');
      return false;
    }
    if (!mediaUri) {
      setError('Please attach an image or video before publishing');
      return false;
    }
    if (selectedPlatforms.length === 0) {
      setError('Please select at least one platform');
      return false;
    }

    const draft: PostDraft = {
      type: postType,
      caption: caption.trim(),
      platforms: selectedPlatforms,
      mediaUri,
      mediaMime,
      mediaSize,
    };

    setIsPublishing(true);
    try {
      await postService.createPost(draft, { publishNow: true });
      resetForm();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setIsPublishing(false);
    }
  }, [
    postType,
    caption,
    selectedPlatforms,
    mediaUri,
    mediaMime,
    mediaSize,
    resetForm,
  ]);

  return {
    postType,
    setPostType,
    caption,
    setCaption,
    selectedPlatforms,
    togglePlatform,
    mediaUri,
    mediaMime,
    mediaSize,
    setMediaUri,
    setMedia,
    isPublishing,
    error,
    publish,
    resetForm,
  };
}
