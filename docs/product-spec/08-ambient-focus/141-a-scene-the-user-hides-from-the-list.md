# 08.141 Ambient focus: a scene the user hides from the list

**Status:** reachable - `apps/web/src/components/ambient/SceneSwitcher.tsx` exists and the import graph reaches it; `packages/core/tests/ambient-scene-hidden.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Scenes come from `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` and the list's order is AMB-13300. A session's scene is AMB-12002.

### AMB-14100 A scene the user hides

- **Parent / sub-features:** child of AMB-13300, children AMB-14100.1 (the hide), AMB-14100.2 (the list), AMB-14100.3 (limits)
- **What it does:** Lets a user keep a scene out of their list without the app removing it or forgetting it.
- **Rules and edge cases:**
  - 1. A scene the user hides stays in the app's own catalog and the app never deletes it.
  - 2. A hidden scene takes no room in the scene list and the app never shows it greyed out there.
  - 3. The app never hides a scene on its own and never hides one for being unused.
  - 4. A hidden scene keeps its place in the list's order and shows there when the user unhides it.
  - 5. The user unhides a scene from the scene list's own control and the app never asks for a reason.
  - 6. The app never shows a line after a scene is hidden.
  - 7. The app never counts hidden scenes in anything the user sees.
- **Data:** scene_prefs.hidden (boolean, default false) per scene id, migration 040.
- **API and events:** PATCH `/api/focus/scenes/:id` with `hidden`; emits `focus.scene.updated`.
- **UI:** the scene list; states: shown, hidden, unhidden.
- **Repo placement:** core focus module `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-13300, AMB-12002.
- **Acceptance:**
  - [ ] Scene kept in the catalog.
  - [ ] No room in the list.
  - [ ] Order kept.
  - [ ] One control unhides it.
  - [ ] No line shown.
- **Test plan:** unit (hidden flag round trip), UI (scene list), manual script (hide a scene, look at the list).
- **Sources:** our design.
- **Baseline:** [x] built 2026-12-01. The flag is stored (a migration creates `scene_prefs` on `packages/db/src/schema.ts`, one row per scene with `hidden` and `updated_at`; its number is assigned at merge as main max+1, so no number is stated here), written by `setSceneHidden` and read by `listHiddenSceneIds` in `packages/db/src/repos/scenes.ts`, set through `PATCH /api/scenes/:id` (`requirePrincipal` first, 404 for a missing scene), and the list leaves the scene out through `visibleScenes` in `apps/web/src/components/ambient/SceneSwitcher.tsx`. Built as `/api/scenes/:id`, not the `/api/focus/scenes/:id` this file proposed, to sit with the scenes routes that already exist.
- **Arabic and RTL:** Scene names follow the page's direction and a Latin scene name keeps its own direction inside an Arabic list.

### AMB-14101 A session that uses a hidden scene

- **Parent / sub-features:** child of AMB-14100, children AMB-14101.1 (the start), AMB-14101.2 (the list), AMB-14101.3 (limits)
- **What it does:** Keeps a session working when its scene is hidden, so hiding a scene never breaks a session the user set up.
- **Rules and edge cases:**
  - 1. A session whose scene is hidden plays that scene and the app never swaps in another one.
  - 2. The app never asks the user to pick a new scene when a hidden one starts.
  - 3. The app never shows a line saying the scene is hidden.
  - 4. A session started from a widget with a hidden scene plays it, on the rule in AMB-12800.
  - 5. The record keeps the hidden scene's name and the app never writes a blank where the name goes.
  - 6. The app never unhides a scene because a session used it.
  - 7. The app never counts sessions that used a hidden scene.
- **Data:** sessions.scene_id keeps the scene id.
- **API and events:** none.
- **UI:** the session screen; states: hidden scene playing, record with its name.
- **Repo placement:** core focus module, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-14100, AMB-12800, AMB-12002.
- **Acceptance:**
  - [ ] Hidden scene plays.
  - [ ] No new scene asked for.
  - [ ] No line shown.
  - [ ] Record keeps the name.
  - [ ] Scene stays hidden.
