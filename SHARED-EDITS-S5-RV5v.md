# SHARED-EDITS — S5-RV5v (WLC applied end to end; AMB-4 palette label and readJson codes)

Base: `origin/feat/section-5-reading-ambient-bundle` at `467550b31`.

This file lists the lines that touch shared or generated files, so main can regenerate or re-apply
them without a conflict. Nothing else in the slice edits a registry, a nav list or a route baseline.

## 1. Generated lane registry (regenerate, do not hand-merge)

New lane pair: `packages/core/src/i18n/catalogs/lanes/s5-reading-appearance.ts` (en) and
`s5-reading-appearance.ar.ts` (MSA ar), keys `s5ra.*` for the highlight legend.

The generated registry was produced with the repo's own generator:

```bash
node scripts/gen-lane-catalogs.mjs   # wrote the lane registry (219 lanes)
```

It added exactly these lines (8 insertions, 4 files):

- `packages/core/src/i18n/catalogs/lanes/lane-loaders.ts`
  - `'s5-reading-appearance': () => import('./s5-reading-appearance'),`
- `packages/core/src/i18n/catalogs/lanes/en-lanes.ts`
  - `import { en as en_s5_reading_appearance } from './s5-reading-appearance'`
  - `en_s5_reading_appearance,`
- `packages/core/src/i18n/catalogs/lanes/ar-lanes.ts`
  - `import { ar as ar_s5_reading_appearance } from './s5-reading-appearance.ar'`
  - `ar_s5_reading_appearance,`
- `packages/core/src/i18n/catalogs/lanes/files.ts`
  - `import { en as en_s5_reading_appearance } from './s5-reading-appearance'`
  - `import { ar as ar_s5_reading_appearance } from './s5-reading-appearance.ar'`
  - `'s5-reading-appearance': { en: en_s5_reading_appearance, ar: ar_s5_reading_appearance },`

If another slice regenerates this file, running the generator again after both lane files exist
produces the same result; do not merge the four files by hand.

## 2. Reading surface manifests (surface-local, edited here)

These are the reading surface's own lane manifests, not the shared registry. Both were edited to
name the new lane:

- `apps/web/app/reading/reading-lanes.ts` — `APP_READING_LANES` gains `'s5-reading-appearance'`
  (the call site is `/reading/highlights`, `app/reading/highlights/page.tsx`).
- `apps/web/app/reading/reading-lane-catalogs.ts` — the eager import and the `registerLaneCatalogs`
  entry for the same lane.

`apps/web/src/components/reading/reading-lanes.ts` and `reading-lane-catalogs.ts` are **unchanged**:
no file under `src/components/reading` calls a `s5ra.*` key.

## 3. Nav, routes, baseline

None. No route was added (`/reading/highlights`, `/reading`, `/reading/welcome`, `/reading/book/:id`
all existed), so the undeclared-routes baseline and the nav registry are untouched.

## 4. Other shared-looking edits, for the record

- `packages/core/src/platform-server/http.ts`: three new exported constants
  (`INVALID_JSON_CODE`, `INVALID_BODY_CODE`, `INVALID_QUERY_CODE`) next to the three messages that
  were already there. Additive; nothing else in the file changes.
- `packages/core/src/firstread/a11y.ts`: `previewStyle` takes an optional second argument
  (`theme`, default `'light'`), so the existing call sites keep their behaviour. The two call sites
  in `ReadingWelcome.tsx` pass the applied theme.
- `apps/web/app/globals.css`: two additive blocks next to the L3 appearance rules
  (`.lh-reading-text`, `html[data-lh-reading-motion='reduce'] [data-reader-surface] …`).
