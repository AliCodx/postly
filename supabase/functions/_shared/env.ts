import { HttpError } from './http.ts';

export function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    throw new HttpError(500, `Missing required secret: ${name}. Set it with "npm run sb:secrets".`);
  }
  return value;
}

export function optionalEnv(name: string, fallback: string): string {
  return Deno.env.get(name) || fallback;
}

/** Public URL of the shared OAuth callback function. */
export function oauthCallbackUrl(): string {
  return `${requireEnv('SUPABASE_URL')}/functions/v1/oauth-callback`;
}

export function metaGraphVersion(): string {
  return optionalEnv('META_GRAPH_VERSION', 'v24.0');
}
