// Starts an OAuth flow: stores a single-use state and returns the provider's authorize URL.
import { adminClient } from '../_shared/admin.ts';
import { pkcePair, randomToken } from '../_shared/crypto.ts';
import { oauthCallbackUrl } from '../_shared/env.ts';
import { requireUser } from '../_shared/firebase-auth.ts';
import { handler, HttpError, json, readJson } from '../_shared/http.ts';
import { OAUTH_STATE_TTL_MS, validateAppRedirect } from '../_shared/oauth.ts';
import { getProvider } from '../_shared/providers/index.ts';
import { isPlatformId } from '../_shared/types.ts';

Deno.serve(
  handler(async (req) => {
    if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    const user = await requireUser(req);
    const body = await readJson<{ platform?: unknown; appRedirect?: unknown }>(req);

    if (!isPlatformId(body.platform)) throw new HttpError(400, 'Unknown platform.');
    const appRedirect = validateAppRedirect(body.appRedirect);
    const provider = getProvider(body.platform);

    const state = randomToken(32);
    const pkce = provider.usesPkce ? await pkcePair() : null;

    const admin = adminClient();
    // Make sure the profile exists (FK) even if auth-sync hasn't run yet.
    const { error: profileError } = await admin
      .from('profiles')
      .upsert({ id: user.uid, email: user.email }, { onConflict: 'id', ignoreDuplicates: true });
    if (profileError) throw profileError;

    const { error } = await admin.from('oauth_states').insert({
      state,
      user_id: user.uid,
      platform: body.platform,
      code_verifier: pkce?.verifier ?? null,
      app_redirect: appRedirect,
      expires_at: new Date(Date.now() + OAUTH_STATE_TTL_MS).toISOString(),
    });
    if (error) throw error;

    const authUrl = provider.buildAuthUrl({
      state,
      redirectUri: oauthCallbackUrl(),
      codeChallenge: pkce?.challenge,
    });
    return json({ authUrl });
  }),
);
