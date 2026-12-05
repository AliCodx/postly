// Shared OAuth redirect URI for all platforms:
//   https://<project-ref>.supabase.co/functions/v1/oauth-callback
// Exchanges the code server-side, stores encrypted tokens, then deep-links back to the app.
import { adminClient } from '../_shared/admin.ts';
import { oauthCallbackUrl } from '../_shared/env.ts';
import { isStateExpired, withParams } from '../_shared/oauth.ts';
import { getProvider, ProviderError } from '../_shared/providers/index.ts';
import { saveTokens } from '../_shared/tokens.ts';
import type { PlatformId } from '../_shared/types.ts';

function redirect(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location } });
}

function errorPage(message: string): Response {
  const safe = message.replace(/[<>&"]/g, '');
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;padding:24px"><h2>Connection failed</h2><p>${safe}</p><p>You can close this window and return to Postly.</p></body>`,
    { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const state = url.searchParams.get('state');
  if (!state) return errorPage('Missing OAuth state.');

  const admin = adminClient();

  // Consume the state (single use): delete and return it in one statement.
  const { data: rows } = await admin.from('oauth_states').delete().eq('state', state).select('*');
  const saved = rows?.[0];
  if (!saved) return errorPage('This sign-in link has already been used or is invalid. Please try again.');

  const platform = saved.platform as PlatformId;
  const back = (status: 'success' | 'error' | 'cancelled', message?: string) =>
    redirect(withParams(saved.app_redirect, { platform, status, ...(message ? { message } : {}) }));

  if (isStateExpired(saved.expires_at)) return back('error', 'The sign-in took too long. Please try again.');

  // User declined on the platform's consent screen.
  const providerError = url.searchParams.get('error');
  if (providerError) {
    const denied = /denied|cancel/i.test(providerError + (url.searchParams.get('error_reason') ?? ''));
    return back(denied ? 'cancelled' : 'error', url.searchParams.get('error_description') ?? providerError);
  }

  const code = url.searchParams.get('code');
  if (!code) return back('error', 'The platform did not return an authorization code.');

  try {
    const { tokens, account } = await getProvider(platform).connect({
      code,
      redirectUri: oauthCallbackUrl(),
      codeVerifier: saved.code_verifier ?? undefined,
    });

    const { data: connection, error } = await admin
      .from('connections')
      .upsert(
        {
          user_id: saved.user_id,
          platform,
          account_id: account.accountId,
          account_name: account.accountName,
          avatar_url: account.avatarUrl ?? null,
          metadata: account.metadata ?? {},
          status: 'active',
          connected_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,platform' },
      )
      .select('id')
      .single();
    if (error || !connection) throw error ?? new Error('Failed to save connection.');

    await saveTokens(connection.id, tokens);
    return back('success');
  } catch (error) {
    console.error(`OAuth callback failed for ${platform}:`, error);
    const message = error instanceof ProviderError ? error.message : 'Could not connect the account. Please try again.';
    return back('error', message);
  }
});
