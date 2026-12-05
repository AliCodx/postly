// TikTok Login Kit + Content Posting API (Direct Post).
// Unaudited apps can only post as SELF_ONLY (private).
import { requireEnv } from '../env.ts';
import { apiFetch, expiresIn, form } from './api.ts';
import { ProviderError, type ConnectResult, type Provider, type TokenSet } from './types.ts';

const NAME = 'TikTok';
const SCOPES = ['user.info.basic', 'user.info.profile', 'video.publish'];
const API = 'https://open.tiktokapis.com/v2';

const MB = 1024 * 1024;
const SINGLE_CHUNK_MAX = 64 * MB;
const CHUNK_SIZE = 10 * MB;

/**
 * TikTok chunk rules: files <= 64MB may be one chunk; otherwise chunks are
 * 5-64MB and the final chunk absorbs the remainder (up to 128MB).
 */
export function planChunks(size: number): { chunkSize: number; total: number; ranges: [number, number][] } {
  if (size <= SINGLE_CHUNK_MAX) return { chunkSize: size, total: 1, ranges: [[0, size - 1]] };
  const total = Math.floor(size / CHUNK_SIZE);
  const ranges: [number, number][] = [];
  for (let i = 0; i < total; i++) {
    const start = i * CHUNK_SIZE;
    const end = i === total - 1 ? size - 1 : start + CHUNK_SIZE - 1;
    ranges.push([start, end]);
  }
  return { chunkSize: CHUNK_SIZE, total, ranges };
}

function tokenSetFrom(data: any): TokenSet {
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: expiresIn(data.expires_in),
    refreshExpiresAt: expiresIn(data.refresh_expires_in),
    scopes: typeof data.scope === 'string' ? data.scope.split(',') : SCOPES,
  };
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json; charset=UTF-8',
});

