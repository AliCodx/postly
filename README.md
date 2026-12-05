# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Firebase authentication and Supabase data

Postly uses Firebase Authentication for Google and email/password sign-in. Supabase receives the signed-in Firebase user's ID token on database requests, so Supabase Row Level Security can scope Postly data to that user.

### App configuration

1. Create a Firebase project, enable Google and email/password sign-in, and register Android and iOS apps. Set `POSTLY_ANDROID_PACKAGE` and `POSTLY_IOS_BUNDLE_IDENTIFIER` in `.env` to the exact app IDs registered in Firebase.
2. Add the Firebase web app values to the `EXPO_PUBLIC_FIREBASE_*` variables in `.env`. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the Web OAuth client ID from the Firebase/Google project. These are client configuration values; never put a Firebase Admin SDK service account key in the app.
3. Download `google-services.json` and `GoogleService-Info.plist` into the project root. They are ignored by Git. Set `GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICE_INFO_PLIST` in `.env` to their paths. `app.config.ts` enables the native Google sign-in config plugin when both files and both app IDs are configured.
4. Run `npx expo prebuild` and rebuild the native app after configuring the plugin. This Google sign-in package uses native code and does not work in Expo Go. Use a development build, for example `npx expo run:android` or `npx expo run:ios`.

### Supabase authorization

In Supabase, add the Firebase project under Authentication's third-party auth integrations. Firebase ID tokens must contain the `role: "authenticated"` custom claim for Supabase to use the authenticated database role. Postly's `auth-sync` Edge Function sets that claim automatically via the Firebase Identity Toolkit API using a service account stored in Supabase secrets (no Firebase Blaze plan needed).

> **Important:** Firebase UIDs are alphanumeric strings, not UUIDs, so **do not** use `auth.uid()` in RLS policies. All Postly tables store `user_id` as `text` and enforce ownership with `(auth.jwt() ->> 'sub')` (via `public.requesting_user_id()`).

For full instructions on setting up Supabase migrations, Vault cron secrets, OAuth credentials for Meta (Instagram + Facebook), YouTube, and TikTok, and deploying Edge Functions, see [docs/BACKEND_SETUP.md](./docs/BACKEND_SETUP.md).
