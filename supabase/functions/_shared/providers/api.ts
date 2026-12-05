import { ProviderError } from './types.ts';

/** Extracts a human-readable message from the various platform error shapes. */
export function extractApiError(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, any>;
  const tikTokCode =
    typeof b.error?.code === 'string' && b.error.code !== 'ok' ? b.error.code : null;
  return (
    (tikTokCode ? `${tikTokCode}${b.error?.message ? `: ${b.error.message}` : ''}` : null) ?? // TikTok v2
    b.error?.message ?? // Meta Graph + Google
    b.error_message ?? // Instagram token endpoint
    b.error_description ?? // OAuth standard
    (typeof b.error === 'string' ? b.error : null) ??
    b.message ??
    null
  );
}

/** fetch() + JSON parse + uniform error handling for platform APIs. */
export async function apiFetch<T = any>(
  platformName: string,
  url: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ProviderError(`Could not reach ${platformName}. Please try again.`, true);
  }

  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  const tikTokError =
    body && typeof body === 'object' && (body as any).error?.code && (body as any).error.code !== 'ok';

  if (!res.ok || tikTokError) {
    const message = extractApiError(body) ?? `HTTP ${res.status}`;
    const authExpired =
      res.status === 401 ||
      (body as any)?.error?.code === 190 || // Meta: invalid/expired token
      (body as any)?.error?.code === 'access_token_invalid';
    throw new ProviderError(
      `${platformName}: ${message}`,
      res.status >= 500 || res.status === 429,
      authExpired,
    );
  }
  return body as T;
}

export function form(data: Record<string, string>): URLSearchParams {
  return new URLSearchParams(data);
}

export function expiresIn(seconds: number | undefined | null): Date | null {
  return typeof seconds === 'number' && seconds > 0 ? new Date(Date.now() + seconds * 1000) : null;
}
