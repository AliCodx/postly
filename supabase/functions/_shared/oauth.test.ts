import { assertEquals, assertThrows } from 'jsr:@std/assert@1';
import { HttpError } from './http.ts';
import { isStateExpired, validateAppRedirect, withParams } from './oauth.ts';

Deno.test('allows postly:// and Expo dev redirects', () => {
  assertEquals(validateAppRedirect('postly://oauth-complete'), 'postly://oauth-complete');
  assertEquals(validateAppRedirect('exp://192.168.1.5:8081/--/oauth-complete'), 'exp://192.168.1.5:8081/--/oauth-complete');
});

Deno.test('rejects non-allowlisted redirects', () => {
  for (const bad of ['https://evil.example/steal', 'javascript:alert(1)', 'evilpostly://x', 42, null]) {
    assertThrows(() => validateAppRedirect(bad), HttpError);
  }
});

Deno.test('withParams handles existing query strings', () => {
  assertEquals(withParams('postly://oauth-complete', { status: 'success' }), 'postly://oauth-complete?status=success');
  assertEquals(withParams('exp://h/--/x?a=1', { status: 'error' }), 'exp://h/--/x?a=1&status=error');
});

Deno.test('state expiry', () => {
  const now = Date.now();
  assertEquals(isStateExpired(new Date(now - 1000).toISOString(), now), true);
  assertEquals(isStateExpired(new Date(now + 60_000).toISOString(), now), false);
});
