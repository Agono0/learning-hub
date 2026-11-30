# 55.3 The immersive scene route

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/scene/page.tsx` (87 lines, read in full), `apps/web/src/components/ambient/SceneSwitcher.tsx` (75 lines, read in full), `apps/web/src/components/ambient/SceneScreen.tsx` (217 lines, read at lines 1 to 90), `apps/web/src/server/handlers/scenes/route.ts` (31 lines, read in full) and `apps/web/src/lib/settings-store.ts` (`useStoredSetting`, read in full). Folder 08 owns the scene model, the scene screen behavior (AMB-002) and the online-scenes opt-in (AMB-011.2); this file records only what the route itself does, which no entry describes.

Reading, not running: every claim in this file comes from reading the code. Anything that only a run can settle, and every bug candidate, is marked `[unverified]` and is a note for review, not a finding.

### SCNP-101 Resolving the current scene and persisting the choice

- **Parent / sub-features:** area 55 as-built web pages. Children SCNP-102 (the switcher and the exit path).
- **What it does:** `/scene` shows one installed scene full viewport. On a device with a remembered choice it opens that scene directly; otherwise it opens a chooser with the installed scenes as thumbnails.
- **Rules and edge cases:**
  1. The page reads the installed scenes from `GET /api/scenes`, which calls `ensureBuiltinScenes()` and then `listScenes()`, so built-in scenes exist on a fresh database and the list is oldest first and excludes soft-deleted rows.
  2. The choice is device-local: the scene id is stored in `localStorage` under `ambient.current-scene`, and the page header records that this persists only until scene-session state lands with the focus-session slice.
  3. Resolution happens in an effect: with no current scene and a non-empty list, the stored id is looked up, and when it is missing or no longer installed the first installed scene is used. A stale id therefore degrades to the first scene instead of an empty screen.
  4. The fallback is not written back, so a device that has never chosen a scene keeps showing the first installed scene without recording a choice, and a pack or scene removal that invalidates the stored id silently moves the user to the first scene.
  5. Selecting a scene from either switcher sets it, writes `ambient.current-scene`, and closes the overlay. Nothing else is stored.
  6. There is no loading and no error branch. While the query is pending, and after a failed query, the page renders the chooser with an empty listbox, so a failed `GET /api/scenes` looks like "no scenes installed" with no message and no retry. `[unverified]` until the failing case is run.
  7. The page is a client component and reads `localStorage` only inside the effect, so the server render is the chooser, not a scene.
  8. The scene document is passed straight from the route row to the screen; the page does not validate or migrate it, so a stored document that no longer matches the core `Scene` schema reaches the screen as is.
- **Data:** `SceneRow { id, name, document: Scene, builtIn }`; `current: Scene | null`; the `ambient.current-scene` string.
- **API and events:** `GET /api/scenes`. No writes from this route except the local storage key.
- **UI:** the chooser branch (`h1` "Choose a scene" and a `SceneSwitcher`) or the immersive branch (`SceneScreen` plus the overlay control).
- **Repo placement:** `apps/web/app/scene/page.tsx` (`ScenePage`, `CURRENT_SCENE_KEY`); `apps/web/src/server/handlers/scenes/route.ts` (`GET`); `@learning-hub/db` `ensureBuiltinScenes`, `listScenes`.
- **Dependencies:** AMB-001, AMB-002, AMB-046, PGS or the focus-session slice for session-scoped scene state (not built).
- **Acceptance:**
  - [ ] A stored id that is still installed opens that scene.
  - [ ] A stored id that is no longer installed falls back to the first installed scene.
  - [ ] A failed scene list is distinguishable from an empty install. (Fails today.)
  - [ ] Selecting a scene survives a reload.
- **Test plan:** component test with a mocked transport for stored, stale and empty ids and for a rejected list request; a manual check that the choice survives a reload and that deleting the chosen scene falls back cleanly.
- **Sources:** repo verified at ada9df66: `apps/web/app/scene/page.tsx` (read in full), `apps/web/src/server/handlers/scenes/route.ts` (`GET`, lines 5 to 9).
- **Baseline:** `[x]` implemented: the route, the resolution and the local persistence ship. `[ ]` for the missing list error state.
- **Arabic and RTL:** the chooser heading and the switch control label are English literals; scene names are rendered as stored and truncated with `truncate`, which follows the box direction.

### SCNP-102 The switcher, the overlay control and the exit path

- **Parent / sub-features:** SCNP-101. Children: none.
- **What it does:** In the immersive branch one floating control opens the scene list over the scene, and the screen's own exit action returns to `/focus`.
- **Rules and edge cases:**
  1. The switcher is the same component in both branches: a `role="listbox"` with the label "Scenes", one `role="option"` button per installed scene, `aria-selected` on the current one, a live thumbnail rendered by `SceneBackgroundView` from the scene's own background, the name, and the count of channels with `on` as "N sounds".
  2. The switcher runs its own `GET /api/scenes` query under the key `['scenes']`, which is the same key the route uses, so the two never issue two requests and one invalidation refreshes both.
  3. In the immersive branch the control is a fixed button labelled "Scenes" at `right-4 top-4` with `z-[60]` and a translucent dark background; it toggles a panel fixed at `inset-x-4 top-16` with `max-w-2xl`, a light and dark surface, blur and shadow.
  4. The control is positioned with the physical `right-4` utility rather than the logical `end-4`, so in a right-to-left interface it stays on the right and can cover the screen's own top-right affordances. `[unverified]` until looked at in a right-to-left layout. The overlay itself is symmetric (`inset-x-4`) and mirrors correctly.
  5. The exit path is `onExit`, which pushes `/focus`; the route never renders its own back link, so the only way out of the immersive branch is the screen's exit control.
  6. The overlay is closed by selecting a scene; it is not closed by Escape, by a click outside, or by the same control being pressed again, which only toggles it (pressing it again does close it, but nothing else does).
  7. The switcher renders nothing when the list is empty, so an empty install in the immersive branch is impossible (the chooser branch is shown instead) and an empty list inside the overlay can only happen after the list fails.
- **Data:** `switching: boolean`; `currentId` passed to the switcher.
- **API and events:** `GET /api/scenes` (shared key `['scenes']`).
- **UI:** the floating "Scenes" button, the overlay panel, `SceneSwitcher` with its listbox and option buttons, and `SceneScreen`'s own exit control.
- **Repo placement:** `apps/web/app/scene/page.tsx` (the control and overlay block, `onExit`); `apps/web/src/components/ambient/SceneSwitcher.tsx`; `apps/web/src/components/ambient/SceneScreen.tsx` (`onExit` prop).
- **Dependencies:** SCNP-101, AMB-001.3, AMB-002, AMB-046.
- **Acceptance:**
  - [ ] The control opens and closes the overlay and selecting a scene closes it.
  - [ ] The list shows installed scenes only, with the current one marked.
  - [ ] The exit action returns to `/focus`.
  - [ ] The control sits on the inline end in a right-to-left interface. (Fails today.)
- **Test plan:** component test for the toggle, the selection and the `aria-selected` state; a visual check in both directions; a manual check that the exit lands on `/focus`.
- **Sources:** repo verified at ada9df66: `apps/web/app/scene/page.tsx` (lines 66 to 86), `apps/web/src/components/ambient/SceneSwitcher.tsx` (read in full), `apps/web/src/components/ambient/SceneScreen.tsx` (props and header, lines 44 to 60).
- **Baseline:** `[x]` implemented: the control, the overlay, the listbox and the exit path ship. `[ ]` for the physical `right-4` placement.
- **Arabic and RTL:** the listbox label and the control label are English literals; the grid mirrors, the thumbnails are direction-neutral, and the sound count uses the plain integer.
