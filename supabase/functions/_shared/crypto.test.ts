import { assert, assertEquals, assertNotEquals, assertRejects } from 'jsr:@std/assert@1';
import { base64Url, decrypt, encrypt, importKey, pkcePair, randomToken } from './crypto.ts';

const keyB64 = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));

Deno.test('encrypt/decrypt round trip', async () => {
  const key = await importKey(keyB64);
  const secret = 'EAAB-very-secret-access-token';
  const enc = await encrypt(secret, key);
  assert(enc.startsWith('v1:'));
  assert(!enc.includes(secret));
  assertEquals(await decrypt(enc, key), secret);
});

Deno.test('same plaintext encrypts differently (random IV)', async () => {
  const key = await importKey(keyB64);
  assertNotEquals(await encrypt('x', key), await encrypt('x', key));
});

Deno.test('tampered ciphertext is rejected', async () => {
  const key = await importKey(keyB64);
  const [v, iv, data] = (await encrypt('token', key)).split(':');
  const flipped = data.slice(0, -2) + (data.at(-2) === 'A' ? 'B' : 'A') + data.at(-1);
  await assertRejects(() => decrypt(`${v}:${iv}:${flipped}`, key));
});

Deno.test('wrong key is rejected', async () => {
  const enc = await encrypt('token', await importKey(keyB64));
  const other = await importKey(btoa(String.fromCharCode(...new Uint8Array(32))));
  await assertRejects(() => decrypt(enc, other));
});

Deno.test('rejects keys that are not 32 bytes', async () => {
  await assertRejects(() => importKey(btoa('short')));
});

Deno.test('PKCE challenge is S256 of verifier', async () => {
  const { verifier, challenge } = await pkcePair();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  assertEquals(challenge, base64Url(new Uint8Array(digest)));
  assert(/^[A-Za-z0-9_-]{43,128}$/.test(verifier));
});

Deno.test('random tokens are url-safe and unique', () => {
  const a = randomToken();
  assert(/^[A-Za-z0-9_-]+$/.test(a));
  assertNotEquals(a, randomToken());
});
