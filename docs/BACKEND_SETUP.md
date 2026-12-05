# Postly Backend Setup Guide

This guide walks through setting up the Supabase backend, Firebase token claim sync, and the developer apps for **Instagram**, **Facebook**, **YouTube**, and **TikTok**.

All four social platforms share **one OAuth callback URL**:

```text
https://gpfxotujzuhkicqdbeaz.supabase.co/functions/v1/oauth-callback
```

Replace `<your-supabase-project-ref>` with your Supabase project's reference ID (found in *Project Settings → General*).

---

## 1. Supabase Project & Database Setup

1. Log in and link your local project to Supabase:
   ```bash
   npx supabase login
   npx supabase link --project-ref gpfxotujzuhkicqdbeaz
   ```
2. In the **Supabase Dashboard**, enable the **`pg_cron`** and **`pg_net`** extensions (*Database → Extensions*).
3. Create the two Vault secrets required by the `publish-worker` cron job (run in the *SQL Editor*):
   ```sql
   select vault.create_secret(
     'https://gpfxotujzuhkicqdbeaz.supabase.co/functions/v1/publish-worker',
     'publish_worker_url'
   );
   select vault.create_secret(
     '<replace-with-a-long-random-WORKER_SECRET>',
     'publish_worker_secret'
   );
   ```
   Save that exact `WORKER_SECRET` value—you will add it to `supabase/.env` in Step 6.
4. Push the database migrations to your **linked remote** Supabase project (`sb:migrate` runs `supabase db push --remote`, because Supabase CLI v3 defaults to the local Docker stack without `--remote`):
   ```bash
   npm run sb:migrate
   ```
   (If you haven't linked yet, run `npx supabase login` and `npx supabase link --project-ref gpfxotujzuhkicqdbeaz` first; `supabase/.temp/project-ref` must exist.)
5. Enable **Firebase** as a Third-Party Auth provider in Supabase:
   - Open *Authentication → Sign In / Providers → Third-Party Auth* (or *Auth → Configuration → Third-Party*).
   - Add **Firebase** and enter your Firebase Project ID (`FIREBASE_PROJECT_ID`).

> **Important RLS Note:** Firebase user IDs are alphanumeric strings, not UUIDs. All user-owned tables store `user_id` as `text` and enforce ownership via `auth.jwt() ->> 'sub'` (wrapped in `public.requesting_user_id()`), **not** `auth.uid()`.

---

## 2. Firebase Service Account (`auth-sync`)

Supabase only assigns the `authenticated` Postgres role if the Firebase ID token includes the custom claim `role: "authenticated"`. Instead of requiring a Firebase Blaze plan for Cloud Functions, Postly's `auth-sync` Edge Function sets this claim via the Identity Toolkit REST API.

1. Open the [Google Cloud Console](https://console.cloud.google.com/) for your Firebase project (or *Firebase Console → Project Settings → Service Accounts*).
2. Open *IAM & Admin → Service Accounts* and create (or reuse) a service account with the **Firebase Authentication Admin** role (`roles/firebaseauth.admin`).
3. Create a JSON key for that service account and download it.
4. Minify the JSON onto a single line for `FIREBASE_SERVICE_ACCOUNT_JSON` in `supabase/.env` (never commit this file or put it in the root `.env`).

---

## 3. Meta Developer App (Facebook + Instagram via Facebook Login)

You use a single **Business** app on [Meta for Developers](https://developers.facebook.com/) for both Facebook Pages and Instagram (via **API setup with Facebook login**), sharing one App ID and App Secret.

### A. App Credentials & Testers
1. Open your app on [Meta for Developers](https://developers.facebook.com/).
2. Under *App settings → Basic*, copy **App ID** and **App secret** into `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` in `supabase/.env`.
3. Under *App roles → Roles*, add any **Tester** accounts you plan to connect while the app is unpublished.

### B. Instagram API with Facebook Login
1. In the left sidebar, open *Use cases* → *Manage messaging & content on Instagram* → *Customize* (or *Instagram API* → *Permissions and features*).
2. Add the permissions: `instagram_basic` and `instagram_content_publish`.
3. Under *Instagram API → API setup with Facebook login*, verify your Instagram Business/Creator test account is linked to a Facebook Page you manage.
4. **Account requirement:** Your Instagram account must be a **Business** or **Creator** account linked to a **Facebook Page**.

### C. Facebook Login for Business
1. In the left sidebar, open *Use cases* → *Manage everything on your Page* → *Customize* and add: `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`.
2. In the left sidebar, open *Facebook Login for Business → Settings*.
3. Under **Valid OAuth Redirect URIs**, add:
   `https://gpfxotujzuhkicqdbeaz.supabase.co/functions/v1/oauth-callback`
   and click **Save changes**.
4. **Account requirement:** Facebook only allows API publishing to **Facebook Pages** that the user manages (never personal timelines).

### D. Going Public (Meta App Review)
Before non-tester users can connect in production, submit for **Meta App Review** for `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_manage_posts`, and `pages_read_engagement`, then switch the app to **Live / Published** mode.

---

## 4. Google Cloud (YouTube Data API v3)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create your project.
2. Enable **YouTube Data API v3** (*APIs & Services → Library*).
3. Configure the **OAuth Consent Screen** (*Google Auth platform → Branding / Audience*):
   - User type: **External**.
   - Add scopes: `https://www.googleapis.com/auth/youtube.upload` and `https://www.googleapis.com/auth/youtube.readonly`.
   - Under *Audience → Test users*, add the Google emails you'll use to test.
4. Create OAuth Credentials (*Clients → Create Client*):
   - Application type: **Web application** (required because `oauth-callback` exchanges the code server-side over HTTPS).
   - Authorized redirect URI: `https://<your-supabase-project-ref>.supabase.co/functions/v1/oauth-callback`
5. Copy Client ID and Client Secret into `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`.

> **Note:** Until Google verifies your OAuth app, YouTube locks all API-uploaded videos to **private**.

---

## 5. TikTok Developer Portal

1. Go to [TikTok for Developers](https://developers.tiktok.com/) and create an app.
2. Add the **Login Kit** and **Content Posting API** products.
   - Enable **Direct Post** under Content Posting API.
3. Under **Login Kit** Redirect URI, add:
   `https://gpfxotujzuhkicqdbeaz.supabase.co/functions/v1/oauth-callback`
4. Request/enable scopes: `user.info.basic`, `user.info.profile`, `video.publish`.
5. Create a **Sandbox** target user list (or add your test TikTok accounts) while testing.
6. Copy **Client Key** and **Client Secret** into `TIKTOK_CLIENT_KEY` and `TIKTOK_CLIENT_SECRET`.

> **Note:** Until TikTok audits and approves your app, all Direct Post uploads are restricted to **`SELF_ONLY` (private)**.

---

## 6. Configure Secrets & Deploy Edge Functions

1. Copy `supabase/.env.example` to `supabase/.env` and fill in every variable:
   ```bash
   cp supabase/.env.example supabase/.env
   ```
   Generate a 32-byte base64 `TOKEN_ENCRYPTION_KEY`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
2. Ensure `supabase/.env` has the same `WORKER_SECRET` you placed in Vault in Step 1.
3. Push secrets and deploy all Edge Functions:
   ```bash
   npm run sb:secrets
   npm run sb:deploy
   ```

---

## 7. App Environment & Development Build

1. Make sure root `.env` contains `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`, and your `EXPO_PUBLIC_FIREBASE_*` keys.
2. Build and run a development build (native Google sign-in and custom URL schemes require a dev build):
   ```bash
   npx expo run:android
   ```
   