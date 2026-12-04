# Shared edits S5-RV5A (section 5: the text layer gets a caller)

Base: origin/feat/section-5-reading-ambient-bundle at 51a4f6479, with the three OCR patches
(0002 core/ocr, 0004 migration 701 + store, 0005 spec) applied on top as the first three commits.

## 1. Lane registry (generated, not edited here)

New lane pair: `packages/core/src/i18n/catalogs/lanes/s5-rv5a-textsearch.ts` and `.ar.ts` (en + MSA ar,
keys `s5.rv5a.*`). Run `node scripts/gen-lane-catalogs.mjs` and commit the four regenerated files
(`files.ts`, `en-lanes.ts`, `ar-lanes.ts`, `lane-loaders.ts`). It adds, for both `l18-ocr-text-layer`
(the earlier slice's pair, never registered) and `s5-rv5a-textsearch`:

- en and ar imports and a `LANE_FILES` entry in `files.ts`
- the en and ar entries in `en-lanes.ts` / `ar-lanes.ts`
- a `LANE_LOADERS` entry in `lane-loaders.ts`

I ran the generator, then `check:callers` and `check:i18n`, and reverted the generated files. With them,
`check:callers --strict` passes (418 modules, baseline 418, new 0, stale 0). Without them it fails on the two
`.ar.ts` lane files only, which is expected: their reader is the generated `files.ts`.

## 2. Surface lane manifests (hand-edited files)

`check:i18n` reports 15 lane-use problems until these four are edited (the component registers its own English
lanes at load, so nothing shows keys in the meantime):

- `apps/web/src/components/reading/reading-lanes.ts`: add `'s5-rv5a-textsearch'` and `'l18-ocr-text-layer'`
  (used by `components/reading/DocTextSearch.tsx`)
- `apps/web/src/components/reading/reading-lane-catalogs.ts`: the matching two `en` imports and entries
- `apps/web/src/ui/ui-lanes.ts`: add `'s5-rv5a-textsearch'` (used by `ui/PdfReader.tsx`: `s5.rv5a.open`, `s5.rv5a.close`)
- `apps/web/src/ui/ui-lane-catalogs.ts`: the matching `en` import and entry

## 3. Route baseline fixture

`npx tsx scripts/generate-undeclared-routes.ts` adds two lines to `apps/web/tests/fixtures/undeclared-routes.json`:
`api/reader/documents/[id]/search` and `api/reader/documents/[id]/text-layers`. It also adds
`api/reading/trash`, which is already stale on the base and is not this slice's.

## 4. Module caller baseline

No change. The nine modules (`ocr/*` and `repos/page-text-layers.ts`) now have production readers, so
`scripts/module-callers-baseline.json` must stay at 418. Do not take the +8 that SHARED-EDITS-S5-RV5w.md asks for.

## 5. Handler registry (edited here, one block)

`apps/web/src/hub/handlers-registry.ts`: two imports and two `add(...)` lines appended at the end, for
`reader/documents/[id]/search` and `reader/documents/[id]/text-layers`. `check:handler-reachability` passes.

## 6. Known failures that are not this slice's (present on the base)

- `check:route-wiring`: `reading/trash/route.ts` not registered.
- `check:numbers`: `capture/ScanExtrasPanel.tsx:149`.
- `check:tests`, `check:jsx-scope`, `check:scope-order`: findings in files this slice does not touch.

## 7. New files

- `apps/web/src/server/page-text-layers.ts` (the service)
- `apps/web/src/server/handlers/reader/documents/[id]/search/route.ts`, `.../text-layers/route.ts` and the
  two route shims under `apps/web/app/api/reader/documents/[id]/`
- `apps/web/src/components/reading/DocTextSearch.tsx`
- `apps/web/tests/reader-text-layers-api.test.ts`, `apps/web/tests/dom/doc-text-search.test.tsx`
- `apps/web/render-preview/s5-rv5a-search-entry.tsx`, `s5-rv5a-search.html`, `shoot-s5-rv5a.cjs`
- the lane pair in section 1

## 8. Edits to the earlier slice's files

- `packages/core/src/ocr/search.ts`: `SearchHit` gains `offset` (where the match starts in the page text), so the
  reader can jump to it. `packages/core/tests/doc-search.test.ts` has one new case.
- `ocr-run.test.ts`, `ocr-staleness.test.ts` (core) and `page-text-layers.test.ts` (db): three test literals
  changed because `check:copy-literals` flagged them against origin/main. No assertions changed in meaning.
- `packages/db/src/repos/index.ts`: `export * as pageTextLayersRepo`.
