# 07.393 Design marketplace: the 3D world settings and the choices nothing reads

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The settings panel is `WorldSettingsSection` in `apps/web/app/settings/page.tsx` (line 1832), the route is `apps/web/src/server/handlers/world/settings/route.ts`, the store is `getWorldSettings` and `updateWorldSettings` in `packages/db/src/repos/world.ts`, and the readers are `apps/web/app/world/page.tsx` and `apps/web/src/ui/WorldCanvas.tsx`. The reader's general marketplace settings are MKT-15800.

### MKT-39300 An integration choice that changes nothing

- **Parent / sub-features:** child of MKT-38700, children MKT-39300.1 (the choice), MKT-39300.2 (the readers), MKT-39300.3 (limits)
- **What it does:** Records that the integration surface setting is saved and read by no screen, and sets how the panel treats choices that are not built.
- **Rules and edge cases:**
  - 1. The three choices are the dedicated page, embedded in the focus page and a global launcher.
  - 2. A choice that no screen acts on is shown as "coming soon" and cannot be picked.
  - 3. The saved value of a choice that is not built is never trusted, and the app falls back to the dedicated page.
  - 4. When the focus embed is built, it reads this value from the same store the panel writes.
  - 5. The panel does not promise a launcher "across all screens" until one exists.
  - 6. The value stays in the store so a later build can honor it.
  - 7. A test picks the launcher and finds that no launcher appears, which is the bug this entry is written to close.
- **Data:** the column `integrationMode` of the world settings row.
- **API and events:** `POST /api/world/settings`.
- **UI:** the chip picker in the settings accordion; states: built, coming soon.
- **Repo placement:** `apps/web/app/settings/page.tsx`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Unbuilt choices marked.
  - [ ] Unbuilt choices not pickable.
  - [ ] Fallback to the dedicated page.
  - [ ] No false promise in the hint.
  - [ ] Test finds no launcher.
- **Test plan:** component test (the picker with an unbuilt choice), manual script (pick the launcher and visit three screens).
- **Sources:** `apps/web/app/settings/page.tsx`, `apps/web/app/world/page.tsx`, `apps/web/src/ui/WorldCanvas.tsx`.
- **Baseline:** `[x]` the picker offers `dedicated`, `focus_embedded` and `hud_modal`, saves each pick at once and the route accepts them; `[ ]` a search of `apps` for `integrationMode`, `focus_embedded` and `hud_modal` found only the settings page, the route, the world page type and the store, with no code that acts on the value, though this search is the spec's own and was not run against every build target, at commit 37105ab.
- **Arabic and RTL:** The hints are translated.

### MKT-39301 Settings the route accepts and the panel never shows

- **Parent / sub-features:** child of MKT-39300, children MKT-39301.1 (the quality), MKT-39301.2 (the wind), MKT-39301.3 (limits)
- **What it does:** Records two values the route accepts that the panel gives no control for, and sets what the panel offers.
- **Rules and edge cases:**
  - 1. The panel gets a quality picker with high, medium and low, as `lowPolyQuality` allows.
  - 2. The picker states that lower quality helps older machines and says nothing about battery unless that is tested.
  - 3. The sound list gets "Wind" if the scene has a wind sound, and drops it from the schema if it does not.
  - 4. The world page already reads `lowPolyQuality` from the store, so the picker needs no new reader.
  - 5. The default quality stays high, as the store seeds it.
  - 6. A value the route does not list is refused and the previous value stays.
  - 7. A test sets low quality and finds the canvas given `low`.
- **Data:** the columns `lowPolyQuality` and `soundscape`.
- **API and events:** `POST /api/world/settings`.
- **UI:** the settings accordion; states: each quality.
- **Repo placement:** `apps/web/app/settings/page.tsx`.
- **Dependencies:** MKT-39300.
- **Acceptance:**
  - [ ] Quality picker present.
  - [ ] No untested battery claim.
  - [ ] Wind listed or dropped.
  - [ ] Default high.
  - [ ] Unknown value refused.
- **Test plan:** component test (pick low), route test (an unknown value).
- **Sources:** `apps/web/app/settings/page.tsx`, `apps/web/src/server/handlers/world/settings/route.ts`, `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` the schema lists `lowPolyQuality` high, medium and low and `soundscape` including `wind`, the world page passes `lowPolyQuality` to `WorldCanvas`, and the store seeds `high`; `[ ]` the panel's sound chips are birds, rain, fire and none, with no wind, and no control sets quality, at commit 37105ab.
- **Arabic and RTL:** The chip labels are translated.

### MKT-39302 The sound toggle that is not saved

