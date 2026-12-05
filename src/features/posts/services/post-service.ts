import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  PostDraft,
  PublishedPost,
} from '@/features/posts/types/post.types';
import { invokeFunction } from '@/services/functions';
import type {
  PlatformId,
  PostOverallStatus,
  PostType,
  PublishStatus,
} from '@/types/global.types';
import { firebaseAuth } from '@/utils/firebase';
import { supabase } from '@/utils/supabase';

const MAX_MEDIA_BYTES = 50 * 1024 * 1024; // 50 MB (Supabase free plan limit)

type PostTargetDbRow = {
  id: string;
  platform: PlatformId;
  status: PublishStatus;
  external_id: string | null;
  external_url: string | null;
  error: string | null;
};

type PostDbRow = {
  id: string;
  user_id: string;
  type: PostType;
  caption: string;
  media_path: string | null;
  status: PostOverallStatus;
  created_at: string;
  post_targets: PostTargetDbRow[] | null;
};

function inferMimeAndExt(
  uri: string,
  mime?: string,
  type?: PostType,
): { contentType: string; ext: string } {
  const cleanMime = mime?.toLowerCase().trim();
  if (cleanMime) {
    if (cleanMime === 'image/jpeg' || cleanMime === 'image/jpg') {
      return { contentType: 'image/jpeg', ext: 'jpg' };
    }
    if (cleanMime === 'image/png') {
      return { contentType: 'image/png', ext: 'png' };
    }
    if (cleanMime === 'image/webp') {
      return { contentType: 'image/webp', ext: 'webp' };
    }
    if (cleanMime === 'video/quicktime') {
      return { contentType: 'video/quicktime', ext: 'mov' };
    }
    if (cleanMime === 'video/mp4') {
      return { contentType: 'video/mp4', ext: 'mp4' };
    }
    const slashIdx = cleanMime.indexOf('/');
    const extFromMime = slashIdx > 0 ? cleanMime.slice(slashIdx + 1).split('+')[0] : '';
    if (extFromMime) {
      return { contentType: cleanMime, ext: extFromMime };
    }
  }

  const extMatch = uri.split('?')[0].match(/\.([a-zA-Z0-9]+)$/);
  const extFromUri = extMatch?.[1]?.toLowerCase();
  if (extFromUri === 'png') return { contentType: 'image/png', ext: 'png' };
  if (extFromUri === 'webp') return { contentType: 'image/webp', ext: 'webp' };
  if (extFromUri === 'jpg' || extFromUri === 'jpeg') {
    return { contentType: 'image/jpeg', ext: 'jpg' };
  }
  if (extFromUri === 'mov') return { contentType: 'video/quicktime', ext: 'mov' };
  if (extFromUri === 'mp4') return { contentType: 'video/mp4', ext: 'mp4' };

  if (type === 'image') return { contentType: 'image/jpeg', ext: 'jpg' };
  return { contentType: 'video/mp4', ext: 'mp4' };
}

type PostsListener = (posts: PublishedPost[]) => void;

class PostService {
  private listeners: Set<PostsListener> = new Set();
  private channel: RealtimeChannel | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private latestPosts: PublishedPost[] = [];
  private refreshInFlight: Promise<PublishedPost[]> | null = null;

