import { assertEquals, assertRejects } from 'jsr:@std/assert@1';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'npm:jose@5.9.6';
import { verifyFirebaseToken } from './firebase-auth.ts';
import { HttpError } from './http.ts';

const PROJECT = 'postly-test';
const { publicKey, privateKey } = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
const jwks = createLocalJWKSet({ keys: [jwk] });

function token(overrides: { iss?: string; aud?: string; exp?: string | number; sub?: string; role?: string } = {}) {
  return new SignJWT({ email: 'a@b.com', ...(overrides.role ? { role: overrides.role } : {}) })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(overrides.iss ?? `https://securetoken.google.com/${PROJECT}`)
    .setAudience(overrides.aud ?? PROJECT)
    .setSubject(overrides.sub ?? 'firebaseUid123')
    .setIssuedAt()
    .setExpirationTime(overrides.exp ?? '1h')
    .sign(privateKey);
}

Deno.test('accepts a valid Firebase token', async () => {
  const user = await verifyFirebaseToken(await token(), PROJECT, jwks);
  assertEquals(user.uid, 'firebaseUid123');
  assertEquals(user.email, 'a@b.com');
  assertEquals(user.hasAuthenticatedRole, false);
});

Deno.test('detects the authenticated role claim', async () => {
  const user = await verifyFirebaseToken(await token({ role: 'authenticated' }), PROJECT, jwks);
  assertEquals(user.hasAuthenticatedRole, true);
});

Deno.test('rejects wrong audience', async () => {
  await assertRejects(() => verifyFirebaseToken(token({ aud: 'other' }) as never, PROJECT, jwks), HttpError);
  await assertRejects(async () => verifyFirebaseToken(await token({ aud: 'other' }), PROJECT, jwks), HttpError);
});

Deno.test('rejects wrong issuer', async () => {
  await assertRejects(
    async () => verifyFirebaseToken(await token({ iss: 'https://evil.example' }), PROJECT, jwks),
    HttpError,
  );
});

Deno.test('rejects expired token', async () => {
  const past = Math.floor(Date.now() / 1000) - 60;
  await assertRejects(async () => verifyFirebaseToken(await token({ exp: past }), PROJECT, jwks), HttpError);
});

Deno.test('rejects token signed by another key', async () => {
  const other = await generateKeyPair('RS256');
  const forged = await new SignJWT({})
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(`https://securetoken.google.com/${PROJECT}`)
    .setAudience(PROJECT)
    .setSubject('attacker')
    .setExpirationTime('1h')
    .sign(other.privateKey);
  await assertRejects(() => verifyFirebaseToken(forged, PROJECT, jwks), HttpError);
});
