// Instagram API with Unified Login / Facebook Login (Business / Creator accounts).
import { metaGraphVersion, optionalEnv, requireEnv } from '../env.ts';
import { apiFetch, expiresIn, form } from './api.ts';
import { ProviderError, type ConnectResult, type Provider, type PublishContext, type PublishResult } from './types.ts';

const NAME = 'Instagram';
const SCOPES = [
  'instagram_basic',
  'instagram_content_publish',
  'pages_show_list',
  'pages_read_engagement',
];

const graph = (path: string) => `https://graph.facebook.com/${metaGraphVersion()}${path}`;

async function exchangeForLongLived(shortToken: string) {
  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: requireEnv('FACEBOOK_APP_ID'),
    client_secret: requireEnv('FACEBOOK_APP_SECRET'),
    fb_exchange_token: shortToken,
  });
  return apiFetch(NAME, graph(`/oauth/access_token?${params}`));
}

interface DiscoveredInstagramAccount {
  ig: {
    id: string;
    username?: string;
    name?: string;
    profile_picture_url?: string | null;
  };
  metadata: Record<string, unknown>;
}

const IG_FIELDS = 'id,username,name,profile_picture_url';

async function findInstagramAccount(
  accessToken: string,
  appId: string,
  appSecret: string,
): Promise<DiscoveredInstagramAccount | null> {
  // 1. Unified Login assigned Instagram accounts.
  try {
    const assigned = await apiFetch(
      NAME,
      graph(`/me/assigned_instagram_accounts?fields=${IG_FIELDS}&limit=100&access_token=${encodeURIComponent(accessToken)}`),
    );
    const first = assigned?.data?.[0];
    if (first?.id) return { ig: first, metadata: {} };
  } catch {
    // Edge unavailable for this token type; continue to fallbacks.
  }

  // 2. debug_token granular_scopes fallback (Unified Login target_ids).
  try {
    const debug = await apiFetch(
      NAME,
      graph(
        `/debug_token?${new URLSearchParams({
          input_token: accessToken,
          access_token: `${appId}|${appSecret}`,
        })}`,
      ),
    );
    const scopes: Array<{ scope?: string; target_ids?: string[] }> = debug?.data?.granular_scopes ?? [];
    const targetId = scopes.find((s) => s.scope?.startsWith('instagram_') && s.target_ids?.[0])?.target_ids?.[0];
    if (targetId) {
      const ig = await apiFetch(
        NAME,
        graph(`/${targetId}?fields=${IG_FIELDS}&access_token=${encodeURIComponent(accessToken)}`),
      );
      if (ig?.id) return { ig, metadata: {} };
    }
  } catch {
    // Fall through to Page-linked lookup.
  }

  // 3. Facebook Page-linked fallback.
  try {
    const accounts = await apiFetch(
      NAME,
      graph(
        `/me/accounts?fields=id,name,instagram_business_account{${IG_FIELDS}}&limit=100&access_token=${encodeURIComponent(accessToken)}`,
      ),
    );
    const linkedPage = (accounts.data ?? []).find((page: any) => Boolean(page?.instagram_business_account?.id));
    if (linkedPage?.instagram_business_account?.id) {
      return {
        ig: linkedPage.instagram_business_account,
        metadata: {
          pageId: String(linkedPage.id),
          pageName: linkedPage.name ?? null,
        },
      };
    }
  } catch {
    // Handled below if no account was found.
  }

  return null;
}

async function publishContainer(ctx: PublishContext, containerId: string): Promise<PublishResult> {
  const published = await apiFetch(NAME, graph(`/${ctx.accountId}/media_publish`), {
    method: 'POST',
    body: form({ creation_id: containerId, access_token: ctx.accessToken }),
  });
  let permalink: string | null = null;
  try {
    const media = await apiFetch(
      NAME,
      graph(`/${published.id}?fields=permalink&access_token=${encodeURIComponent(ctx.accessToken)}`),
    );
    permalink = media.permalink ?? null;
  } catch {
    // Permalink is a nice-to-have.
  }
  return { status: 'published', externalId: published.id, externalUrl: permalink };
}

