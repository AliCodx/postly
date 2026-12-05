import { adminClient } from './admin.ts';
import { getProvider, ProviderError, type PublishContext, type PublishResult } from './providers/index.ts';
import { getValidTokens, markConnectionExpired } from './tokens.ts';
import type { ConnectionRow, PostRow, PostTargetRow } from './types.ts';

export const MAX_ATTEMPTS = 3;
export const PROCESSING_TIMEOUT_MS = 30 * 60 * 1000;
const SIGNED_URL_TTL_SECONDS = 6 * 3600;

async function updateTarget(id: string, patch: Partial<PostTargetRow>): Promise<void> {
  await adminClient()
    .from('post_targets')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
}

async function applyResult(target: PostTargetRow, result: PublishResult): Promise<void> {
  if (result.status === 'published') {
    await updateTarget(target.id, {
      status: 'published',
      external_id: result.externalId,
      external_url: result.externalUrl ?? null,
      error: null,
    });
  } else if (result.status === 'processing') {
    await updateTarget(target.id, { status: 'processing', provider_state: result.providerState, error: null });
  } else {
    await updateTarget(target.id, { status: 'failed', error: result.error });
  }
}

async function buildContext(
  post: PostRow,
  target: PostTargetRow,
): Promise<{ ctx: PublishContext; connection: ConnectionRow }> {
  const admin = adminClient();
  if (!target.connection_id) throw new ProviderError('This account was disconnected. Reconnect it and retry.');

  const { data: connection } = await admin
    .from('connections')
    .select('*')
    .eq('id', target.connection_id)
    .eq('user_id', post.user_id)
    .single<ConnectionRow>();
  if (!connection) throw new ProviderError('This account was disconnected. Reconnect it and retry.');

  if (!post.media_path || !post.media_size || !post.media_mime) {
    throw new ProviderError('This post has no media attached.');
  }
  const { data: signed, error } = await admin.storage
    .from('post-media')
    .createSignedUrl(post.media_path, SIGNED_URL_TTL_SECONDS);
  if (error || !signed) throw new ProviderError('The media file could not be found in storage.');

  const tokens = await getValidTokens(connection);
  return {
    connection,
    ctx: {
      type: post.type,
      caption: post.caption,
      media: { signedUrl: signed.signedUrl, mime: post.media_mime, size: post.media_size },
      accessToken: tokens.accessToken,
      accountId: connection.account_id,
      accountName: connection.account_name,
      metadata: connection.metadata ?? {},
      providerState: target.provider_state ?? {},
    },
  };
}

async function handleError(target: PostTargetRow, error: unknown): Promise<void> {
  const err = error instanceof ProviderError ? error : null;
  if (err?.authExpired && target.connection_id) await markConnectionExpired(target.connection_id);
  if (!err) console.error(`Publish target ${target.id} failed:`, error);

  const message = err?.message ?? 'Unexpected error while publishing.';
  const retryable = Boolean(err?.retryable) && target.attempts < MAX_ATTEMPTS;
  // Retryable errors go back to 'pending' so the worker retries them.
  await updateTarget(target.id, { status: retryable ? 'pending' : 'failed', error: message });
}

/** Runs the initial publish (or a retry) for one target. */
export async function publishTarget(post: PostRow, target: PostTargetRow): Promise<void> {
  const attempts = target.attempts + 1;
  await updateTarget(target.id, { status: 'pending', attempts, error: null });
  const current = { ...target, attempts };
  try {
    const { ctx, connection } = await buildContext(post, current);
    const result = await getProvider(connection.platform).publish(ctx);
    await applyResult(current, result);
  } catch (error) {
    await handleError(current, error);
  }
}

/** Polls a 'processing' target (Instagram containers, FB reels, TikTok). */
export async function checkTarget(post: PostRow, target: PostTargetRow): Promise<void> {
  if (Date.now() - new Date(target.updated_at).getTime() > PROCESSING_TIMEOUT_MS) {
    await updateTarget(target.id, { status: 'failed', error: 'The platform took too long to process the media.' });
    return;
  }
  try {
    const { ctx, connection } = await buildContext(post, target);
    const provider = getProvider(connection.platform);
    if (!provider.checkStatus) return;
    const result = await provider.checkStatus(ctx);
    // Keep updated_at unchanged while still processing so the timeout above works.
    if (result.status === 'processing') return;
    await applyResult(target, result);
  } catch (error) {
    const err = error instanceof ProviderError ? error : null;
    if (err?.retryable) return; // transient: poll again next minute
    await handleError({ ...target, attempts: MAX_ATTEMPTS }, error);
  }
}

/** Derives the post's overall status from its targets. */
export async function recomputePostStatus(postId: string): Promise<void> {
  const admin = adminClient();
  const { data: targets } = await admin.from('post_targets').select('status').eq('post_id', postId);
  if (!targets || targets.length === 0) return;

  const statuses = targets.map((t: { status: string }) => t.status);
  let status: PostRow['status'];
  if (statuses.some((s) => s === 'pending' || s === 'processing')) status = 'publishing';
  else if (statuses.every((s) => s === 'published')) status = 'published';
  else if (statuses.every((s) => s === 'failed')) status = 'failed';
  else status = 'partial';

  await admin.from('posts').update({ status }).eq('id', postId);
}
