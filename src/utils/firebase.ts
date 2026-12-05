import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {
  getAuth,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import { Platform } from 'react-native';
import env from '@/config/env';

type FirebaseAuthDependencies = NonNullable<
  Parameters<typeof initializeAuth>[1]
>;

// Firebase 13 exposes this helper in its React Native runtime entry, but omits
// it from the shared public TypeScript declarations.
const getReactNativePersistence = (
  FirebaseAuth as typeof FirebaseAuth & {
    getReactNativePersistence: (
      storage: typeof AsyncStorage,
    ) => FirebaseAuthDependencies['persistence'];
  }
).getReactNativePersistence;

const firebaseConfig = {
  apiKey: env.firebaseApiKey,
  authDomain: env.firebaseAuthDomain,
  projectId: env.firebaseProjectId,
  storageBucket: env.firebaseStorageBucket,
  messagingSenderId: env.firebaseMessagingSenderId,
  appId: env.firebaseAppId,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

let firebaseAuth: Auth | null = null;

if (isFirebaseConfigured) {
  const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

  firebaseAuth =
    Platform.OS === 'web'
      ? getAuth(firebaseApp)
      : initializeAuth(firebaseApp, {
          persistence: getReactNativePersistence(AsyncStorage),
        });
}

export { firebaseAuth };