export const instagram: Provider = {
  id: 'instagram',
  // Long-lived user tokens last ~60 days; refresh during the last week.
  refreshWindowSeconds: 7 * 24 * 3600,
  usesPkce: false,

  buildAuthUrl({ state, redirectUri }) {
    const configId = optionalEnv('INSTAGRAM_LOGIN_CONFIG_ID', '');
    if (configId) {
      const params = new URLSearchParams({
        client_id: requireEnv('FACEBOOK_APP_ID'),
        config_id: configId,
        display: 'popup',
        override_default_response_type: 'true',
        redirect_uri: redirectUri,
        response_type: 'code',
        state,
        prompt: 'login',
      });
      return `https://www.facebook.com/${metaGraphVersion()}/dialog/oauth?${params}`;
    }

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

    let accessToken: string = short.access_token;
    let expiresAt: Date | null = expiresIn(short.expires_in);
    if (short.expires_in) {
      try {
        const long = await exchangeForLongLived(short.access_token);
        if (long?.access_token) {
          accessToken = long.access_token;
          expiresAt = expiresIn(long.expires_in);
        }
      } catch {
        // Unified Login SUATs do not need (or accept) fb_exchange_token.
      }
    }
    const tokens = { accessToken, expiresAt, scopes: SCOPES };

    const discovered = await findInstagramAccount(tokens.accessToken, appId, appSecret);
    if (!discovered) {
      throw new ProviderError(
        'No Instagram Business or Creator account was found for this login. Switch your Instagram account to Business or Creator and select it during the Meta login flow.',
      );
    }
    const { ig, metadata } = discovered;

    return {
      tokens,
      account: {
        accountId: String(ig.id),
        accountName: ig.username ? `@${ig.username}` : (ig.name ?? 'Instagram account'),
        avatarUrl: ig.profile_picture_url ?? null,
        metadata,
      },
    };
  },

  async refresh(tokens) {
    if (tokens.expiresAt === null) return tokens;
    const data = await exchangeForLongLived(tokens.accessToken);
    return {
      accessToken: data.access_token,
      expiresAt: expiresIn(data.expires_in),
      scopes: tokens.scopes,
    };
  },

  async publish(ctx) {
    const body: Record<string, string> = { caption: ctx.caption, access_token: ctx.accessToken };
    if (ctx.type === 'image') {
      body.image_url = ctx.media.signedUrl;
    } else {
      body.media_type = 'REELS';
      body.video_url = ctx.media.signedUrl;
      body.share_to_feed = 'true';
    }
    const container = await apiFetch(NAME, graph(`/${ctx.accountId}/media`), {
      method: 'POST',
      body: form(body),
    });
    // Instagram downloads and processes the media asynchronously; the worker polls it.
    return { status: 'processing', providerState: { containerId: container.id } };
  },

  async checkStatus(ctx) {
    const containerId = String(ctx.providerState.containerId ?? '');
    if (!containerId) return { status: 'failed', error: 'Instagram: missing media container.' };

    const info = await apiFetch(
      NAME,
      graph(`/${containerId}?fields=status_code,status&access_token=${encodeURIComponent(ctx.accessToken)}`),
    );
    switch (info.status_code) {
      case 'FINISHED':
        return publishContainer(ctx, containerId);
      case 'IN_PROGRESS':
        return { status: 'processing', providerState: ctx.providerState };
      case 'PUBLISHED':
        return { status: 'published', externalId: containerId };
      default:
        return {
          status: 'failed',
          error: `Instagram could not process the media (${info.status ?? info.status_code}). Check format: JPEG images, or MP4/H.264 video 3-90s.`,
        };
    }
  },
};
