# 55.2 The storage settings page (sound packs)

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/settings/storage/page.tsx` (343 lines, read in full), `apps/web/src/lib/pack-import.ts` (96 lines, read in full), `apps/web/src/lib/pack-store.ts` (94 lines, read), `apps/web/src/lib/settings-store.ts` (76 lines, read), `packages/core/src/audio/packs.ts` (read at lines 20 to 205) and the `settings.packs.*` keys in `packages/core/src/i18n/catalogs/{en,ar}.ts` (present, verified by grep).

Reading, not running: every claim in this file comes from reading the code and the spec files. Anything that only a run can settle, and every bug candidate, is marked `[unverified]` and is a note for review, not a finding.

Baseline note for the integrator (UNVERIFIED, from reading two files, not reviewed by the folder 08 owner): `08-ambient-focus/19-sound-packs.md` marks AMB-1904 "no pack import" as `[ ]` and AMB-1906 "no pack lifecycle" as `[ ]`, and places both in a "sound pack module, local storage" that it does not name. Both ship today: the import runs through `apps/web/src/lib/pack-import.ts` over `packages/core/src/audio/packs.ts`, the bytes live in IndexedDB and the records in localStorage under `ambient.packs.v1`, and the remove flow runs on this page. Folder 08 owns the pack feature and the licence policy; this file records the page and the two gaps the as-built code leaves.

### STGP-101 The pack list, the size summary and the local-only read

- **Parent / sub-features:** area 55 as-built web pages. Children STGP-102 (import), STGP-103 (remove).
- **What it does:** `/settings/storage` is the sound-pack storage screen. It lists every installed pack with its size, its licences and its author, shows the total the packs occupy, and offers one Remove action per pack.
- **Rules and edge cases:**
  1. The list is device-local and read in an effect after mount (`readInstalledPacks()`), so the server render and the first client paint show the empty message and the real list appears one paint later. This is deliberate and commented in the page.
  2. Records live in `localStorage` under `ambient.packs.v1` and are parsed defensively: a missing key, a non-array value or invalid JSON reads as an empty list, never as an error.
  3. Audio bytes live in IndexedDB (`learning-hub-ambient` / `packFiles`) keyed `<packId>/<path>`. A record whose bytes are gone still lists; its channels fall back to the synthesized generator (AMB-102 rule 4).
  4. The total is `packStorageSummary(list).totalBytes`, the sum of each record's `bytes`, formatted by `formatBytes`: one decimal of a megabyte at or above 1 MiB, otherwise whole kilobytes rounded up, both through `formatNumber(locale)` so the digits follow the interface locale.
  5. A pack row shows `id`, `v<version>`, an "Imported" pill when the record is imported, then size, the distinct licences joined with ", ", and the author when present.
  6. An empty list renders one panel with the catalog string `settings.packs.empty`; there is no error state for a failed IndexedDB read, because the read never throws.
  7. Every string on the page except the version pill and the byte units comes from the catalog through `createTranslator(locale)`, with `locale` from the `language.locale` setting; both catalogs carry the `settings.packs.*` keys.
  8. There is no way to see a pack's files, its hash list or its install date on this screen; the record holds `installedAt` and the page never renders it.
- **Data:** `InstalledPackRecord { id, version, bytes, licenses[], installedAt, imported, author? }`; `PackStorageSummary { totalBytes, packs: { id, bytes }[] }`.
- **API and events:** none on read. The screen reads the two device stores directly and never calls the server for the list.
- **UI:** `SectionHeader` with `settings.packs.title`, a total line, the import buttons, the optional report panel, the pack `ul`, and a link back to `/settings`.
- **Repo placement:** `apps/web/app/settings/storage/page.tsx` (`StorageSettingsPage`, `formatBytes`); `apps/web/src/lib/pack-store.ts` (`PACKS_KEY`, `readInstalledPacks`, `writeInstalledPacks`); `packages/core/src/audio/packs.ts` (`packStorageSummary`).
- **Dependencies:** AMB-102 (storage rules), AMB-1900, SET-001 settings registry, `createTranslator`.
- **Acceptance:**
  - [ ] The first paint after mount lists the stored packs without a server call.
  - [ ] A corrupt `ambient.packs.v1` value reads as an empty list.
  - [ ] The total equals the sum of the listed sizes and formats through the locale.
  - [ ] The empty state uses the catalog string, not a literal.
- **Test plan:** component test with a stubbed localStorage for empty, one pack and two packs; unit on `formatBytes` at 1023 bytes, 1 KiB, 1 MiB and 1.5 MiB; a corrupt-JSON case.
- **Sources:** repo verified at ada9df66: `apps/web/app/settings/storage/page.tsx` (lines 44 to 61 and 133 to 155, 250 to 289), `apps/web/src/lib/pack-store.ts` (lines 16 to 33), `packages/core/src/audio/packs.ts` (`packStorageSummary` lines 182 to 188), `packages/core/src/i18n/catalogs/en.ts` (lines 257 to 262) and `ar.ts` (lines 249 to 258).
- **Baseline:** `[x]` implemented: the list, the summary and the local read ship.
- **Arabic and RTL:** every label is translated in `ar.ts`; sizes use Latin digits with Latin "MB"/"KB" units per the page comment (spec 13.11); the rows use logical `ms-2` and `ps-5` spacing, so the author line and the report lists mirror correctly.

### STGP-102 Importing a pack: zip or manifest plus files, and the decode gate

- **Parent / sub-features:** STGP-101. Children: none.
- **What it does:** Two import buttons start the flow: a `.zip` pack, or a manifest JSON followed by the audio files it names. Both validate in core, decode every file before storing anything, then store the bytes locally and add the install record.
- **Rules and edge cases:**
  1. The zip button opens a hidden input limited to `.zip,application/zip`; the manifest button opens one limited to `.json,application/json` and then, on a successful parse, clicks a second input that accepts `audio/*` with `multiple`.
  2. Each input clears its own value after a pick (`e.target.value = ''`), so the same file can be chosen twice in a row.
  3. A manifest that is not valid JSON short-circuits to a failed report with the single error "manifest is not valid JSON" and never opens the audio picker.
  4. Picked audio files carry base names only, so the page matches them to manifest paths by exact name or by a path that ends with `/<name>`. A manifest path that matches nothing is left out of the map, and the core import then fails with "file missing: <path>". The page comments this as a documented limitation; picking a folder would preserve exact paths.
  5. Core validation runs first: the manifest schema, the per-file licence (a file with no licence or a licence outside the allowed set is refused, and CC-BY and CC-BY-SA additionally require a credit line), the declared hash, and the pack total against `PACK_MAX_BYTES` (8 MiB).
  6. A pack that passes validation is decoded file by file through one shared `AudioContext`; a single file that fails to decode refuses the whole pack before anything is written, which is AMB-1904 rule 6.
  7. When the same pack id is already installed, the old bytes are deleted first (`deleteFiles(packId)`), then the new bytes are written, then the record replaces the old one in `ambient.packs.v1`. The report's `replacedVersion` is what the panel shows as the previous version.
  8. The page calls `createPackImportAdapters()` with no emit argument, so the `soundpack.imported` client event that `pack-import.ts` supports is not emitted from this screen today.
  9. Both buttons are disabled while an import runs, and the report panel replaces itself on each new import.
  10. The report panel is `role="status"` with `aria-live="polite"`: success shows the imported string plus the replaced version when there was one, failure shows the failed string and the full error list, and warnings are listed under either branch.
  11. Nothing is uploaded: both stores are device-local, and the flow works offline because no request is made.
- **Data:** `PackImportReport { ok, errors[], warnings[], manifest?, record?, files?, replacedVersion? }`; `InstalledPackRecord`.
- **API and events:** none over HTTP. `soundpack.imported` is defined by the adapter interface and not emitted by this page.
- **UI:** the two import buttons with `Upload` icons, three hidden file inputs, and the status panel with its error and warning lists.
- **Repo placement:** `apps/web/app/settings/storage/page.tsx` (`onZipChosen`, `onManifestChosen`, `onFilesChosen`, `finishReport`); `apps/web/src/lib/pack-import.ts` (`importPackZip`, `importPackUnpacked`, `finishImport`); `apps/web/src/lib/pack-store.ts` (`createPackImportAdapters`, `decodeAudio`, `saveFile`, `deleteFiles`); `packages/core/src/audio/packs.ts` (`importPackFromArchive`, `importPackFromFiles`, `PACK_MAX_BYTES`).
- **Dependencies:** AMB-1904, AMB-1905 (licences), `@learning-hub/core` pack module, WebAudio, IndexedDB.
- **Acceptance:**
  - [ ] A pack with a missing licence is refused and nothing is stored.
  - [ ] A pack whose second file fails to decode is refused entirely.
  - [ ] Re-importing a newer version replaces the old bytes and shows the old version.
  - [ ] A non-JSON manifest shows the parse error and opens no audio picker.
  - [ ] The `soundpack.imported` event is emitted after a successful import. (Fails today.)
- **Test plan:** unit on `importPackZip` and `importPackUnpacked` with fake adapters (refused licence, refused hash, refused decode, replaced version); component test for the three inputs, the manifest parse failure and the report panel; a manual offline import.
- **Sources:** repo verified at ada9df66: `apps/web/app/settings/storage/page.tsx` (lines 78 to 132, 172 to 240), `apps/web/src/lib/pack-import.ts` (read in full), `packages/core/src/audio/packs.ts` (lines 25 to 141, `installRecordFor` lines 160 to 174).
- **Baseline:** `[x]` implemented: both import forms, the core validation and the decode gate ship. `[ ]` for the missing `soundpack.imported` emit.
- **Arabic and RTL:** the buttons and both report branches are translated; licence names, pack ids and file paths stay Latin; the error and warning lists use `ps-5` so their bullets sit on the correct side; a manifest's own text is rendered as given.

### STGP-103 Removing a pack: affected scenes, the fallback mixer, and the bytes left behind

- **Parent / sub-features:** STGP-101. Children: none.
- **What it does:** Remove asks for confirmation, lists the scenes that use the pack, returns each of those scenes to synthesized audio, and drops the install record.
- **Rules and edge cases:**
  1. Remove only opens the confirm panel; nothing is deleted until the panel's own Remove button is pressed.
  2. The scenes list (`GET /api/scenes`) is fetched only while a confirmation is open (`enabled: confirmRemove !== null`), so the affected list appears a moment after the panel opens rather than with it.
  3. Affected scenes are those whose mixer has a channel with `source.packId === packId`. The panel lists their names and, when there are none, shows no list at all rather than saying so.
  4. On confirm, each affected scene that is not built in is rewritten through `POST /api/scenes` with `fallbackMixerForPackRemoval(document.mixer, packId)`, which returns every channel of that pack to the built-in generator for the same sound id, never to silence and never to another pack (the fallback the page header cites as AMB-102 rule 4). Built-in scenes are skipped because they never reference a pack.
  5. The scene writes happen before the record list is written, so a failed scene write leaves the pack installed and the confirm panel open with the mutation's error state.
  6. The install record is then dropped by writing the filtered list back to `ambient.packs.v1`, and the `scenes` query is invalidated so the switcher and the scene route see the new mixer.
  7. The pack's audio bytes are not deleted: the page imports `readInstalledPacks` and `writeInstalledPacks` only, never `deleteFiles`, so the IndexedDB entries stay after removal and the space is not freed. `[unverified]` as a defect until the keys are inspected after a removal. This contradicts the page header's "Removal frees its storage" and AMB-1906 rule 4.
  8. There is no undo. AMB-1906 rule 6 asks for a 10 second undo by re-import; the record is gone after the write, so a removed pack must be imported again from its file.
  9. Dropping the record also drops the only place this device kept the pack's licence and author, while AMB-1905 rule 7 asks for the credit entry to survive removal. `[unverified]` as a policy gap.
  10. The confirm panel is `role="alertdialog"` with the catalog string as its label; its Remove button is disabled while the mutation runs, and Cancel clears the confirm id without touching anything.
- **Data:** `confirmRemove: string | null`; the filtered `InstalledPackRecord[]`.
- **API and events:** `GET /api/scenes` (read), `POST /api/scenes` per affected scene (write), and the local record write. No `soundpack.removed` event exists.
- **UI:** the red Remove button per row, the alert dialog panel with the affected-scene list, the Remove and Cancel buttons.
- **Repo placement:** `apps/web/app/settings/storage/page.tsx` (`remove` mutation, `affectedScenes`, the confirm panel); `packages/core` `fallbackMixerForPackRemoval`; `apps/web/src/server/handlers/scenes/route.ts` (`POST` validates the document and answers 422 with an error list).
- **Dependencies:** AMB-1906, AMB-102 rule 4, AMB-1204 (scenes), `POST /api/scenes`.
- **Acceptance:**
  - [ ] The affected scenes are listed before the Remove button is pressed.
  - [ ] Each affected non-built-in scene is rewritten to the synthesized fallback.
  - [ ] Built-in scenes are never rewritten.
  - [ ] Removal deletes the pack's IndexedDB bytes. (Fails today.)
  - [ ] Removal is undoable for 10 seconds. (Fails today.)
- **Test plan:** component test with a mocked `GET`/`POST /api/scenes` for zero, one and two affected scenes and for a built-in scene in the list; a storage test asserting the IndexedDB keys after a removal (fails today); a manual check that a scene still plays after its pack is removed.
- **Sources:** repo verified at ada9df66: `apps/web/app/settings/storage/page.tsx` (lines 15 to 27, 135 to 160, 291 to 330), `apps/web/src/lib/pack-store.ts` (`deleteFiles` lines 64 to 82, not called from the page), `apps/web/src/server/handlers/scenes/route.ts` (read in full).
- **Baseline:** `[x]` implemented: the confirm flow, the scene fallback and the record removal ship. `[ ]` for byte deletion, undo and the surviving credit entry.
- **Arabic and RTL:** the dialog strings, including the confirmation with its `{id}` placeholder, are translated in `ar.ts`; pack ids and scene names are rendered as given; the dialog's list and buttons use logical spacing and mirror.