export const tiktok: Provider = {
  id: 'tiktok',
  refreshWindowSeconds: 600,
  usesPkce: false,

  buildAuthUrl({ state, redirectUri }) {
    const params = new URLSearchParams({
      client_key: requireEnv('TIKTOK_CLIENT_KEY'),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES.join(','),
      state,
    });
    return `https://www.tiktok.com/v2/auth/authorize/?${params}`;
  },

  async connect({ code, redirectUri }): Promise<ConnectResult> {
    const data = await apiFetch(NAME, `${API}/oauth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({
        client_key: requireEnv('TIKTOK_CLIENT_KEY'),
        client_secret: requireEnv('TIKTOK_CLIENT_SECRET'),
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    });
    const tokens = tokenSetFrom(data);
    if (!tokens.scopes?.includes('video.publish')) {
      throw new ProviderError('TikTok posting permission was not granted. Please allow it when connecting.');
    }

    const info = await apiFetch(NAME, `${API}/user/info/?fields=open_id,display_name,avatar_url,username`, {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    const user = info.data?.user ?? {};
    return {
      tokens,
      account: {
        accountId: user.open_id ?? data.open_id,
        accountName: user.username ? `@${user.username}` : (user.display_name ?? 'TikTok account'),
        avatarUrl: user.avatar_url ?? null,
        metadata: { username: user.username ?? null },
      },
    };
  },

  async refresh(tokens) {
    if (!tokens.refreshToken) throw new ProviderError('TikTok session expired. Please reconnect.', false, true);
    const data = await apiFetch(NAME, `${API}/oauth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({
        client_key: requireEnv('TIKTOK_CLIENT_KEY'),
        client_secret: requireEnv('TIKTOK_CLIENT_SECRET'),
        grant_type: 'refresh_token',
        refresh_token: tokens.refreshToken,
      }),
    });
    return tokenSetFrom(data);
  },

  async publish(ctx) {
    // 1. Which privacy levels may this creator use? (Unaudited apps: SELF_ONLY only.)
    const creator = await apiFetch(NAME, `${API}/post/publish/creator_info/query/`, {
      method: 'POST',
      headers: authHeaders(ctx.accessToken),
    });
    const options: string[] = creator.data?.privacy_level_options ?? ['SELF_ONLY'];
    let privacy = options.includes('PUBLIC_TO_EVERYONE') ? 'PUBLIC_TO_EVERYONE' : 'SELF_ONLY';

    // 2. Initialize a FILE_UPLOAD direct post.
    const plan = planChunks(ctx.media.size);
    const initUpload = (privacyLevel: string) =>
      apiFetch(NAME, `${API}/post/publish/video/init/`, {
        method: 'POST',
        headers: authHeaders(ctx.accessToken),
        body: JSON.stringify({
          post_info: { title: ctx.caption.slice(0, 2200), privacy_level: privacyLevel },
          source_info: {
            source: 'FILE_UPLOAD',
            video_size: ctx.media.size,
            chunk_size: plan.chunkSize,
            total_chunk_count: plan.total,
          },
        }),
      });

    const isUnauditedPrivateError = (err: unknown) =>
      err instanceof ProviderError &&
      err.message.includes('unaudited_client_can_only_post_to_private_accounts');
    const unauditedAccountError = () =>
      new ProviderError(
        'TikTok Sandbox apps can only post privately to a Private TikTok account. In the TikTok app, turn on Settings and privacy -> Privacy -> Private account, then tap Retry.',
      );

    let init;
    try {
      init = await initUpload(privacy);
    } catch (error) {
      if (!isUnauditedPrivateError(error)) throw error;
      if (privacy === 'SELF_ONLY') throw unauditedAccountError();

      privacy = 'SELF_ONLY';
      try {
        init = await initUpload(privacy);
      } catch (retryError) {
        if (isUnauditedPrivateError(retryError)) throw unauditedAccountError();
        throw retryError;
      }
    }
    const { publish_id: publishId, upload_url: uploadUrl } = init.data ?? {};
    if (!publishId || !uploadUrl) throw new ProviderError('TikTok did not return an upload URL.', true);

    // 3. Upload each chunk, streamed from Storage with HTTP Range requests.
    for (const [start, end] of plan.ranges) {
      const chunk = await fetch(ctx.media.signedUrl, { headers: { Range: `bytes=${start}-${end}` } });
      if (!chunk.ok || !chunk.body) throw new ProviderError('Could not read the media file from storage.', true);
      const put = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': ctx.media.mime || 'video/mp4',
          'Content-Length': String(end - start + 1),
          'Content-Range': `bytes ${start}-${end}/${ctx.media.size}`,
        },
        body: chunk.body,
      });
      if (!put.ok) throw new ProviderError(`TikTok upload failed (HTTP ${put.status}).`, put.status >= 500);
    }

    return { status: 'processing', providerState: { publishId, privacy } };
  },

  async checkStatus(ctx) {
    const publishId = String(ctx.providerState.publishId ?? '');
    const res = await apiFetch(NAME, `${API}/post/publish/status/fetch/`, {
      method: 'POST',
      headers: authHeaders(ctx.accessToken),
      body: JSON.stringify({ publish_id: publishId }),
    });
    const data = res.data ?? {};
    if (data.status === 'FAILED') {
      return { status: 'failed', error: `TikTok rejected the video (${data.fail_reason ?? 'unknown reason'}).` };
    }
    if (data.status === 'PUBLISH_COMPLETE') {
      const postId = data.publicaly_available_post_id?.[0] ?? data.publicly_available_post_id?.[0];
      const username = ctx.metadata.username as string | null;
      return {
        status: 'published',
        externalId: String(postId ?? publishId),
        // Private (SELF_ONLY) posts have no public id/URL.
        externalUrl: postId && username ? `https://www.tiktok.com/@${username}/video/${postId}` : null,
      };
    }
    return { status: 'processing', providerState: ctx.providerState };
  },

  async revoke(tokens) {
    await apiFetch(NAME, `${API}/oauth/revoke/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({
        client_key: requireEnv('TIKTOK_CLIENT_KEY'),
        client_secret: requireEnv('TIKTOK_CLIENT_SECRET'),
        token: tokens.accessToken,
      }),
    });
  },
};
