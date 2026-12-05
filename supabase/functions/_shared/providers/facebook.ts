// Facebook Pages publishing (Facebook Login for Business).
// The API cannot publish to personal profiles, only to Pages the user manages.
import { metaGraphVersion, requireEnv } from '../env.ts';
import { apiFetch, expiresIn, form } from './api.ts';
import { ProviderError, type ConnectResult, type Provider, type TokenSet } from './types.ts';

const NAME = 'Facebook';
const SCOPES = ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'];

const graph = (path: string) => `https://graph.facebook.com/${metaGraphVersion()}${path}`;

export interface FacebookPage {
  id: string;
  name: string;
  pictureUrl: string | null;
  accessToken: string;
}

/** Lists the Pages the user manages, with their (non-expiring) Page tokens. */
export async function listPages(userToken: string): Promise<FacebookPage[]> {
  const data = await apiFetch(
    NAME,
    graph(`/me/accounts?fields=id,name,access_token,picture{url}&limit=100&access_token=${encodeURIComponent(userToken)}`),
  );
  return (data.data ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    pictureUrl: p.picture?.data?.url ?? null,
    accessToken: p.access_token,
  }));
}

export function pagesMetadata(pages: FacebookPage[]) {
  // Never include page tokens: metadata is readable by the app.
  return { pages: pages.map(({ id, name, pictureUrl }) => ({ id, name, pictureUrl })) };
}

export const facebook: Provider = {
  id: 'facebook',
  // Page tokens derived from a long-lived user token do not expire.
  refreshWindowSeconds: 0,
  usesPkce: false,

  buildAuthUrl({ state, redirectUri }) {
    const params = new URLSearchParams({
      client_id: requireEnv('FACEBOOK_APP_ID'),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES.join(','),
      state,
    });
    return `https://www.facebook.com/${metaGraphVersion()}/dialog/oauth?${params}`;
  },

  async connect({ code, redirectUri }): Promise<ConnectResult> {
    const appId = requireEnv('FACEBOOK_APP_ID');
    const appSecret = requireEnv('FACEBOOK_APP_SECRET');

    const short = await apiFetch(
      NAME,
      graph(`/oauth/access_token?${new URLSearchParams({ client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code })}`),
    );
    const long = await apiFetch(
      NAME,
      graph(
        `/oauth/access_token?${new URLSearchParams({
          grant_type: 'fb_exchange_token',
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: short.access_token,
        })}`,
      ),
    );

    const pages = await listPages(long.access_token);
    if (pages.length === 0) {
      throw new ProviderError(
        'No Facebook Pages found. Facebook only allows publishing to Pages, so create a Page (or ask to be made a Page admin) and grant Postly access to it.',
      );
    }
    const page = pages[0];

    return {
      // Access token = the selected Page token. Refresh token slot holds the
      // long-lived USER token so we can switch Pages later.
      tokens: {
        accessToken: page.accessToken,
        refreshToken: long.access_token,
        expiresAt: null,
        refreshExpiresAt: expiresIn(long.expires_in),
        scopes: SCOPES,
      },
      account: {
        accountId: page.id,
        accountName: page.name,
        avatarUrl: page.pictureUrl,
        metadata: pagesMetadata(pages),
      },
    };
  },

  async publish(ctx) {
    const pageId = ctx.accountId;

    if (ctx.type === 'image') {
      const res = await apiFetch(NAME, graph(`/${pageId}/photos`), {
        method: 'POST',
        body: form({ url: ctx.media.signedUrl, caption: ctx.caption, access_token: ctx.accessToken }),
      });
      const postId = res.post_id ?? res.id;
      return { status: 'published', externalId: postId, externalUrl: `https://www.facebook.com/${postId}` };
    }

    if (ctx.type === 'video') {
      const res = await apiFetch(NAME, graph(`/${pageId}/videos`), {
        method: 'POST',
        body: form({ file_url: ctx.media.signedUrl, description: ctx.caption, access_token: ctx.accessToken }),
      });
      return {
        status: 'published',
        externalId: res.id,
        externalUrl: `https://www.facebook.com/${pageId}/videos/${res.id}`,
      };
    }

    // Short -> Facebook Reel: start, upload (by URL), finish.
    const start = await apiFetch(NAME, graph(`/${pageId}/video_reels`), {
      method: 'POST',
      body: form({ upload_phase: 'start', access_token: ctx.accessToken }),
    });
    await apiFetch(NAME, start.upload_url ?? `https://rupload.facebook.com/video-upload/${metaGraphVersion()}/${start.video_id}`, {
      method: 'POST',
      headers: { Authorization: `OAuth ${ctx.accessToken}`, file_url: ctx.media.signedUrl },
    });
    await apiFetch(NAME, graph(`/${pageId}/video_reels`), {
      method: 'POST',
      body: form({
        upload_phase: 'finish',
        video_id: start.video_id,
        video_state: 'PUBLISHED',
        description: ctx.caption,
        access_token: ctx.accessToken,
      }),
    });
    return { status: 'processing', providerState: { videoId: start.video_id } };
  },

  async checkStatus(ctx) {
    const videoId = String(ctx.providerState.videoId ?? '');
    const info = await apiFetch(
      NAME,
      graph(`/${videoId}?fields=status&access_token=${encodeURIComponent(ctx.accessToken)}`),
    );
    const status = info.status ?? {};
    if (status.video_status === 'error' || status.processing_phase?.status === 'error') {
      return { status: 'failed', error: 'Facebook could not process the reel. Use a vertical MP4 (H.264), 3-90 seconds.' };
    }
    if (status.publishing_phase?.status === 'complete' || status.video_status === 'ready') {
      return { status: 'published', externalId: videoId, externalUrl: `https://www.facebook.com/reel/${videoId}` };
    }
    return { status: 'processing', providerState: ctx.providerState };
  },

  async revoke(tokens: TokenSet) {
    const userToken = tokens.refreshToken;
    if (!userToken) return;
    await apiFetch(NAME, graph(`/me/permissions?access_token=${encodeURIComponent(userToken)}`), {
      method: 'DELETE',
    });
  },
};
