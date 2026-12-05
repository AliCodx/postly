import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import { Platform } from 'react-native';
import env from '@/config/env';
import { invokeFunction } from '@/services/functions';
import { firebaseAuth, isFirebaseConfigured } from '@/utils/firebase';

type NativeGoogleSignInModule = typeof import('react-native-nitro-google-signin');
let isNativeGoogleSignInConfigured = false;

async function signOutOfGoogleProvider() {
  if (Platform.OS === 'web') return;

  const googleSignIn: NativeGoogleSignInModule = await import(
    'react-native-nitro-google-signin'
  );
  await googleSignIn.GoogleOneTapSignIn.signOut();
}

class AuthService {
  async signUp(email: string, password: string, name: string) {
    const { user } = await createUserWithEmailAndPassword(
      this.getAuth(),
      email,
      password,
    );
    await updateProfile(user, { displayName: name });
    try {
      await this.syncBackendSession(user);
    } catch (err) {
      console.warn('auth-sync skipped:', err);
    }
    return user;
  }

  async signIn(email: string, password: string) {
    const { user } = await signInWithEmailAndPassword(
      this.getAuth(),
      email,
      password,
    );
    try {
      await this.syncBackendSession(user);
    } catch (err) {
      console.warn('auth-sync skipped:', err);
    }
    return user;
  }

  async sendPasswordReset(email: string) {
    await sendPasswordResetEmail(this.getAuth(), email);
  }

  async signInWithGoogle() {
    const auth = this.getAuth();

    if (Platform.OS === 'web') {
      try {
        const { signInWithPopup } = await import('firebase/auth');
        const result = await signInWithPopup(auth, new GoogleAuthProvider());
        try {
          await this.syncBackendSession(result.user);
        } catch (err) {
          console.warn('auth-sync skipped:', err);
        }
        return result.user;
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === 'auth/popup-closed-by-user'
        ) {
          return null;
        }
        throw error;
      }
    }

    const googleSignIn: NativeGoogleSignInModule = await import(
      'react-native-nitro-google-signin'
    );
    if (!isNativeGoogleSignInConfigured) {
      googleSignIn.GoogleOneTapSignIn.configure({
        webClientId: env.googleWebClientId || 'autoDetect',
      });
      isNativeGoogleSignInConfigured = true;
    }
    await googleSignIn.GoogleOneTapSignIn.checkPlayServices();

    let response = await googleSignIn.GoogleOneTapSignIn.presentExplicitSignIn();
    if (googleSignIn.isNoSavedCredentialFoundResponse(response)) {
      response = await googleSignIn.GoogleOneTapSignIn.createAccount();
    }
    if (googleSignIn.isCancelledResponse(response)) return null;
    if (!googleSignIn.isSuccessResponse(response)) {
      throw new Error('Google sign-in did not return an account.');
    }

    const { idToken } = response.data;
    if (!idToken) {
      throw new Error(
        'Google did not return an ID token. Check the Firebase and Google OAuth configuration.',
      );
    }

    const credential = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, credential);
    try {
      await this.syncBackendSession(result.user);
    } catch (err) {
      console.warn('auth-sync skipped:', err);
    }
    return result.user;
  }

  async syncBackendSession(user?: User | null): Promise<void> {
    const currentUser =
      user ?? (isFirebaseConfigured ? firebaseAuth?.currentUser : null) ?? null;
    if (!currentUser || !env.supabaseUrl || !env.supabaseKey) return;

    const token = await currentUser.getIdToken();
    const res = await invokeFunction<{ refreshToken?: boolean }>('auth-sync', {}, { token });
    if (res?.refreshToken) {
      await currentUser.getIdToken(true);
    }
  }

  async getCurrentUser() {
    return this.getAuth().currentUser;
  }

  async signOut() {
    const hadGoogleProvider = this
      .getAuth()
      .currentUser?.providerData.some(({ providerId }) => providerId === 'google.com');
    try {
      await signOut(this.getAuth());
    } finally {
      if (hadGoogleProvider) await signOutOfGoogleProvider();
    }
  }

  private getAuth(): Auth {
    if (!isFirebaseConfigured || !firebaseAuth) {
      throw new Error(
        'Firebase is not configured. Add the EXPO_PUBLIC_FIREBASE_* values from your Firebase project.',
      );
    }
    if (Platform.OS === 'web' && !env.firebaseAuthDomain) {
      throw new Error('Set EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN for web sign-in.');
    }
    return firebaseAuth;
  }
}

const authService = new AuthService();
export default authService;

