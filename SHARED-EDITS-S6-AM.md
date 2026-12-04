# Shared edits for slice S6-AM (not applied in the patch)

Everything below is a line in a registry, baseline or status file that the slice did not touch. Apply
them when the slice lands. Lane name: `s6am-surgery-prefs` (files `s6am-surgery-prefs.ts` and
`s6am-surgery-prefs.ar.ts`, 14 keys each, prefix `s6am.`, one plural: `s6am.passage.refused.too-long`).

## 1. Hub handler registry: `apps/web/src/hub/handlers-registry.ts`

```ts
import * as s6amSettingsSync from '../server/handlers/settings/sync/route'
add('settings/sync', s6amSettingsSync)
```

`npm run check:hub-registry` reports `unregistered: settings/sync` until this is in.

## 2. i18n lane registry (three generated files, see `scripts/gen-lane-catalogs.mjs`)

Regenerate with the script, or add by hand in the same shape as `bulk-share-S6-U`:

- `lanes/en-lanes.ts`: `import { en as en_s6am_surgery_prefs } from './s6am-surgery-prefs'`, and the spread
  `...en_s6am_surgery_prefs` in the merged object.
- `lanes/ar-lanes.ts`: `import { ar as ar_s6am_surgery_prefs } from './s6am-surgery-prefs.ar'`, and the spread.
- `lanes/files.ts`: both imports and the entry
  `'s6am-surgery-prefs': { en: en_s6am_surgery_prefs, ar: ar_s6am_surgery_prefs },`.

Until it is in, the Vim row, the passage messages and the URL paste choices show their key names. The
core test `packages/core/tests/s6am-lane.test.ts` reads the lane files directly and does not wait for this.
`apps/web/tests/dom/editor-prefs.test.tsx` has two failures on the section 6 tip with or without this
slice (it reads the merged catalog); it should be re-run after the lane registers.

## 3. Baselines (regenerate, do not hand-edit)

- `apps/web/tests/fixtures/undeclared-routes.json`: `npx tsx scripts/generate-undeclared-routes.ts`. The
  routes this slice adds or that were already missing: `api/settings/sync` (new), `api/share/bulk`
  (already on the tree, undeclared), plus other slices' routes the checker lists.
- `scripts/route-bytes-baseline.json`: measured here with `node scripts/check-route-bytes.mjs --json`
  (esbuild 0.28.2) at the patch base plus this slice:
  - `"/share/bulk": 2507198` (page route, new row; no row exists today)
  - `api/share/bulk` and `api/settings/sync` are API handlers, not page entries: the byte checker has no
    row for any `api/*` route, so there is nothing to add for them.
  - `--strict` already reports 247 regressed routes on the section 6 tip without this slice (a
    catalog-tail growth), so a re-baseline of the whole file is main's decision. This slice's own
    pages: `/pages` family grows by the surgery panel and the editor changes; not separately measured.

## 4. Migration

`696-settings-sync-writes` is registered in `packages/db/src/migrations/index.ts` (two lines at the end of
the array) and the table is in `schema.ts`. Those two files are in the patch, not here, because the
endpoint cannot run without them. `docs/migrations/reserved.md` row to add:
`| 696 | section 6 slice S6-AM | settings_sync_writes (SET-2 sync log), used |`.

## 5. wiring-backlog.md rows (new section "Section 6 slice S6-AM")

| Module | What | Tests | Reader |
| --- | --- | --- | --- |
| `core/settings/sync-api.ts` | SET-2: which writes the sync endpoint takes (account and workspace scope only, valid value, clock held to five minutes ahead, newest wins, tie by device name, 100 per request) and which writes a device has not seen | yes (1): settings-sync-api.test.ts | `apps/web/src/server/handlers/settings/sync/route.ts` |
| `core/blocks/paste.ts` `pastedUrl`, `urlLabel`, `applyUrlChoice`, `urlChoices` | A bare http or https address pasted into an empty row offers bookmark, link in text or plain text; the last choice stays first | yes (2): url-paste.test.ts, dom/block-editor-url-paste.test.tsx | `apps/web/src/components/pages/blocks/BlockEditor.tsx` |
| `core/keyfirst/vim.ts` `stepVim`, `activeVimBindings`, `VIM_BINDINGS` | KLM-004: the optional Vim keys, off by default and off in any text field | yes (3): vim.test.ts, vim-step.test.ts, dom/vim-keys.test.tsx | `apps/web/src/lib/vim-keys.ts` mounted in `AppShell.tsx` |
| `core/blocks/editor-prefs-rows.ts` row `editor.vimMode` | The switch for the Vim keys | yes (1): vim-step.test.ts | the editor preferences section (reads `EDITOR_PREF_ROWS`) |
| `core/knowledge/passage.ts`, `core/knowledge/split.ts` `applyExtract` | PAGE-2: extract and passage-link buttons | yes (2): pages-surgery-api.test.ts, dom/page-surgery-extract-passage.test.tsx | `apps/web/src/components/pages/PageSurgeryPanel.tsx` |

## 6. Status and acceptance text to change

`docs/IMPLEMENTATION-STATUS.md` (section 6 list):
- SET-1, SET-2: replace "No settings sync API yet." with "Settings sync API at /api/settings/sync (migration 696) and the client in lib/settings-sync.ts; editor preferences (the per-user blob) still persist on the device only."
- PAGE-1, PAGE-2: drop "Bulk share is not exposed, and the extract and passage actions have no panel." Bulk share has the /share/bulk screen and a nav entry; extract and passage are in the page surgery panel.
- Editor (S6-C): replace "URL paste choices are not wired. There is no Vim mode." with "URL paste choices are wired in the block editor; Vim keys are an optional layer (editor preference Vim keys) for lists and navigation, not a modal editing mode inside text."

`docs/section-6-acceptance.md`: SET-2 "Settings sync has an API" and PAGE-2 "knowledge: merge, passage, split" move from partial to done, with the readers above.

## 7. Nav

`apps/web/src/components/nav.ts` already has `{ href: '/share/bulk', label: 'Share several pages' }` (line 467 on the tip), so no nav edit was needed.
