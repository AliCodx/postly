import { HttpError } from './http.ts';

/** Deep-link prefixes the OAuth callback may redirect back to. */
const ALLOWED_REDIRECT_PREFIXES = ['postly://', 'exp://', 'exps://'];

export function validateAppRedirect(value: unknown): string {
  if (typeof value !== 'string' || value.length > 512) {
    throw new HttpError(400, 'Invalid app redirect.');
  }
  if (!ALLOWED_REDIRECT_PREFIXES.some((prefix) => value.startsWith(prefix))) {
    throw new HttpError(400, 'App redirect must use the postly:// scheme.');
  }
  return value;
}

/** Appends query params to a deep link that may already contain some. */
export function withParams(base: string, params: Record<string, string>): string {
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}${new URLSearchParams(params)}`;
}

export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

export function isStateExpired(expiresAt: string, now = Date.now()): boolean {
  return new Date(expiresAt).getTime() < now;
}
