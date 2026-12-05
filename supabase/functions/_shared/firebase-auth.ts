import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'npm:jose@5.9.6';
import { HttpError } from './http.ts';
import { requireEnv } from './env.ts';

const FIREBASE_JWKS_URL = new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
);

let remoteJwks: JWTVerifyGetKey | null = null;

export interface FirebaseUser {
  uid: string;
  email: string | null;
  name: string | null;
  hasAuthenticatedRole: boolean;
}

/** Verifies a Firebase ID token. `getKey` is injectable for tests. */
export async function verifyFirebaseToken(
  token: string,
  projectId: string,
  getKey?: JWTVerifyGetKey,
): Promise<FirebaseUser> {
  const keys = getKey ?? (remoteJwks ??= createRemoteJWKSet(FIREBASE_JWKS_URL));
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ['RS256'],
    });
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new Error('Token has no subject.');
    }
    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      name: typeof payload.name === 'string' ? payload.name : null,
      hasAuthenticatedRole: payload.role === 'authenticated',
    };
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }
}

/** Reads and verifies the Firebase ID token from the Authorization header. */
export async function requireUser(req: Request): Promise<FirebaseUser> {
  const header = req.headers.get('Authorization') ?? '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new HttpError(401, 'You must be signed in.');
  return verifyFirebaseToken(match[1], requireEnv('FIREBASE_PROJECT_ID'));
}
