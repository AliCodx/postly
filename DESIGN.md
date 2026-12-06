# Postly Design System — Swiss Editorial

Postly uses a minimal, human-friendly **Swiss editorial** design system across all screens in `src/`. All design tokens live in `src/theme/tokens.ts` and are re-exported by `src/constants/theme.ts`.

## 1. Color Palette (60–30–10 Rule)

| Role | Token | Hex / Value | Usage |
|---|---|---|---|
| Primary background | `colors.bgPrimary` | `#F6F3EC` | Warm Alabaster screen canvas & flat sheets |
| Recessed surface | `colors.bgRecessed` | `#ECE8DF` | Pressed states on subtle controls |
| Subtle surface / input | `colors.bgSubtle` | `#EFECE4` | Input fill, preview blocks, date section headers |
| Primary ink | `colors.inkPrimary` | `#171614` | Headlines, body copy, strong dividers, active outlines, dark badges |
| Muted ink | `colors.inkMuted` | `#5C5852` | Subtitles, secondary labels (WCAG AA >= 4.5:1 on `#F6F3EC`) |
| Faint ink | `colors.inkFaint` | `#6A655E` | Placeholders, timestamps, faint metadata (WCAG AA >= 4.5:1 on all surfaces) |
| Hairline border | `colors.borderHairline` | `rgba(23, 22, 20, 0.15)` | 1px horizontal row dividers & input default borders |
| Strong border | `colors.borderStrong` | `#171614` | 1px major section rules, segmented bar frames, outline buttons |
| Single accent | `colors.accent` | `#B84014` | Primary CTAs, active bottom tab top indicator, links, inline errors |
| Accent pressed | `colors.accentPressed` | `#9A330E` | Pressed state for Burnt Orange primary CTAs |
| On accent | `colors.onAccent` | `#F6F3EC` | Text and icons on `#B84014` buttons |

## 2. Shape, Depth & Layout

- **Zero elevation / shadows**: No drop shadows anywhere (`elevation: 0`). Hierarchy comes from typography scale, whitespace, and 1px dividers.
- **Sharp corners**: Strictly `0px` (`radius.none`) for full-width sheets/bars and `2px` (`radius.sharp`) for buttons, inputs, thumbnails, and square badges.
- **Touch targets**: Minimum `48px` (`layout.touchMin`) height for every interactive control, tab, icon button, and list row.
- **Screen padding**: `20px` (`spacing.screen`) horizontal padding; `52px` top bars (`layout.topBarHeight`); `60px` bottom navigation (`layout.bottomBarHeight`) + safe area inset.
- **No nested cards or static pills**: Separate list rows with full-width 1px `HairlineDivider` rules and join inline metadata with middle dots (`·`). Only use `HairlineSegmentedBar` for clickable filter/format controls.

## 3. Typography

Loaded globally in `src/app/_layout.tsx` via `@expo-google-fonts/*` (`expo-font`):

- **Headings & Titles (`Archivo`)**: `Archivo_600SemiBold`, `Archivo_700Bold` with tight negative tracking (`-0.2` to `-0.6`).
- **Body & Buttons (`DM Sans`)**: `DMSans_400Regular`, `DMSans_500Medium`, `DMSans_700Bold` (`14px`–`16px`).
- **Numbers, Dates, Counts & Timestamps (`IBM Plex Mono`)**: `IBMPlexMono_400Regular`, `IBMPlexMono_500Medium` with `fontVariant: ['tabular-nums']`.

Never combine `fontWeight` with custom `fontFamily` in React Native styles; select the exact static weight family from `fonts` or use `EditorialText` variants.

## 4. Shared UI Primitives (`src/components/ui/`)

- `EditorialText` — Typed text primitive mapped to `typography` variants.
- `HairlineDivider` — 1px horizontal divider (`hairline` or `strong`).
- `EditorialPrimaryButton` — Burnt Orange `#B84014` CTA (`>= 48px` touch target).
- `EditorialOutlineButton` — 1px `#171614` or `#B84014` outline button.
- `EditorialInput` — Flat `#EFECE4` input with inline `#B84014` errors, optional right label link, and optional 48px action button.
- `HairlineSegmentedBar` — Sharp 1px `#171614` segmented tab/filter control.
- `EditorialTopBar` — Fixed 52px header bar with balanced 84px side slots when centered.
- `EditorialBottomBar` — Fixed 60px bottom navigation with 2px `#B84014` top indicator bar.
- `EditorialNotice` — Inline flat banner (`#F6F3EC` with 1px `#B84014` border for errors; `#EFECE4` with 1px `#171614` border for info/success), leading icon, and 48px dismiss target.
- `PlatformIcon` — Sharp 2px dark-ink `#171614` square badge with `#F6F3EC` brand glyph.
- `EmptyState` — Monochrome square-framed empty state with optional CTA.

