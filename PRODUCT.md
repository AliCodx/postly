# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

- **Primary users**: Solo creators and small business owners who capture and publish photos, short vertical videos (Reels/Shorts/TikTok), and long-form videos directly from their phone across multiple social platforms.
- **Situation & job**: Often operating one-handed between shoots or while running a business, they want to compose a post once, pick their target channels, publish immediately (or save a draft to finish later), and confirm every channel succeeded without juggling four separate social apps.

## Product Purpose

Postly enables fast, zero-bloat mobile cross-posting from a single composer to Instagram, Facebook Pages, YouTube, and TikTok. Success means a creator can attach media, write one caption within channel limits, publish reliably across connected accounts, see clear per-channel delivery status, and recover quickly from failed uploads or expired connections.

## Positioning

Unlike heavyweight team schedulers (such as Buffer or Hootsuite) built around content calendars, approval chains, and enterprise pricing, Postly is a focused, single-screen mobile publishing companion built for immediate cross-posting and simple editable drafts with transparent per-channel status and one-tap retries.

## Operating Context

- **Mobile-first cross-platform environment**: Ships to both iOS and Android via Expo/React Native (requires a native development build for Google Sign-In; not Expo Go).
- **Authentication & data**: Firebase Authentication (Google sign-in and email/password with password reset) synced to Supabase via the `auth-sync` Edge Function, with per-user Row Level Security.
- **Core workflows**:
  1. **Connections**: OAuth linking for Instagram, Facebook Pages (with multi-page switching), YouTube, and TikTok, plus reconnecting expired tokens.
  2. **Compose**: Choose format (`Image`, `Short`, `Video`), write caption against active channel character limits, attach media, choose connected channels, and either publish immediately or save as a draft.
  3. **History**: Chronological date-grouped feed of drafts and published posts with real-time/polled per-channel status (`pending`, `processing`, `published`, `failed`), links to live posts, one-tap retry on failed targets, and record deletion.
  4. **Profile**: At-a-glance counts (total posts, connected channels, saved drafts, failed targets) and account management.

## Capabilities and Constraints

- **Fixed 4-channel scope**:
  - **Instagram**: Business or Creator accounts; supports `Image`, `Short`, `Video` (2,200-character caption limit).
  - **Facebook**: Pages managed by the user with multi-page switching; supports `Image`, `Short`, `Video` (63,206-character caption limit).
  - **YouTube**: Supports `Short` and `Video` only (5,000-character caption limit); uploads privately until platform API review.
  - **TikTok**: Supports `Short` and `Video` only (2,200-character caption limit); uploads privately until platform API review.
- **Publishing scope**: Immediate publishing and editable/resumable drafts. Calendar scheduling and automated queues are explicitly out of current scope.
- **Media constraints**: 50 MB upload cap (Supabase Storage `post-media` bucket); JPG, PNG, MP4, and MOV supported.
- **Open / undecided product facts**:
  - Pricing, monetization, and tier structure are undecided.
  - Adding channels beyond Instagram, Facebook, YouTube, and TikTok is undecided.
  - Future calendar scheduling is undecided and must not be assumed or implied in current UI.

## Brand Commitments

- **Name**: Postly.
- **Voice**: Calm, direct, plain-language creator tool. Avoid marketing hype, exclamation-heavy cheerleading, and raw technical/Firebase/Supabase error jargon.
- **Existing visual system**: Maintained separately in `DESIGN.md` (do not override or duplicate visual specs here).

## Evidence on Hand

- **Working app & backend**: Screens and feature modules in `src/app/`, `src/features/`, `src/components/ui/`, and backend migrations/Edge Functions in `supabase/`.
- **App assets**: Icons and splash assets in `assets/images/`.
- **Setup documentation**: `docs/BACKEND_SETUP.md` and `README.md`.
- **Absences (do not fabricate)**: No customer testimonials, user metrics, app store ratings, press quotes, case studies, or pricing benchmarks exist on hand.

## Product Principles

1. **Compose once, respect every channel's rules**: Proactively enforce per-platform format support and caption limits so creators never submit broken payloads or lose work when switching formats.
2. **Speed over scheduler bloat**: Keep flows lean for one-handed phone use; only include controls that earn their place for four channels and immediate/draft publishing.
3. **Honest status and effortless recovery**: Multi-platform publishing is asynchronous and can partially fail; surface per-channel status clearly in plain language with one-tap retry or reconnect paths.
4. **Drafts are active work, never dead ends**: Saving a draft or getting interrupted mid-flow should preserve user work and let them resume, edit, and publish seamlessly.

## Accessibility & Inclusion

- Meet **WCAG AA** contrast requirements (at least 4.5:1 for text) across all screens and form controls.
- Maintain **48px minimum touch targets** for every interactive control, tab, icon button, and list row.
- Support screen readers and mobile keyboards cleanly (semantic heading roles, live announcements for validation/async errors, modal focus containment, and Next/Done field chaining).
