// Runs every minute via pg_cron. Polls 'processing' targets and retries
// 'pending' targets that were interrupted or hit a transient error.
import { adminClient } from '../_shared/admin.ts';
import { requireEnv } from '../_shared/env.ts';
import { handler, HttpError, json } from '../_shared/http.ts';
import { checkTarget, MAX_ATTEMPTS, publishTarget, recomputePostStatus } from '../_shared/publish.ts';
import type { PostRow, PostTargetRow } from '../_shared/types.ts';

const BATCH_SIZE = 20;
const STALE_PENDING_MS = 2 * 60 * 1000;

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(
  handler(async (req) => {
    const secret = req.headers.get('x-worker-secret') ?? '';
    if (!timingSafeEqual(secret, requireEnv('WORKER_SECRET'))) throw new HttpError(401, 'Unauthorized.');

    const admin = adminClient();
    const staleBefore = new Date(Date.now() - STALE_PENDING_MS).toISOString();

    const { data: targets, error } = await admin
      .from('post_targets')
      .select('*, posts!inner(*)')
      .or(`status.eq.processing,and(status.eq.pending,updated_at.lt.${staleBefore})`)
      .order('updated_at', { ascending: true })
      .limit(BATCH_SIZE);
    if (error) throw error;

    const touchedPosts = new Set<string>();
    await Promise.allSettled(
      (targets ?? []).map(async (row: PostTargetRow & { posts: PostRow }) => {
        const { posts: post, ...target } = row;
        touchedPosts.add(post.id);
        if (target.status === 'processing') {
          await checkTarget(post, target);
        } else if (target.attempts >= MAX_ATTEMPTS) {
          await admin
            .from('post_targets')
            .update({ status: 'failed', error: target.error ?? 'Publishing failed after several attempts.' })
            .eq('id', target.id);
        } else {
          await publishTarget(post, target);
        }
      }),
    );

    await Promise.allSettled([...touchedPosts].map(recomputePostStatus));
    return json({ processed: targets?.length ?? 0 });
  }),
);
