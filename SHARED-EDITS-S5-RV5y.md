# Shared edits for S5-RV5y (reading surfaces in Arabic)

This slice owns one new lane pair and four reading manifests. Everything below is what another
branch has to apply on top of this patch, because it lives in a file this slice is not allowed to
touch (the generated lane registry).

## 1. The generated lane registry — `packages/core/src/i18n/catalogs/lanes/`

The slice adds `s5-rv5y-reading.ts` (en) and `s5-rv5y-reading.ar.ts` (ar). Until the registry knows
the lane, `t('s5rv5y.*')` resolves as the key in both languages: the Arabic catalog is built from
`LANE_AR_MAPS`, so an unregistered lane is missing from `ar` as well as from `en`.

The registry files are generated. Run this and commit the four files it rewrites:

```bash
node scripts/gen-lane-catalogs.mjs
```

That is exactly the diff below, reproduced here so the lines can be applied by hand if the generator
is unavailable. Line numbers are from `origin/feat/section-5-reading-ambient-bundle` at `467550b31`.

```diff
--- a/packages/core/src/i18n/catalogs/lanes/ar-lanes.ts
+++ b/packages/core/src/i18n/catalogs/lanes/ar-lanes.ts
@@ -213,6 +213,7 @@ import { ar as ar_rfg_retrieval_page } from './rfg-retrieval-page.ar'
 import { ar as ar_s5_reading_callers } from './s5-reading-callers.ar'
 import { ar as ar_s5_reading_pen } from './s5-reading-pen.ar'
 import { ar as ar_s5_reading_welcome } from './s5-reading-welcome.ar'
+import { ar as ar_s5_rv5y_reading } from './s5-rv5y-reading.ar'
 import { ar as ar_s5ink_layers } from './s5ink-layers.ar'
 import { ar as ar_t1_study_sync } from './t1-study-sync.ar'
 import { ar as ar_t4_reachability } from './t4-reachability.ar'
@@ -433,6 +434,7 @@ export const LANE_AR_MAPS: readonly Record<string, string>[] = [
   ar_s5_reading_callers,
   ar_s5_reading_pen,
   ar_s5_reading_welcome,
+  ar_s5_rv5y_reading,
   ar_s5ink_layers,
   ar_t1_study_sync,
   ar_t4_reachability,

--- a/packages/core/src/i18n/catalogs/lanes/en-lanes.ts
+++ b/packages/core/src/i18n/catalogs/lanes/en-lanes.ts
@@ -214,6 +214,7 @@ import { en as en_rfg_retrieval_page } from './rfg-retrieval-page'
 import { en as en_s5_reading_callers } from './s5-reading-callers'
 import { en as en_s5_reading_pen } from './s5-reading-pen'
 import { en as en_s5_reading_welcome } from './s5-reading-welcome'
+import { en as en_s5_rv5y_reading } from './s5-rv5y-reading'
 import { en as en_s5ink_layers } from './s5ink-layers'
 import { en as en_t1_study_sync } from './t1-study-sync'
 import { en as en_t4_reachability } from './t4-reachability'
@@ -434,6 +435,7 @@ export const LANE_EN_MAPS: readonly Record<string, string>[] = [
   en_s5_reading_callers,
   en_s5_reading_pen,
   en_s5_reading_welcome,
+  en_s5_rv5y_reading,
   en_s5ink_layers,
   en_t1_study_sync,
   en_t4_reachability,

--- a/packages/core/src/i18n/catalogs/lanes/files.ts
+++ b/packages/core/src/i18n/catalogs/lanes/files.ts
@@ -215,6 +215,7 @@ import { en as en_rfg_retrieval_page } from './rfg-retrieval-page'
 import { en as en_s5_reading_callers } from './s5-reading-callers'
 import { en as en_s5_reading_pen } from './s5-reading-pen'
 import { en as en_s5_reading_welcome } from './s5-reading-welcome'
+import { en as en_s5_rv5y_reading } from './s5-rv5y-reading'
 import { en as en_s5ink_layers } from './s5ink-layers'
 import { en as en_t1_study_sync } from './t1-study-sync'
 import { en as en_t4_reachability } from './t4-reachability'
@@ -433,6 +434,7 @@ import { ar as ar_rfg_retrieval_page } from './rfg-retrieval-page.ar'
 import { ar as ar_s5_reading_callers } from './s5-reading-callers.ar'
 import { ar as ar_s5_reading_pen } from './s5-reading-pen.ar'
 import { ar as ar_s5_reading_welcome } from './s5-reading-welcome.ar'
+import { ar as ar_s5_rv5y_reading } from './s5-rv5y-reading.ar'
 import { ar as ar_s5ink_layers } from './s5ink-layers.ar'
 import { ar as ar_t1_study_sync } from './t1-study-sync.ar'
 import { ar as ar_t4_reachability } from './t4-reachability.ar'
@@ -662,6 +664,7 @@ export const LANE_FILES: Record<
   's5-reading-callers': { en: en_s5_reading_callers, ar: ar_s5_reading_callers },
   's5-reading-pen': { en: en_s5_reading_pen, ar: ar_s5_reading_pen },
   's5-reading-welcome': { en: en_s5_reading_welcome, ar: ar_s5_reading_welcome },
+  's5-rv5y-reading': { en: en_s5_rv5y_reading, ar: ar_s5_rv5y_reading },
   's5ink-layers': { en: en_s5ink_layers, ar: ar_s5ink_layers },
   't1-study-sync': { en: en_t1_study_sync, ar: ar_t1_study_sync },
   't4-reachability': { en: en_t4_reachability, ar: ar_t4_reachability },

--- a/packages/core/src/i18n/catalogs/lanes/lane-loaders.ts
+++ b/packages/core/src/i18n/catalogs/lanes/lane-loaders.ts
@@ -217,6 +217,7 @@ export const LANE_LOADERS: Record<string, () => Promise<{ en: Record<string, str
   's5-reading-callers': () => import('./s5-reading-callers'),
   's5-reading-pen': () => import('./s5-reading-pen'),
   's5-reading-welcome': () => import('./s5-reading-welcome'),
+  's5-rv5y-reading': () => import('./s5-rv5y-reading'),
   's5ink-layers': () => import('./s5ink-layers'),
   't1-study-sync': () => import('./t1-study-sync'),
   't4-reachability': () => import('./t4-reachability'),
```

Verified with the lines applied: `npx tsx scripts/check-i18n-parity.mjs` reports 17602 keys in en and
ar, and `npx tsx scripts/check-surface-lanes.mjs` reports 0 problems across 95 manifests. The renders
in `apps/web/render-preview/rv5y` were shot with these lines in place, because without them the new
keys paint as keys.

## 2. What this slice edited itself (no action needed, listed for review)

- `apps/web/app/reading/reading-lanes.ts` and `apps/web/app/reading/reading-lane-catalogs.ts` — added
  `s5-rv5y-reading` to the route manifest and its eager catalog registration.
- `apps/web/src/components/reading/reading-lanes.ts` and
  `apps/web/src/components/reading/reading-lane-catalogs.ts` — the same lane in the components'
  manifest. The reading surface keeps two manifests, one for the route tree (`app/reading`) and one
  for the components (`src/components/reading`), and `scripts/check-surface-lanes.mjs` checks each
  directory against its own list. This slice adds keys in both trees, so the lane is named in both;
  naming it in only one leaves half the new keys painting as keys. The two lists are not each
  other's superset and are not meant to be — that is why the lane had to go in twice.