- **Test plan:** unit (session with a hidden scene), manual script (hide the scene a planned session uses, then start it).
- **Sources:** our design.
- **Baseline:** `[ ]` partly built 2026-12-01. `sceneForSession` in `packages/core/src/ambient/scene-hidden.ts` answers with the named scene whatever its hidden state, so a session never swaps in another scene or asks again. What is still open: the session screen does not call it yet, and the record's name line is unchanged.
- **Arabic and RTL:** Direction independent.

### AMB-14102 Finding the scenes a user hid

- **Parent / sub-features:** child of AMB-14100, children AMB-14102.1 (the control), AMB-14102.2 (the show), AMB-14102.3 (limits)
- **What it does:** Gives the user one way back to the scenes they hid, so a hidden scene is not a lost one.
- **Rules and edge cases:**
  - 1. The scene list shows one control with the number of hidden scenes and the app never lists them in the list itself.
  - 2. The control opens a short list of hidden scene names in the order set in AMB-13300.
  - 3. A scene shown from that list comes back in its place and the app never puts it at the end.
  - 4. The app never plays a scene from that list and only shows its name.
  - 5. A scene list with nothing hidden shows no control at all.
  - 6. The app never shows the control outside the scene list.
  - 7. The app never shows a line after a scene comes back.
- **Data:** scene_prefs.hidden read for the count.
- **API and events:** GET `/api/focus/scenes` returns the hidden count.
- **UI:** the scene list; states: nothing hidden, some hidden, list open.
- **Repo placement:** core focus module, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-14100, AMB-13300.
- **Acceptance:**
  - [ ] One control with a count.
  - [ ] Names in the set order.
  - [ ] Scene back in its place.
  - [ ] No control when nothing is hidden.
  - [ ] No line shown.
- **Test plan:** unit (hidden scenes returned), UI (the control), manual script (hide two scenes, show one).
- **Sources:** our design.
- **Baseline:** [x] built 2026-12-01. `GET /api/scenes` returns the hidden ids (`apps/web/src/server/handlers/scenes/route.ts`), and the scene list shows one control with the count from `hiddenScenesInOrder` / `hiddenSceneCount` in `packages/core/src/ambient/scene-hidden.ts`, opens the hidden names in the list's own order, brings one back with a PATCH into its own place, and shows no control when nothing is hidden (`apps/web/src/components/ambient/SceneSwitcher.tsx`). Keys are in the A6 lane file in both locales. Tests: `packages/core/tests/ambient-scene-hidden.test.ts`.
- **Arabic and RTL:** The count uses Arabic numerals under the numbers research file.

### AMB-14103 A scene hidden on one device

- **Parent / sub-features:** child of AMB-14100, children AMB-14103.1 (the state), AMB-14103.2 (a conflict), AMB-14103.3 (limits)
- **What it does:** Keeps the hidden state of a scene the same on every device the user runs sessions on.
- **Rules and edge cases:**
  - 1. A scene hidden on one device is hidden on the other and the app never keeps the state on one device alone.
  - 2. A hide made while offline is sent when the device is back online and the app never asks the user to repeat it.
  - 3. A hide on one device and a show on another leave the scene shown and the app never shows a conflict.
  - 4. The app never keeps two scene lists and never shows a different list on each device.
  - 5. The app never loses a hide when a device is replaced.
  - 6. The app never shows a line about another device.
  - 7. The app never counts a hide twice when two devices send the same one.
- **Data:** scene_prefs.hidden with scene_prefs.updated_at for the last write.
- **API and events:** PATCH `/api/focus/scenes/:id`; the last write wins.
- **UI:** the scene list; states: hidden, shown, waiting to send.
- **Repo placement:** core focus module, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-14100, AMB-14102.
- **Acceptance:**
  - [ ] Same state on both devices.
  - [ ] Offline hide sent later.
  - [ ] Show wins over hide.
  - [ ] One list, not two.
  - [ ] No line about devices.
- **Test plan:** unit (last write wins), manual script (hide on one device, open the other).
- **Sources:** our design.
- **Baseline:** `[ ]` partly built 2026-12-01. The write is one upsert per scene on `scene_prefs`, so the last write wins across devices without a conflict to resolve (rule 3). What is still open: an offline hide is not queued and sent later (rule 2), because scene prefs are not in the sync queue yet.
- **Arabic and RTL:** Direction independent.

