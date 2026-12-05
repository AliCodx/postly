// Facebook only: switch which Page Postly publishes to.
import { adminClient } from '../_shared/admin.ts';
import { requireUser } from '../_shared/firebase-auth.ts';
import { handler, HttpError, json, readJson } from '../_shared/http.ts';
import { listPages, pagesMetadata } from '../_shared/providers/facebook.ts';
import { ProviderError } from '../_shared/providers/index.ts';
import { loadTokens, saveTokens } from '../_shared/tokens.ts';
import type { ConnectionRow } from '../_shared/types.ts';

Deno.serve(
  handler(async (req) => {
    if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    const user = await requireUser(req);
    const { pageId } = await readJson<{ pageId?: string }>(req);
    if (!pageId) throw new HttpError(400, 'pageId is required.');

    const admin = adminClient();
    const { data: connection } = await admin
      .from('connections')
      .select('*')
      .eq('user_id', user.uid)
      .eq('platform', 'facebook')
      .single<ConnectionRow>();
    if (!connection) throw new HttpError(404, 'Facebook is not connected.');

    const tokens = await loadTokens(connection.id);
    if (!tokens.refreshToken) throw new HttpError(409, 'Please reconnect Facebook to switch Pages.');

    let pages;
    try {
      pages = await listPages(tokens.refreshToken);
    } catch (error) {
      if (error instanceof ProviderError && error.authExpired) {
        await admin.from('connections').update({ status: 'expired' }).eq('id', connection.id);
        throw new HttpError(409, 'Your Facebook session expired. Please reconnect.');
      }
      throw error;
    }
    const page = pages.find((p) => p.id === pageId);
    if (!page) throw new HttpError(404, 'That Page is no longer available to this account.');

    await saveTokens(connection.id, { ...tokens, accessToken: page.accessToken, expiresAt: null });
    const { error } = await admin
      .from('connections')
      .update({
        account_id: page.id,
        account_name: page.name,
        avatar_url: page.pictureUrl,
        metadata: pagesMetadata(pages),
        status: 'active',
      })
      .eq('id', connection.id);
    if (error) throw error;

    return json({ ok: true });
  }),
);
