import { firebaseAuth } from '@/utils/firebase';
import { supabase } from '@/utils/supabase';

/**
 * Invoke a Supabase Edge Function with the signed-in Firebase user's ID token
 * and extract a readable error message on failure.
 */
export async function invokeFunction<TResponse = unknown>(
  functionName: string,
  body: Record<string, unknown> = {},
  options?: { token?: string },
): Promise<TResponse> {
  const token = options?.token ?? (await firebaseAuth?.currentUser?.getIdToken());
  const { data, error } = await supabase.functions.invoke<TResponse>(functionName, {
    body,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (error) {
    let message = error.message || `Request to ${functionName} failed.`;
    try {
      const context = (error as { context?: Response }).context;
      if (context && typeof context.json === 'function') {
        const payload = (await context.json()) as { error?: string };
        if (payload?.error) message = payload.error;
      }
    } catch {
      // Keep fallback message
    }
    throw new Error(message);
  }

  return data as TResponse;
}
