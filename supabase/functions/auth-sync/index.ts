// Called by the app after sign-in: ensures a profile row exists and that the
// Firebase token carries the `role: authenticated` claim Supabase requires.
import { adminClient } from '../_shared/admin.ts';
import { setAuthenticatedRoleClaim } from '../_shared/firebase-admin.ts';
import { requireUser } from '../_shared/firebase-auth.ts';
import { handler, HttpError, json } from '../_shared/http.ts';

Deno.serve(
  handler(async (req) => {
    if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    const user = await requireUser(req);

    const { error } = await adminClient()
      .from('profiles')
      .upsert({ id: user.uid, email: user.email, display_name: user.name }, { onConflict: 'id' });
    if (error) throw error;

    if (user.hasAuthenticatedRole) return json({ refreshToken: false });

    await setAuthenticatedRoleClaim(user.uid);
    // The app must force-refresh its ID token to pick up the new claim.
    return json({ refreshToken: true });
  }),
);
