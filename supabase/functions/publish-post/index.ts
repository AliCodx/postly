// Validates a post, creates one target per platform, and publishes in the background.
// Body: { postId, platforms: PlatformId[] }            -> first publish
//       { postId, retryTargetIds: string[] }           -> retry failed targets
import { adminClient } from '../_shared/admin.ts';
import { requireUser } from '../_shared/firebase-auth.ts';
import { handler, HttpError, json, readJson, runInBackground } from '../_shared/http.ts';
import { publishTarget, recomputePostStatus } from '../_shared/publish.ts';
import {
  isPlatformId,
  PLATFORM_RULES,
  type ConnectionRow,
  type PlatformId,
  type PostRow,
  type PostTargetRow,
} from '../_shared/types.ts';

interface Body {
  postId?: string;
  platforms?: unknown[];
  retryTargetIds?: string[];
}

Deno.serve(
  handler(async (req) => {
    if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    const user = await requireUser(req);
    const body = await readJson<Body>(req);
    if (!body.postId) throw new HttpError(400, 'postId is required.');

    const admin = adminClient();
    const { data: post } = await admin
      .from('posts')
      .select('*')
      .eq('id', body.postId)
      .eq('user_id', user.uid)
      .single<PostRow>();
    if (!post) throw new HttpError(404, 'Post not found.');
    if (!post.media_path) throw new HttpError(400, 'Attach an image or video before publishing.');

    let targets: PostTargetRow[];

    if (body.retryTargetIds?.length) {
      const { data } = await admin
        .from('post_targets')
        .select('*')
        .eq('post_id', post.id)
        .eq('status', 'failed')
        .in('id', body.retryTargetIds);
      targets = (data ?? []) as PostTargetRow[];
      if (targets.length === 0) throw new HttpError(400, 'Nothing to retry.');
      // Re-link to the current connection in case the user reconnected.
      for (const t of targets) {
        const { data: conn } = await admin
          .from('connections')
          .select('id')
          .eq('user_id', user.uid)
          .eq('platform', t.platform)
          .eq('status', 'active')
          .maybeSingle();
        if (!conn) throw new HttpError(400, `${PLATFORM_RULES[t.platform].name} is not connected.`);
        t.connection_id = conn.id;
        t.attempts = 0;
        t.provider_state = {};
        await admin
          .from('post_targets')
          .update({ connection_id: conn.id, attempts: 0, provider_state: {}, status: 'pending', error: null })
          .eq('id', t.id);
      }
    } else {
      if (post.status !== 'draft') throw new HttpError(409, 'This post was already published.');
      const platforms = [...new Set(body.platforms ?? [])].filter(isPlatformId) as PlatformId[];
      if (platforms.length === 0) throw new HttpError(400, 'Select at least one platform.');

      const { data: connections } = await admin
        .from('connections')
        .select('*')
        .eq('user_id', user.uid)
        .in('platform', platforms);
      const byPlatform = new Map((connections as ConnectionRow[] | null ?? []).map((c) => [c.platform, c]));

      for (const platform of platforms) {
        const rules = PLATFORM_RULES[platform];
        const connection = byPlatform.get(platform);
        if (!connection) throw new HttpError(400, `${rules.name} is not connected.`);
        if (connection.status !== 'active') throw new HttpError(400, `${rules.name} needs to be reconnected.`);
        if (!rules.supportedTypes.includes(post.type)) {
          throw new HttpError(400, `${rules.name} does not support ${post.type} posts.`);
        }
        if (post.caption.length > rules.charLimit) {
          throw new HttpError(400, `Caption is too long for ${rules.name} (max ${rules.charLimit} characters).`);
        }
      }

      const { data, error } = await admin
        .from('post_targets')
        .insert(platforms.map((platform) => ({
          post_id: post.id,
          platform,
          connection_id: byPlatform.get(platform)!.id,
          status: 'pending',
        })))
        .select('*');
      if (error) throw error;
      targets = data as PostTargetRow[];
    }

    await admin.from('posts').update({ status: 'publishing' }).eq('id', post.id);

    runInBackground(
      Promise.allSettled(targets.map((t) => publishTarget(post, t))).then(() => recomputePostStatus(post.id)),
    );

    return json(
      { postId: post.id, targets: targets.map((t) => ({ id: t.id, platform: t.platform })) },
      202,
    );
  }),
);
