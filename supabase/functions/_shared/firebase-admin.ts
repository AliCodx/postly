// Sets the `role: "authenticated"` custom claim on a Firebase user via the
// Identity Toolkit REST API, using a service account (no Blaze plan needed).
import { importPKCS8, SignJWT } from 'npm:jose@5.9.6';
import { requireEnv } from './env.ts';
import { HttpError } from './http.ts';

interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id?: string;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

function parseServiceAccount(raw: string): ServiceAccount {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(500, 'FIREBASE_SERVICE_ACCOUNT_JSON is not valid service-account JSON.');
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    typeof (parsed as ServiceAccount).client_email !== 'string' ||
    !(parsed as ServiceAccount).client_email ||
    typeof (parsed as ServiceAccount).private_key !== 'string' ||
    !(parsed as ServiceAccount).private_key
  ) {
    throw new HttpError(500, 'FIREBASE_SERVICE_ACCOUNT_JSON is not valid service-account JSON.');
  }
  return parsed as ServiceAccount;
}

async function googleAccessToken(sa: ServiceAccount): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;

  const pem = sa.private_key.replace(/\\n/g, '\n');
  const key = await importPKCS8(pem, 'RS256');
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/identitytoolkit' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(key);

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail =
      typeof data?.error_description === 'string'
        ? data.error_description
        : typeof data?.error === 'string'
          ? data.error
          : `HTTP ${res.status}`;
    throw new HttpError(500, `Service account token error: ${detail}`);
  }
  cachedToken = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

export async function setAuthenticatedRoleClaim(uid: string): Promise<void> {
  const sa = parseServiceAccount(requireEnv('FIREBASE_SERVICE_ACCOUNT_JSON'));
  const projectId = requireEnv('FIREBASE_PROJECT_ID');
  const token = await googleAccessToken(sa);

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:update`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: uid, customAttributes: JSON.stringify({ role: 'authenticated' }) }),
  });
  if (!res.ok) {
    const bodyText = await res.text();
    let errorMessage = `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(bodyText) as { error?: { message?: unknown } };
      if (typeof parsed?.error?.message === 'string' && parsed.error.message) {
        errorMessage = parsed.error.message;
      }
    } catch {
      if (bodyText) errorMessage = bodyText.slice(0, 200);
    }
    throw new HttpError(500, `Failed to set Firebase custom claim (HTTP ${res.status}): ${errorMessage}`);
  }
}
