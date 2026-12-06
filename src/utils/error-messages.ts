const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential':
    "That email and password don't match. Check them and try again, or reset your password.",
  'auth/invalid-login-credentials':
    "That email and password don't match. Check them and try again, or reset your password.",
  'auth/wrong-password':
    "That email and password don't match. Check them and try again, or reset your password.",
  'auth/user-not-found':
    "That email and password don't match. Check them and try again, or reset your password.",
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/email-already-in-use':
    'An account already uses this email. Sign in instead, or reset your password.',
  'auth/weak-password':
    'Choose a stronger password with at least 6 characters.',
  'auth/too-many-requests':
    'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed':
    'No internet connection. Check your connection and try again.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/popup-blocked':
    'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  'auth/account-exists-with-different-credential':
    'This email uses a different sign-in method. Try email and password or Google.',
};

const NETWORK_ERROR_MESSAGE =
  'No internet connection. Check your connection and try again.';

const NETWORK_PATTERN = /network request failed|failed to fetch|network error/i;
const RAW_TECHNICAL_PATTERN =
  /^Firebase:|JWT|row-level security|violates|PGRST|duplicate key|does not exist|Edge Function|non-2xx|status code/i;

function extractAuthCode(error: unknown, message: string): string | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    error.code.startsWith('auth/')
  ) {
    return error.code;
  }

  const match = message.match(/\((auth\/[a-z-]+)\)/);
  return match ? match[1] : null;
}

export function getFriendlyErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const message = rawMessage.trim();

  const authCode = extractAuthCode(error, message);
  if (authCode) {
    return AUTH_ERROR_MESSAGES[authCode] ?? fallback;
  }

  if (!message) {
    return fallback;
  }

  if (NETWORK_PATTERN.test(message)) {
    return NETWORK_ERROR_MESSAGE;
  }

  if (RAW_TECHNICAL_PATTERN.test(message)) {
    return fallback;
  }

  return message;
}