### AMB-14104 What hiding a scene never does

- **Parent / sub-features:** child of AMB-14100, children AMB-14104.1 (no removal), AMB-14104.2 (no report), AMB-14104.3 (limits)
- **What it does:** Keeps a hide from reading as a removal, a dislike or a message about the scene.
- **Rules and edge cases:**
  - 1. A hide never removes a scene from the app and the app never treats a hide as a removal.
  - 2. The app never sends a hide to a service and never counts hides.
  - 3. The app never tells anyone that the user hid a scene.
  - 4. The app never stops a session starting with a hidden scene, on the rule in AMB-14101.
  - 5. The app never shows a hidden scene in the app's own suggestions.
  - 6. The app never keeps a hide after the user clears the app's own settings and the app never restores one either.
  - 7. The help states in one sentence that hiding a scene keeps it out of the list.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14100, AMB-14101.
- **Acceptance:**
  - [ ] Scene still in the catalog.
  - [ ] Nothing sent.
  - [ ] Nobody told.
  - [ ] Session still starts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no report path reads the flag, manual script (hide a scene, clear the settings).
- **Sources:** our design.
- **Baseline:** `[ ]` partly built 2026-12-01. `withSceneHidden` and `setSceneHidden` change only the flag: the scene row, its name, its sort order and its document are untouched, and the write is refused for a scene that does not exist, so a hide can never read as a removal. What is still open: the rules about lines the user must not see need the UI that would show them.
- **Arabic and RTL:** The sentence is translated.

## AMB-14100 landable unit: the hidden flag (not built)

Written on 2026-12-01 so whoever takes it needs no rediscovery. Audited against the code first: `SOUNDSCAPE_CATALOG` (`packages/core/src/focus-soundscape.ts` line 35) carries no hidden state, nothing named `scene_prefs` exists in `packages/db/src/schema.ts`, and there is no `apps/web/src/components/SoundscapeBar.tsx` on main - the list surface this entry edits lives on a peer lane's branch (spec 08.408). So the storage decision below can be made and tested now, while the control that flips it waits for that surface.

**Proposed storage.** A `hidden` flag keyed by scene id, not a copy of the catalog and not a deletion.

- Option A, a table: `scene_prefs` with `sceneId: text('scene_id').primaryKey()`, `hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false)`, `updatedAt: text('updated_at')`. One row per scene the user has ever hidden or unhidden; a missing row means shown. Migration: `CREATE TABLE IF NOT EXISTS scene_prefs (...)`, additive and idempotent.
- Option B, a device setting: an `ambient.scenes.hidden` array of scene ids in the settings registry, stored through `apps/web/src/lib/settings-store.ts` (localStorage today). No migration at all.

**Why the flag must live outside the catalog.** Rule 1 says a hidden scene stays in the app's catalog and the app never deletes it, so the catalog is read-only input and the flag is per-user state. Rule 4 says the scene keeps its place in the order, so the list filters on the flag at render time and never rewrites the order. Rule 7 says hidden scenes are not counted in anything the user sees, so every count reads the filtered list, not the catalog.

**Semantics to implement with it.**

- Hiding is idempotent: hiding an already-hidden scene changes nothing and shows nothing (rule 6).
- Unhiding restores the scene at its catalog position, not at the end (rule 4).
- A session already running on a hidden scene keeps playing it; the audio path never consults the flag (AMB-14101 rules 1-3).
- The flag is read once per list render; nothing else in the app may hide a scene on its own (rule 3).

**Test plan.** Core unit: filtering a catalog by a hidden set keeps order and never mutates the catalog; counts exclude hidden scenes. Repo test (Option A): hide, read back, unhide, read back, and a missing row reads as shown. UI test waits for the list surface.

**Why a migration rather than the setting.** Rules 1 and 4 point at the same store the scene order already uses, and Option A keeps the flag next to the order it filters. The counter-argument is real and cheap: today the app is single-device for this feature, so Option B ships the whole entry with no migration and no schema risk. If the lead picks Option B, nothing above changes except the storage paragraph, and a later sync slice can move the ids into `scene_prefs` without touching the render path.