  subscribe(listener: PostsListener): () => void {
    this.listeners.add(listener);
    this.startWatching();

    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stopWatching();
      }
    };
  }

  private notify(posts: PublishedPost[]) {
    this.latestPosts = posts;
    this.listeners.forEach((listener) => {
      try {
        listener(posts);
      } catch (e) {
        console.error('Error notifying posts listener:', e);
      }
    });
  }

  private async refreshAndNotify(): Promise<PublishedPost[]> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.getPosts()
        .then((posts) => {
          this.notify(posts);
          return posts;
        })
        .finally(() => {
          this.refreshInFlight = null;
        });
    }
    return this.refreshInFlight;
  }

  private startWatching() {
    const uid = firebaseAuth?.currentUser?.uid;
    if (!uid) return;

    if (!this.channel) {
      this.channel = supabase
        .channel(`postly-posts-${uid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'posts',
            filter: `user_id=eq.${uid}`,
          },
          () => {
            void this.refreshAndNotify().catch((err) =>
              console.warn('Realtime posts refresh failed:', err),
            );
          },
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'post_targets',
          },
          () => {
            void this.refreshAndNotify().catch((err) =>
              console.warn('Realtime targets refresh failed:', err),
            );
          },
        )
        .subscribe();
    }

    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => {
        const hasActiveWork = this.latestPosts.some(
          (p) =>
            p.status === 'publishing' ||
            p.platforms.some(
              (t) => t.status === 'pending' || t.status === 'processing',
            ),
        );
        if (hasActiveWork) {
          void this.refreshAndNotify().catch((err) =>
            console.warn('Polling refresh failed:', err),
          );
        }
      }, 8000);
    }
  }

  private stopWatching() {
    if (this.channel) {
      void supabase.removeChannel(this.channel);
      this.channel = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async uploadMedia(
    uri: string,
    type: PostType,
    mime?: string,
    knownSize?: number,
  ): Promise<{ path: string; mime: string; size: number }> {
    const uid = firebaseAuth?.currentUser?.uid;
    if (!uid) {
      throw new Error('You must be signed in to upload media.');
    }

    if (knownSize && knownSize > MAX_MEDIA_BYTES) {
      throw new Error('Media file exceeds the 50 MB limit.');
    }

    const res = await fetch(uri);
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > MAX_MEDIA_BYTES) {
      throw new Error('Media file exceeds the 50 MB limit.');
    }

    const { contentType, ext } = inferMimeAndExt(uri, mime, type);
    const rand = Math.random().toString(36).slice(2, 8);
    const storagePath = `${uid}/${Date.now()}_${rand}.${ext}`;

    const { error } = await supabase.storage
      .from('post-media')
      .upload(storagePath, buffer, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Media upload failed: ${error.message}`);
    }

    return {
      path: storagePath,
      mime: contentType,
      size: buffer.byteLength,
    };
  }

  async getPosts(): Promise<PublishedPost[]> {
    const uid = firebaseAuth?.currentUser?.uid;
    if (!uid) return [];

    const { data, error } = await supabase
      .from('posts')
      .select(
        'id, user_id, type, caption, media_path, status, created_at, post_targets(id, platform, status, external_id, external_url, error)',
      )
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data as PostDbRow[] | null) ?? [];

    const mediaPaths = [
      ...new Set(
        rows
          .map((r) => r.media_path)
          .filter((p): p is string => typeof p === 'string' && p.length > 0),
      ),
    ];

    const signedByPath = new Map<string, string>();
    if (mediaPaths.length > 0) {
      const { data: signedData } = await supabase.storage
        .from('post-media')
        .createSignedUrls(mediaPaths, 3600);
      for (const entry of signedData ?? []) {
        if (!entry.error && entry.path && entry.signedUrl) {
          signedByPath.set(entry.path, entry.signedUrl);
        }
      }
    }

    const mapped: PublishedPost[] = rows.map((row) => ({
      id: row.id,
      type: row.type,
      caption: row.caption,
      mediaPath: row.media_path,
      mediaUri: row.media_path ? signedByPath.get(row.media_path) : undefined,
      status: row.status,
      platforms: (row.post_targets ?? []).map((t) => ({
        id: t.id,
        platformId: t.platform,
        status: t.status,
        externalId: t.external_id,
        externalUrl: t.external_url,
        error: t.error,
      })),
      createdAt: row.created_at,
      userId: row.user_id,
    }));

    this.latestPosts = mapped;
    return mapped;
  }

  async createPost(
    draft: PostDraft,
    options?: { publishNow?: boolean },
  ): Promise<PublishedPost> {
    const uid = firebaseAuth?.currentUser?.uid;
    if (!uid) {
      throw new Error('You must be signed in to create a post.');
    }
    if (!draft.mediaUri) {
      throw new Error('Attach an image or video before continuing.');
    }

    const uploaded = await this.uploadMedia(
      draft.mediaUri,
      draft.type,
      draft.mediaMime,
      draft.mediaSize,
    );

    const { data: inserted, error } = await supabase
      .from('posts')
      .insert({
        user_id: uid,
        type: draft.type,
        caption: draft.caption,
        media_path: uploaded.path,
        media_mime: uploaded.mime,
        media_size: uploaded.size,
        status: 'draft',
      })
      .select('id')
      .single<{ id: string }>();

    if (error || !inserted) {
      throw new Error(error?.message ?? 'Could not save post.');
    }

    if (options?.publishNow !== false) {
      await invokeFunction('publish-post', {
        postId: inserted.id,
        platforms: draft.platforms,
      });
    }

    const posts = await this.refreshAndNotify();
    const created = posts.find((p) => p.id === inserted.id);
    if (created) return created;

    return {
      id: inserted.id,
      type: draft.type,
      caption: draft.caption,
      mediaPath: uploaded.path,
      mediaUri: draft.mediaUri,
      status: options?.publishNow === false ? 'draft' : 'publishing',
      platforms:
        options?.publishNow === false
          ? []
          : draft.platforms.map((platformId) => ({
              platformId,
              status: 'pending',
            })),
      createdAt: new Date().toISOString(),
      userId: uid,
    };
  }

  async retryTargets(postId: string, retryTargetIds: string[]): Promise<void> {
    await invokeFunction('publish-post', { postId, retryTargetIds });
    await this.refreshAndNotify();
  }

  async deletePost(id: string): Promise<void> {
    const { data: existing } = await supabase
      .from('posts')
      .select('media_path')
      .eq('id', id)
      .maybeSingle<{ media_path: string | null }>();

    const { error } = await supabase.from('posts').delete().eq('id', id);
    if (error) throw new Error(error.message);

    if (existing?.media_path) {
      await supabase.storage
        .from('post-media')
        .remove([existing.media_path])
        .catch((err) => console.warn('Storage cleanup warning:', err));
    }

    await this.refreshAndNotify();
  }

  async clearAll(): Promise<void> {
    const uid = firebaseAuth?.currentUser?.uid;
    if (!uid) return;

    const current = await this.getPosts();
    const paths = current
      .map((p) => p.mediaPath)
      .filter((p): p is string => typeof p === 'string' && p.length > 0);

    const { error } = await supabase.from('posts').delete().eq('user_id', uid);
    if (error) throw new Error(error.message);

    if (paths.length > 0) {
      await supabase.storage
        .from('post-media')
        .remove(paths)
        .catch((err) => console.warn('Storage cleanup warning:', err));
    }

    this.notify([]);
  }
}

const postService = new PostService();
export default postService;
