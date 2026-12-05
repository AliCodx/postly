import { adminClient } from '../_shared/admin.ts';
import { requireUser } from '../_shared/firebase-auth.ts';
import { handler, HttpError, json, readJson } from '../_shared/http.ts';
import { getProvider } from '../_shared/providers/index.ts';
import { loadTokens } from '../_shared/tokens.ts';
import type { ConnectionRow } from '../_shared/types.ts';

Deno.serve(
  handler(async (req) => {
    if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    const user = await requireUser(req);
    const { connectionId } = await readJson<{ connectionId?: string }>(req);
    if (!connectionId) throw new HttpError(400, 'connectionId is required.');

    const admin = adminClient();
    const { data: connection } = await admin
      .from('connections')
      .select('*')
      .eq('id', connectionId)
      .eq('user_id', user.uid)
      .single<ConnectionRow>();
    if (!connection) throw new HttpError(404, 'Connection not found.');

    // Best effort: revoke access on the platform side too.
    const provider = getProvider(connection.platform);
    if (provider.revoke) {
      try {
        await provider.revoke(await loadTokens(connection.id));
      } catch (error) {
        console.warn(`Revoke failed for ${connection.platform}:`, error);
      }
    }

    // platform_tokens rows are removed by ON DELETE CASCADE.
    const { error } = await admin.from('connections').delete().eq('id', connection.id);
    if (error) throw error;
    return json({ ok: true });
  }),
);
