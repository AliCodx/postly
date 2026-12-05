import { assert, assertEquals } from 'jsr:@std/assert@1';

// Providers read their client IDs from env at call time.
Deno.env.set('SUPABASE_URL', 'https://ref.supabase.co');
Deno.env.set('FACEBOOK_APP_ID', 'fb-app');
Deno.env.set('GOOGLE_OAUTH_CLIENT_ID', 'google-client');
Deno.env.set('TIKTOK_CLIENT_KEY', 'tt-key');
Deno.env.set('META_GRAPH_VERSION', 'v24.0');

const { getProvider } = await import('./providers/index.ts');
const { buildTitle } = await import('./providers/youtube.ts');
const { planChunks } = await import('./providers/tiktok.ts');
const { pagesMetadata } = await import('./providers/facebook.ts');

const redirectUri = 'https://ref.supabase.co/functions/v1/oauth-callback';

function params(url: string) {
  return new URL(url).searchParams;
}

Deno.test('instagram auth URL uses Facebook Login and page-linked IG scopes', () => {
  Deno.env.delete('INSTAGRAM_LOGIN_CONFIG_ID');
  const url = getProvider('instagram').buildAuthUrl({ state: 's1', redirectUri });
  assert(url.startsWith('https://www.facebook.com/v24.0/dialog/oauth?'));
  const p = params(url);
  assertEquals(p.get('client_id'), 'fb-app');
  assertEquals(p.get('state'), 's1');
  assertEquals(p.get('redirect_uri'), redirectUri);
  assertEquals(p.get('scope'), 'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement');
});

Deno.test('instagram auth URL uses Unified Login config_id when configured', () => {
  Deno.env.set('INSTAGRAM_LOGIN_CONFIG_ID', 'cfg-123');
  try {
    const url = getProvider('instagram').buildAuthUrl({ state: 's1', redirectUri });
    assert(url.startsWith('https://www.facebook.com/v24.0/dialog/oauth?'));
    const p = params(url);
    assertEquals(p.get('client_id'), 'fb-app');
    assertEquals(p.get('config_id'), 'cfg-123');
    assertEquals(p.get('override_default_response_type'), 'true');
    assertEquals(p.get('display'), 'popup');
    assertEquals(p.get('prompt'), 'login');
    assertEquals(p.get('response_type'), 'code');
    assertEquals(p.get('state'), 's1');
    assertEquals(p.get('redirect_uri'), redirectUri);
    assertEquals(p.get('scope'), null);
  } finally {
    Deno.env.delete('INSTAGRAM_LOGIN_CONFIG_ID');
  }
});

Deno.test('facebook auth URL uses versioned dialog and page scopes', () => {
  const url = getProvider('facebook').buildAuthUrl({ state: 's2', redirectUri });
  assert(url.startsWith('https://www.facebook.com/v24.0/dialog/oauth?'));
  assertEquals(params(url).get('scope'), 'pages_show_list,pages_manage_posts,pages_read_engagement');
});

Deno.test('youtube auth URL requests offline access with PKCE', () => {
  const yt = getProvider('youtube');
  assertEquals(yt.usesPkce, true);
  const p = params(yt.buildAuthUrl({ state: 's3', redirectUri, codeChallenge: 'abc' }));
  assertEquals(p.get('access_type'), 'offline');
  assertEquals(p.get('prompt'), 'consent');
  assertEquals(p.get('code_challenge'), 'abc');
  assertEquals(p.get('code_challenge_method'), 'S256');
  assert(p.get('scope')!.includes('youtube.upload'));
});

Deno.test('tiktok auth URL uses client_key and video.publish', () => {
  const p = params(getProvider('tiktok').buildAuthUrl({ state: 's4', redirectUri }));
  assertEquals(p.get('client_key'), 'tt-key');
  assert(p.get('scope')!.split(',').includes('video.publish'));
});

Deno.test('youtube title: first line, max 100 chars, #Shorts for shorts', () => {
  assertEquals(buildTitle('Hello world\nmore text', false), 'Hello world');
  assertEquals(buildTitle('My clip', true), 'My clip #Shorts');
  assertEquals(buildTitle('Already #shorts', true), 'Already #shorts');
  const long = buildTitle('x'.repeat(300), true);
  assert(long.length <= 100);
  assert(long.endsWith('#Shorts'));
  assertEquals(buildTitle('', false), 'New video');
});

Deno.test('tiktok chunk plan', () => {
  const MB = 1024 * 1024;
  const small = planChunks(3 * MB);
  assertEquals(small.total, 1);
  assertEquals(small.ranges, [[0, 3 * MB - 1]]);

  const big = planChunks(105 * MB);
  assertEquals(big.chunkSize, 10 * MB);
  assertEquals(big.total, 10);
  assertEquals(big.ranges.at(-1)![1], 105 * MB - 1); // last chunk absorbs remainder
  // Ranges are contiguous.
  for (let i = 1; i < big.ranges.length; i++) assertEquals(big.ranges[i][0], big.ranges[i - 1][1] + 1);
});

Deno.test('facebook page metadata never leaks page tokens', () => {
  const meta = pagesMetadata([{ id: '1', name: 'Page', pictureUrl: null, accessToken: 'SECRET' }]);
  assertEquals(JSON.stringify(meta).includes('SECRET'), false);
});
