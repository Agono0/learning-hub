# 50.3 Scenes handler (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/scenes/route.ts` (re-exported by `apps/web/app/api/scenes/route.ts`), `packages/db/src/repos/scenes.ts`, `packages/core/src/ambient/scene.ts` and `packages/core/src/ambient/builtin-scenes.ts`. The target scene product (model, scheduling, sharing) is in `08-ambient-focus` and the `SCN` entries; these entries cover only what the HTTP route and its repo do today. Nothing here was run; every rule was read in code.

### SCE-101 Listing scenes and installing the built-ins

- **Parent / sub-features:** SCE (scenes handler). Children: SCE-102, SCE-103.
- **What it does:** `GET /api/scenes` returns the learner's installed scenes, oldest first, and makes sure the two shipped scenes exist before it answers. The scene screen, the scene switcher and the storage settings page all read this list.
- **Rules and edge cases:**
  1. Every GET first calls `ensureBuiltinScenes`. For each of the two built-in documents (`builtin-scene-rainy-cafe`, `builtin-scene-night-study`) it looks up the row by id and inserts it, with `builtIn` true and the current time as created and updated time, only when no row exists. A read can therefore write to the database, and the first GET on a fresh database inserts two rows.
  2. The existence check matches any row with that id, including a soft-deleted one, so a tombstoned built-in is never re-inserted. The source comment says a deleted built-in "stays deleted", but SCE-103 shows the delete route refuses built-ins, so that state is reachable only through a direct database change or sync.
  3. The list excludes rows whose `deletedAt` is set and orders by `createdAt` ascending. Two scenes created in the same millisecond have no defined relative order, because there is no second sort key.
  4. Each item is the full row: `id`, `name`, the whole scene `document`, `builtIn`, `createdAt`, `updatedAt` and `deletedAt` (always null here). The response is `{ scenes }` with no count or paging.
  5. The handler is a plain exported `GET`, not wrapped by `withRoute`, so a database failure is not turned into the standard JSON error body.
  6. The scene screen restores the id kept in browser storage and, when that id is not in the list, falls back to the first scene (`apps/web/app/scene/page.tsx` lines 42 to 48). With the built-ins always present that fallback is the oldest scene, normally "Rainy cafe".
- **Data:** table `scenes`: `id` (text primary key), `name`, `document` (JSON, the core `Scene` type), `built_in` (boolean, default false), `created_at`, `updated_at`, `deleted_at` (nullable).
- **API and events:** `GET /api/scenes`. No events.
- **UI:** scene page, `SceneSwitcher` listbox (`apps/web/src/components/ambient/SceneSwitcher.tsx` line 31), storage settings (`apps/web/app/settings/storage/page.tsx` line 119); all use query key `scenes`.
- **Repo placement:** handler lines 5 to 9; `listScenes` and `ensureBuiltinScenes` in `packages/db/src/repos/scenes.ts` lines 17 to 61; built-ins in `packages/core/src/ambient/builtin-scenes.ts`.
- **Dependencies:** SCE-102 for the stored document shape; SCE-103 for tombstones.
- **Acceptance:**
  - [ ] The first GET on an empty database returns exactly two scenes, both with `builtIn` true.
  - [ ] A second GET inserts nothing.
  - [ ] A scene with `deletedAt` set is absent from the list and is not re-created.
  - [ ] Scenes created later appear after the built-ins in creation order.
- **Test plan:** repo test on an in-memory database for seeding and idempotence; handler test for the first and second GET. No test of this repo or route was found: `rg 'saveScene|deleteScene|ensureBuiltinScenes' packages apps` matches only the repo and the handler.
- **Sources:** the files above (read); `apps/web/app/scene/page.tsx` lines 36 to 48 (read).
- **Baseline:** [x] works; no repo or handler test found.
- **Arabic and RTL:** scene names are stored as sent and render in their own direction; no direction-specific behavior in the route.

### SCE-102 Saving a scene document

- **Parent / sub-features:** SCE. Parent SCE-101.
- **What it does:** `POST /api/scenes` takes a whole scene document as the request body, validates it, and stores it, creating the scene or replacing the one with the same id. The scene editor's "save as" in the mixer and the storage page's pack removal both save this way.
- **Rules and edge cases:**
  1. The body is the scene itself, not a wrapper. The route reads it with `z.unknown()`, so only JSON syntax is checked there: invalid JSON returns 400 "Request body must be valid JSON", and a body over 1 MiB returns 413 before any parsing (`apps/web/src/lib/api.ts` lines 86 and 96).
  2. Core `validateScene` then runs. The 64 KiB (65,536 byte) limit is measured on the raw incoming JSON, before defaults are filled, and an oversized scene returns a single error "scene exceeds 65536 bytes (N)". Bodies between 64 KiB and 1 MiB reach this check and answer 422; they are not 413.
  3. The schema requires version `v` 1, an id of 1 to 64 characters, a name of 1 to 120, a background of one of seven kinds, at most 4 overlays, a mixer with at most the mixer channel limit and a master volume under the gain cap, a timer preset, at most 12 tags of up to 40 characters, and a license text of up to 200. Every mixer channel must use a known sound id or the error is "unknown sound id".
  4. Timer coherence adds two errors: a `custom` preset must set `focusMinutes`, and a named preset (pomodoro, extended, deep, flow) must not set it.
  5. Failures return status 422 with `{ errors: [...] }`, one string per problem in the form `path: message`, for example `timer.focusMinutes: required for custom presets`. A size failure returns only the size message, because it stops before schema checks.
  6. On success the stored `document` is the parsed result, so defaults are filled in (empty overlays, empty tags, license `original`, ducking on) and unknown keys are dropped. The response is 201 with `{ scene }` holding that parsed document, for an update as well as for a create.
  7. Saving is an upsert on `id`. An update replaces `name`, `document` and `updatedAt`, keeps `createdAt`, and clears `deletedAt`, so saving a deleted scene brings it back. `builtIn` is not in the update set, so it is never changed by a save.
  8. A body whose id equals a built-in id replaces that built-in's name and document. The row stays `builtIn` true and the next list shows the changed content. Nothing in the route blocks it, and the built-in is not restored by the seeding in SCE-101.
  9. A new scene saved through the route gets `builtIn` false because the route passes no option.
  10. The mixer's save-as path shows one generic failure note for any error (`apps/web/src/components/ambient/MixerPanel.tsx` lines 114 to 121), so the 422 error list reaches the page as a thrown error and is not shown. The storage page's pack removal posts each affected non-built-in scene in turn with `await` and has no catch, so one failure stops the rest.