- **Parent / sub-features:** child of MKT-39300, children MKT-39302.1 (the toggle), MKT-39302.2 (the store), MKT-39302.3 (limits)
- **What it does:** Records that the world page toggles sound in page state only while its other controls save, and sets one rule for both.
- **Rules and edge cases:**
  - 1. The view mode and the timer theme save on change, with a catch that ignores a failure, as the world page does now.
  - 2. The sound toggle sets "birds" or "none" in page state only and saves nothing.
  - 3. A person who unmutes on the world page and reloads finds the store's value again, which is the saved one from the settings panel.
  - 4. The toggle either saves like the others or is described as "for this visit".
  - 5. A failed save on the world page shows a small line, and the page state rolls back to the saved value.
  - 6. The settings panel's toast on save is the model, and the world page uses the same words.
  - 7. A test toggles sound, reloads, and finds the same state as before the toggle.
- **Data:** the `soundscape` column.
- **API and events:** `POST /api/world/settings`.
- **UI:** the world page controls; states: saved, failed, for this visit.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39301.
- **Acceptance:**
  - [ ] Sound saves or says it does not.
  - [ ] Failure shown.
  - [ ] Rollback on failure.
  - [ ] Same words as the panel.
  - [ ] Reload test passes.
- **Test plan:** component test (toggle then reload), manual script (toggle, reload, open settings).
- **Sources:** `apps/web/app/world/page.tsx`, `apps/web/app/settings/page.tsx`.
- **Baseline:** `[x]` `handleChangeViewMode` and the theme handler call `apiSend('/api/world/settings', 'POST', ...)` with `.catch(() => {})`, and the sound button calls `setSoundscape` only; `[ ]` a failed save is silent in the world page and the settings panel toasts, at commit 37105ab.
- **Arabic and RTL:** The toast words are translated.

### MKT-39303 The store's first read writes a row

- **Parent / sub-features:** child of MKT-39300, children MKT-39303.1 (the seed), MKT-39303.2 (the patch), MKT-39303.3 (limits)
- **What it does:** Records that reading the settings can write, and sets what a patch does to the other columns.
- **Rules and edge cases:**
  - 1. A read of a person with no row inserts the defaults hybrid, tree, dedicated, none and high, as `getWorldSettings` does.
  - 2. A patch updates only the keys sent and the time of the update, as the spread in `updateWorldSettings` does.
  - 3. An empty patch changes only the time of the update.
  - 4. The patch calls the read first so a row always exists.
  - 5. Two patches at once each touch their own keys, so neither overwrites the other's key.
  - 6. The route serves the one local user `default`.
  - 7. A test patches `viewMode` and finds the other four values unchanged.
- **Data:** the settings row.
- **API and events:** `GET` and `POST /api/world/settings`.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39300.
- **Acceptance:**
  - [ ] Defaults seeded.
  - [ ] Patch touches sent keys.
  - [ ] Empty patch touches the time only.
  - [ ] Concurrent keys safe.
  - [ ] Other values unchanged.
- **Test plan:** unit (read, patch one key, read), unit (empty patch).
- **Sources:** `packages/db/src/repos/world.ts`, `apps/web/src/server/handlers/world/settings/route.ts`.
- **Baseline:** `[x]` the seed values, the ensure-exists call and the keyed update are in `world.ts`, and a GET can insert a row; `[ ]` the claim about two patches at once is the spec's reasoning about a keyed update and was not run, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39304 Limits of the world settings

- **Parent / sub-features:** child of MKT-39300, children MKT-39304.1 (the limits), MKT-39304.2 (the words), MKT-39304.3 (checks)
- **What it does:** Holds the limits of the world settings.
- **Rules and edge cases:**
  - 1. The panel title says "3D Forest of Focus and Timers" with a "Three.js Low-Poly" badge, and the badge is a label and not a promise of speed.
  - 2. The camera hints promise WASD and touch walking, and the spec lists touch as unverified until tested.
  - 3. Every change saves at once, and the panel text says so, as it does now.
  - 4. The global Save button does not cover this section, a choice the code comment records.
  - 5. Nothing in the settings costs coins or needs a paid service.
  - 6. The values are plain words in the database and are not secret.
  - 7. A test changes a setting and finds the toast.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the accordion item; states: saved toast, failed toast.
- **Repo placement:** `apps/web/app/settings/page.tsx`.
- **Dependencies:** MKT-39300.
- **Acceptance:**
  - [ ] Badge not a promise.
  - [ ] Touch marked unverified.
  - [ ] Save at once stated.
  - [ ] Save button scope stated.
  - [ ] Nothing paid.
- **Test plan:** component test (change a setting), manual script (change each of the four settings).
- **Sources:** `apps/web/app/settings/page.tsx`.
- **Baseline:** `[x]` the comment on `WorldSettingsSection` records the instant-save decision and the toast, "Changes save immediately" is in the panel text, and a failed save toasts "Could not save 3D world settings"; the touch walking claim in the hint is not verified in this pass, at commit 37105ab.
- **Arabic and RTL:** The panel text is translated.
