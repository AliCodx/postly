import { adminClient } from './admin.ts';
import { decrypt, encrypt } from './crypto.ts';
import { getProvider, ProviderError, type TokenSet } from './providers/index.ts';
import type { ConnectionRow } from './types.ts';

const toIso = (d?: Date | null) => (d ? d.toISOString() : null);

export async function saveTokens(connectionId: string, tokens: TokenSet): Promise<void> {
  const { error } = await adminClient()
    .from('platform_tokens')
    .upsert({
      connection_id: connectionId,
      access_token_enc: await encrypt(tokens.accessToken),
      refresh_token_enc: tokens.refreshToken ? await encrypt(tokens.refreshToken) : null,
      expires_at: toIso(tokens.expiresAt),
      refresh_expires_at: toIso(tokens.refreshExpiresAt),
      scopes: tokens.scopes ?? null,
      updated_at: new Date().toISOString(),
    });
  if (error) throw error;
}

export async function loadTokens(connectionId: string): Promise<TokenSet> {
  const { data, error } = await adminClient()
    .from('platform_tokens')
    .select('*')
    .eq('connection_id', connectionId)
    .single();
  if (error || !data) throw new ProviderError('Account tokens are missing. Please reconnect.', false, true);
  return {
    accessToken: await decrypt(data.access_token_enc),
    refreshToken: data.refresh_token_enc ? await decrypt(data.refresh_token_enc) : null,
    expiresAt: data.expires_at ? new Date(data.expires_at) : null,
    refreshExpiresAt: data.refresh_expires_at ? new Date(data.refresh_expires_at) : null,
    scopes: data.scopes ?? undefined,
  };
}

export async function markConnectionExpired(connectionId: string): Promise<void> {
  await adminClient().from('connections').update({ status: 'expired' }).eq('id', connectionId);
}

/** Returns a usable access token, refreshing (and persisting) it when close to expiry. */
export async function getValidTokens(connection: ConnectionRow): Promise<TokenSet> {
  if (connection.status !== 'active') {
    throw new ProviderError(`${connection.platform} connection has expired. Please reconnect.`, false, true);
  }
  const provider = getProvider(connection.platform);
  const tokens = await loadTokens(connection.id);

  const expiresSoon =
    tokens.expiresAt && tokens.expiresAt.getTime() - Date.now() < provider.refreshWindowSeconds * 1000;
  if (!expiresSoon) return tokens;

  if (!provider.refresh) {
    if (tokens.expiresAt && tokens.expiresAt.getTime() < Date.now()) {
      await markConnectionExpired(connection.id);
      throw new ProviderError('Your session with this platform expired. Please reconnect.', false, true);
    }
    return tokens;
  }

  try {
    const refreshed = await provider.refresh(tokens);
    await saveTokens(connection.id, refreshed);
    return refreshed;
  } catch (error) {
    // Still-valid token: use it this time and retry the refresh later.
    if (tokens.expiresAt && tokens.expiresAt.getTime() > Date.now()) return tokens;
    await markConnectionExpired(connection.id);
    throw error instanceof ProviderError
      ? new ProviderError(error.message, false, true)
      : new ProviderError('Your session with this platform expired. Please reconnect.', false, true);
  }
}
