// AES-256-GCM token encryption + OAuth helpers (state, PKCE).

const VERSION = 'v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function base64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function importKey(base64Key: string): Promise<CryptoKey> {
  const raw = fromBase64(base64Key);
  if (raw.length !== 32) {
    throw new Error('TOKEN_ENCRYPTION_KEY must be 32 bytes, base64-encoded.');
  }
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

let cachedKey: Promise<CryptoKey> | null = null;

function defaultKey(): Promise<CryptoKey> {
  const value = Deno.env.get('TOKEN_ENCRYPTION_KEY');
  if (!value) throw new Error('Missing required secret: TOKEN_ENCRYPTION_KEY.');
  cachedKey ??= importKey(value);
  return cachedKey;
}

export async function encrypt(plaintext: string, key?: CryptoKey): Promise<string> {
  const k = key ?? (await defaultKey());
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(plaintext)),
  );
  return `${VERSION}:${toBase64(iv)}:${toBase64(ciphertext)}`;
}

export async function decrypt(payload: string, key?: CryptoKey): Promise<string> {
  const [version, ivB64, dataB64] = payload.split(':');
  if (version !== VERSION || !ivB64 || !dataB64) throw new Error('Unrecognized token format.');
  const k = key ?? (await defaultKey());
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(ivB64) },
    k,
    fromBase64(dataB64),
  );
  return new TextDecoder().decode(plaintext);
}

export function randomToken(bytes = 32): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function pkcePair(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomToken(48);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: base64Url(new Uint8Array(digest)) };
}
