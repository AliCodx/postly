// YouTube Data API v3 via Google OAuth (web application client).
import { requireEnv } from '../env.ts';
import { apiFetch, expiresIn, form } from './api.ts';
import { ProviderError, type ConnectResult, type Provider, type TokenSet } from './types.ts';

const NAME = 'YouTube';
const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
];

/** YouTube titles are required and max 100 chars; derive from the caption's first line. */
export function buildTitle(caption: string, isShort: boolean): string {
  const firstLine = caption.split('\n').map((l) => l.trim()).find(Boolean) ?? 'New video';
  const suffix = isShort && !/#shorts/i.test(firstLine) ? ' #Shorts' : '';
  const max = 100 - suffix.length;
  const base = firstLine.length > max ? `${firstLine.slice(0, max - 1).trimEnd()}…` : firstLine;
  return `${base}${suffix}`.replace(/[<>]/g, '');
}

export const youtube: Provider = {
  id: 'youtube',
  refreshWindowSeconds: 300,
  usesPkce: true,

  buildAuthUrl({ state, redirectUri, codeChallenge }) {
    const params = new URLSearchParams({
      client_id: requireEnv('GOOGLE_OAUTH_CLIENT_ID'),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
    });
    if (codeChallenge) {
      params.set('code_challenge', codeChallenge);
      params.set('code_challenge_method', 'S256');
    }
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  },

  async connect({ code, redirectUri, codeVerifier }): Promise<ConnectResult> {
    const body: Record<string, string> = {
      code,
      client_id: requireEnv('GOOGLE_OAUTH_CLIENT_ID'),
      client_secret: requireEnv('GOOGLE_OAUTH_CLIENT_SECRET'),
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    };
    if (codeVerifier) body.code_verifier = codeVerifier;
    const data = await apiFetch(NAME, 'https://oauth2.googleapis.com/token', { method: 'POST', body: form(body) });

    const tokens: TokenSet = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresAt: expiresIn(data.expires_in),
      scopes: typeof data.scope === 'string' ? data.scope.split(' ') : SCOPES,
    };
    if (!tokens.scopes?.includes(SCOPES[0])) {
      throw new ProviderError('YouTube upload permission was not granted. Please allow uploading when connecting.');
    }

    const channels = await apiFetch(NAME, 'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    const channel = channels.items?.[0];
    if (!channel) {
      throw new ProviderError('This Google account has no YouTube channel. Create a channel on YouTube first.');
    }
    return {
      tokens,
      account: {
        accountId: channel.id,
        accountName: channel.snippet?.title ?? 'YouTube channel',
        avatarUrl: channel.snippet?.thumbnails?.default?.url ?? null,
        metadata: { customUrl: channel.snippet?.customUrl ?? null },
      },
    };
  },

  async refresh(tokens) {
    if (!tokens.refreshToken) throw new ProviderError('YouTube session expired. Please reconnect.', false, true);
    const data = await apiFetch(NAME, 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: form({
        client_id: requireEnv('GOOGLE_OAUTH_CLIENT_ID'),
        client_secret: requireEnv('GOOGLE_OAUTH_CLIENT_SECRET'),
        refresh_token: tokens.refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? tokens.refreshToken,
      expiresAt: expiresIn(data.expires_in),
      scopes: tokens.scopes,
    };
  },

  async publish(ctx) {
    const isShort = ctx.type === 'short';

    // 1. Start a resumable upload session.
    const init = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ctx.accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': ctx.media.mime,
          'X-Upload-Content-Length': String(ctx.media.size),
        },
        body: JSON.stringify({
          snippet: { title: buildTitle(ctx.caption, isShort), description: ctx.caption, categoryId: '22' },
          // Unverified Google apps are force-locked to private by YouTube.
          status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
        }),
      },
    );
    const sessionUrl = init.headers.get('Location');
    if (!init.ok || !sessionUrl) {
      const err = await init.json().catch(() => null);
      throw new ProviderError(
        `YouTube: ${err?.error?.message ?? `could not start upload (HTTP ${init.status})`}`,
        init.status >= 500,
        init.status === 401,
      );
    }

    // 2. Stream the file from Storage straight to YouTube.
    const source = await fetch(ctx.media.signedUrl);
    if (!source.ok || !source.body) throw new ProviderError('Could not read the media file from storage.', true);

    const video = await apiFetch(NAME, sessionUrl, {
      method: 'PUT',
      headers: { 'Content-Type': ctx.media.mime, 'Content-Length': String(ctx.media.size) },
      body: source.body,
    });

    return {
      status: 'published',
      externalId: video.id,
      externalUrl: isShort ? `https://www.youtube.com/shorts/${video.id}` : `https://www.youtube.com/watch?v=${video.id}`,
    };
  },

  async revoke(tokens) {
    const token = tokens.refreshToken ?? tokens.accessToken;
    await apiFetch(NAME, `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
};