- **Data:** the `scenes` row from SCE-101; `updated_at` changes on each save.
- **API and events:** `POST /api/scenes`. No events.
- **UI:** `MixerPanel` save-as with a generated id (`crypto.randomUUID`, else `scene-<timestamp>`); storage page pack removal (`apps/web/app/settings/storage/page.tsx` lines 130 to 144).
- **Repo placement:** handler lines 12 to 22; `saveScene` in `packages/db/src/repos/scenes.ts` lines 68 to 103; `validateScene`, `sceneSchema` and `SCENE_MAX_BYTES` in `packages/core/src/ambient/scene.ts`.
- **Dependencies:** SCE-101; SCE-103; core tests in `packages/core/tests/ambient-scene.test.ts` pin the validator rules.
- **Acceptance:**
  - [ ] A valid scene returns 201 and appears in the next GET with defaults filled in.
  - [ ] A `custom` timer without `focusMinutes` returns 422 with the error string above.
  - [ ] A 70 KiB scene returns 422 and a 2 MiB body returns 413.
  - [ ] Re-saving a deleted scene returns 201 and the scene is listed again.
  - [ ] Posting a built-in id changes the stored built-in (documents the present state; protecting built-ins would be a new rule).
- **Test plan:** `packages/core/tests/ambient-scene.test.ts` already covers the validator (size cap, timer rules, unknown sounds); add repo tests for the upsert, the tombstone clearing and the built-in overwrite, and a handler test for 400, 413, 422 and 201.
- **Sources:** `packages/db/src/repos/scenes.ts`, `packages/core/src/ambient/scene.ts` and the handler (read); `packages/core/tests/ambient-scene.test.ts` test names (read).
- **Baseline:** [~] works for the editor path; the built-in overwrite and the unreported 422 list are open items for the owner.
- **Arabic and RTL:** names and tags accept any Unicode within the length limits; no direction-specific behavior in the route.

### SCE-103 Deleting a scene: one status for three different cases

- **Parent / sub-features:** SCE. Parent SCE-102.
- **What it does:** `DELETE /api/scenes?id=<scene id>` soft-deletes a scene by stamping `deletedAt`, so the scene leaves the list and the removal can travel through sync. No screen calls this route today.
- **Rules and edge cases:**
  1. The id comes from the query string. An absent or empty `id` returns 400 `{ error: 'id query param required' }`.
  2. The repo returns false, and the route answers 409 `{ error: 'Missing or built-in scene' }`, in three cases: no row has that id, the row is a built-in, or the row is already soft-deleted. A client cannot tell these apart from the status or the message, and a repeated delete of the same scene returns 409 the second time instead of succeeding quietly.
  3. A normal delete updates only `deletedAt` and returns `{ ok: true }` with 200. The row, its document and `createdAt` stay in the table.
  4. The delete does not touch anything that refers to the scene. A browser that stored the scene id as its current scene falls back to the first listed scene on its next load (SCE-101 rule 6), and the storage page's pack-removal code skips deleted scenes only because the list already omits them.
  5. Built-ins are protected here and not in SCE-102: the delete route refuses them, while the save route can still overwrite their content.
  6. The handler is a plain exported `DELETE`, not wrapped by `withRoute`, so an unexpected database error is not mapped to the standard JSON body.
  7. Saving the same id again through SCE-102 clears the tombstone, so deletion is reversible by a re-save, though no screen offers it.
  8. There is no route for hiding a built-in, although the schema comment says built-ins are "hidden" and the repo comment says the UI hides them. No hide state exists in the table or the route.
- **Data:** `scenes.deleted_at` (ISO text or null).
- **API and events:** `DELETE /api/scenes?id=`. No events.
- **UI:** none calls it: `rg "api/scenes" apps/web/app apps/web/src` finds only GET and POST callers.
- **Repo placement:** handler lines 24 to 31; `deleteScene` in `packages/db/src/repos/scenes.ts` lines 109 to 115.
- **Dependencies:** SCE-101 (list filter); SCE-102 (restore by re-save); sync of tombstones is described in the sync entries and is not re-specified here.
- **Acceptance:**
  - [ ] Deleting a user scene returns 200 and the scene is absent from the next GET.
  - [ ] Deleting a built-in returns 409 and the scene stays listed.
  - [ ] Deleting an unknown id and deleting twice both return 409 (documents the present state; separate codes would be a new rule).
  - [ ] A request without `id` returns 400.
- **Test plan:** repo tests for the three false cases and the success case; handler tests for 400, 409 and 200.
- **Sources:** the files above (read).
- **Baseline:** [~] works; no caller and no test, and the three-way 409 is lossy.
- **Arabic and RTL:** no direction-specific behavior; ids are opaque text.
