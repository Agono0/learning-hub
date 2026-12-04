# Shared edits S5-RV5w (section 5: ink frame budget, OCR text layer)

This slice did not edit the shared files below. Each line is what main has to apply, in order.

## 1. Lane registration (i18n)

`packages/core/src/i18n/catalogs/lanes/files.ts`, `lanes/index.ts` and `lanes/ar.ts` are generated.
This slice added the lane pair `packages/core/src/i18n/catalogs/lanes/l18-ocr-text-layer.ts` and
`.ar.ts` (8 keys, en + MSA ar) but did not run the generator, so the lane is on disk and passes
`check:i18n-parity` while no route can load it yet.

- Run `node scripts/gen-lane-catalogs.mjs` and commit the three regenerated files. It adds
  `import { en as en_l18_ocr_text_layer } from './l18-ocr-text-layer'`, the matching `ar` import,
  and the `'l18-ocr-text-layer': { en, ar }` entry to `LANE_FILES`.
- The lane holds `read.ocr.kind.*`, `read.ocr.confidence.*`, `read.ocr.note.recognized`,
  `read.ocr.export.text` and `read.ocr.export.image`. They are returned as keys by
  `packages/core/src/ocr/quality.ts`, `layer.ts` and `export-note.ts`; no surface calls `t()` with
  them yet, so `check:i18n-keys-used` counts none of them as used.

## 2. Module caller baseline

`scripts/module-callers-baseline.json` lists the modules with no production reader. Eight modules
are new and have tests but no caller yet, because the pad and the reader do not call them:

```
packages/core/src/ink/frame-budget.ts
packages/core/src/ocr/consent.ts
packages/core/src/ocr/export-note.ts
packages/core/src/ocr/index.ts
packages/core/src/ocr/layer.ts
packages/core/src/ocr/quality.ts
packages/core/src/ocr/run.ts
packages/core/src/ocr/search.ts
packages/core/src/ocr/staleness.ts
```

- Run `node scripts/module-callers.mjs --ratchet` after the merge and commit the baseline it
  writes: `unreachable` 418 to 427, nine new paths, and the regenerated `generatedAt`.
- The wiring itself is the next slice's: `apps/web/src/ui/VectorInkPad.tsx` for `frame-budget.ts`,
  and the reader for the `ocr/` rules once a run exists.

## 3. Not touched

- `apps/web/src/components/nav.ts`: no page was added, so no nav entry.
- `apps/web/src/hub/handlers-registry.ts`: no route was added, so no registry entry. TLR-002's
  `POST /api/reading/docs/:id/ocr` needs a handler, a route shim and a registry line when a
  recognizer exists.
- `packages/db/src/schema.ts` and `packages/db/src/migrations/`: no table. `page_text_layers`,
  `ocr_runs`, `ocr_pages` and `documents.text_state` are all still absent, and the migration number
  for them is main's to give.
