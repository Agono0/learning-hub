# 08.06 Ambient focus: offline, battery, performance and accessibility

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/ambient-budget.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/public/sw.js` (service worker), `apps/web/src/lib/gsap.ts` (animation helpers), `apps/web/app/globals.css` (motion and token rules) and `packages/core/src/focus-lock/battery.ts` (battery handling exists for Max Focus). Entries below are our design unless a Sources line says otherwise.

## Offline and resources

### AMB-600 Scenes that work with no connection

- **Parent / sub-features:** child of AMB-001, children AMB-600.1 (asset cache), AMB-600.2 (generated fallback), AMB-600.3 (offline indicator)
- **What it does:** A scene opens and plays offline when its background and sounds are local or generated, and degrades to a generated background and synthesized sound when an asset is missing.
- **Rules and edge cases:**
  - 1. Bundled backgrounds and all synthesized sounds work offline by definition; user images and video are cached on first use if the user keeps the scene.
  - 2. A missing cached image is replaced by a gradient derived from the scene accent, with no error dialog.
  - 3. A missing sample pack channel is replaced by its synthesized equivalent and the channel row says "synthesized while offline".
  - 4. Online scenes (AMB-011) and music embeds show a static placeholder offline and never retry in a loop.
  - 5. The scene header shows an offline chip while any resource is missing.
  - 6. The cache is capped at 200 MB and evicts least recently used scene assets first.
  - 7. Opening a scene offline never blocks on a network call before first paint.
- **Data:** cache manifest `scene_assets(scene_id, hash, bytes, last_used_at)` local only.
- **API and events:** none.
- **UI:** offline chip with a details sheet listing what was substituted.
- **Repo placement:** `apps/web/src/lib/scene-cache.ts` (new), worker rules in `apps/web/public/sw.js`, core `packages/core/src/ambient/fallbacks.ts` (new).
- **Dependencies:** AMB-001, AMB-010, AMB-102.
- **Acceptance:**
  - [ ] A generated scene always opens offline.
  - [ ] Missing assets degrade without dialogs.
  - [ ] No retry loops for online scenes.
  - [ ] Cache eviction respects the cap.
- **Test plan:** unit (fallback resolution), UI (offline open of four scene types), manual script (evict a cached image and reopen).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/fallbacks.ts` plans every offline substitution (a gradient for a missing image, the synthesized channel with its note, a static placeholder for an online scene, never a retry) and the 200 MB least-recently-used eviction; the cache itself and the service worker rules are not built.
- **Arabic and RTL:** The offline chip and substitution sheet are translated; file names and hashes stay LTR.

### AMB-601 Battery, thermal and background behavior

- **Parent / sub-features:** child of AMB-002, children AMB-601.1 (battery saver), AMB-601.2 (thermal), AMB-601.3 (background rules)
- **What it does:** The immersive screen reduces work when the battery is low, the device is warm, or the tab is hidden, and says so once rather than silently changing the experience.
- **Rules and edge cases:**
  - 1. Below 20 percent battery the scene stops particle overlays and caps animation at 15 fps; below 10 percent it shows the static poster only.
  - 2. When the battery API is unavailable the app uses a low power heuristic (hidden tab plus reduced motion) and never claims a battery level it cannot read.
  - 3. Thermal pressure reported by the platform lowers the frame cap in the same steps as battery saver.
  - 4. A hidden tab pauses all animation and audio unless background audio is enabled for the scene, and pauses the visual render loop entirely.
  - 5. Each reduction shows a one time chip explaining what changed and how to restore it.
  - 6. The user can pin full quality for a session; the pin expires when the session ends.
  - 7. Battery state is never sent anywhere and is not stored beyond the session.
- **Data:** none persisted.
- **API and events:** client events `ambient.quality.reduced`, `ambient.quality.pinned`.
- **UI:** a quality chip with the reason and a Restore action.
- **Repo placement:** `apps/web/src/lib/ambient-quality.ts` (new), integration with existing `packages/core/src/focus-lock/battery.ts`.
- **Dependencies:** AMB-002, AMB-013.
- **Acceptance:**
  - [ ] Reduction steps match the stated thresholds.
  - [ ] No battery claim without a readable level.
  - [ ] Hidden tabs stop the render loop.
  - [ ] Pin expires with the session.
- **Test plan:** unit (quality ladder), UI (simulated battery and thermal states), manual script (leave the tab hidden for 10 minutes).
- **Sources:** our design; existing battery module in `packages/core/src/focus-lock/battery.ts`.
- **Baseline:** `[x]` `packages/core/src/focus-lock/battery.ts` handles Max Focus battery gating, and `packages/core/src/ambient/quality.ts` holds the immersive screen's ladder: no particles and a 15 fps cap below 20 percent, the poster below 10, thermal pressure treated the same way, a hidden tab stopping the render loop, a pin that expires with the session and no battery claim when the level cannot be read. The screen's wiring is not built.
- **Arabic and RTL:** The quality chip and reasons are translated; the chip sits on the reading side.

### AMB-602 Frame budget for overlays and generated backgrounds

- **Parent / sub-features:** child of AMB-013, children AMB-602.1 (caps), AMB-602.2 (measurement), AMB-602.3 (fallback)
- **What it does:** Particle overlays and generated backgrounds run inside a stated budget on a mid range phone, with measured caps that adjust automatically and a static fallback when the device cannot keep up.
- **Rules and edge cases:**
  - 1. Overlays cap at 30 fps and 800 particles on desktop, 15 fps and 300 particles on phones.
  - 2. Particle count scales with viewport area and is halved when the measured frame time exceeds 22 ms for 2 seconds.
  - 3. Generated backgrounds cap at 30 fps and are drawn off the main thread where the platform allows.
  - 4. Two animated layers never run at once above 20 percent of the screen; the overlay wins and the background becomes static.
  - 5. After three downgrades in one session the app switches to the static poster and stops measuring.
  - 6. Reduced motion replaces overlays with a static texture at low opacity.
  - 7. Frame time is measured locally and never uploaded.
- **Data:** none persisted.
- **API and events:** client events `ambient.perf.downgrade`.
- **UI:** no visible control beyond the quality chip; the details sheet lists the current caps.
- **Repo placement:** `apps/web/src/lib/particles.ts` (new), `packages/core/src/ambient/budget.ts` (new), test `packages/core/tests/ambient-budget.test.ts` (new).
- **Dependencies:** AMB-013, AMB-601.
- **Acceptance:**
  - [ ] Caps differ by device class and are enforced.
  - [ ] Downgrade needs sustained slow frames.
  - [ ] Static fallback after three downgrades.
  - [ ] No measurement data leaves the device.
- **Test plan:** unit (downgrade state machine), performance (overlay on a mid range phone), visual (static fallback).
- **Sources:** our design.
- **Baseline:** `[~]` partly built 2026-12-01. `packages/core/src/ambient/budget.ts` has the rules: `CAPS` (desktop 30 fps and 800 particles, phone 15 fps and 300) with `particleBudget` scaling the count by viewport area against `REFERENCE_VIEWPORT` and halving it per downgrade, `observeFrame` (a frame over 22 ms starts a run, the run has to last two seconds to earn one downgrade, a fast frame clears it), the static poster after three downgrades with `measuring` off and `overlayFps` and `backgroundFps` at zero, `backgroundFps` capped at 30 on every device, `layerDecision` (two animated layers above a fifth of the screen make the background static and let the overlay win, and reduced motion makes both static at `REDUCED_MOTION_OPACITY`), and `summariseBudget` for the details sheet. Frame times are measured locally and nothing here returns anything to send. Tests: `packages/core/tests/ambient-budget.test.ts`. What is still open: `apps/web/src/lib/particles.ts`, the `ambient.perf.downgrade` event, the quality chip and details sheet, and drawing backgrounds off the main thread.
- **Arabic and RTL:** Overlays are direction neutral; the details sheet is translated.

### AMB-603 Storage limits for scenes and packs

- **Parent / sub-features:** child of AMB-001, children AMB-603.1 (caps), AMB-603.2 (cleanup), AMB-603.3 (report)
- **What it does:** Scene assets, sample packs and recordings have explicit caps, a storage screen showing usage per category, and a cleanup action that never removes the active scene's assets.
- **Rules and edge cases:**
  - 1. Caps: 200 MB scene assets, 500 MB sample packs, 2 GB of local recordings where recording exists.
  - 2. Reaching a cap blocks new downloads with a message naming the category and the largest removable items.
  - 3. Cleanup removes least recently used assets first and never removes assets of the active scene or a scene pinned by the user.
  - 4. The storage screen lists categories with sizes and a per item breakdown sorted by size.
  - 5. Removing a pack or a scene asset is immediate and cannot be undone; the confirmation says so.
  - 6. Usage numbers come from the storage estimate API where available and from the manifest otherwise, and say which.
  - 7. A scene pinned for offline is exempt from automatic cleanup until unpinned.
- **Data:** local manifest from AMB-600 plus pack records from AMB-102.
- **API and events:** none.
- **UI:** Settings, Storage with category rows, sizes and a Clean up action.
- **Repo placement:** `apps/web/app/settings/storage/page.tsx` (new), `apps/web/src/lib/storage-report.ts` (new).
- **Dependencies:** AMB-600, AMB-102.
- **Acceptance:**
  - [ ] Caps are enforced before download.
  - [ ] Active and pinned scenes are never evicted.
  - [ ] Usage source is stated.
  - [ ] Removal confirmation is explicit.
- **Test plan:** unit (eviction order), UI (storage screen), manual script (fill the cap and try a download).
- **Sources:** our design.
- **Baseline:** `[~]` the caps and cleanup rules are built in
  `packages/core/src/ambient/storage-budget.ts`, the screen is not. Built there: `STORAGE_CAPS`
  (200 MB scene assets, 500 MB packs, 2 GB recordings), `storageUsage` per category,
  `canDownload` refusing at the cap with the category and the three largest removable items,
  `cleanupPlan` removing least recently used first and never the active scene or a pinned one, and
  a `UsageSource` of `storage-estimate` or `manifest` so the screen can say which it used. Tests:
  `packages/core/tests/ambient-storage-budget.test.ts`. Open: the Settings storage page, the
  cleanup confirmation, and reading the storage estimate API.
- **Arabic and RTL:** Sizes use locale number formatting with units; the screen mirrors and category names are translated.

## Accessibility and sensory control

### AMB-700 Screen reader and non visual use of the immersive screen

- **Parent / sub-features:** child of AMB-060, children AMB-700.1 (structure), AMB-700.2 (announcements), AMB-700.3 (quiet mode)
- **What it does:** A blind or low vision user can start, pause and finish a session, know the remaining time and the current task, and use the mixer without seeing the scene.
- **Rules and edge cases:**
  - 1. The immersive route exposes a landmark structure: timer, task, mixer, scene controls, in that order.
  - 2. Remaining time is announced on request and at fixed intervals the user chooses (off, 5 minutes, 1 minute, both).
  - 3. Every scene control has a text label and a state; no control relies on an icon alone.
  - 4. Backgrounds and overlays are hidden from assistive technology and never announced.
  - 5. A "quiet scene" mode disables decorative motion and reduces announcements to timer events only.
  - 6. The mixer is operable with arrow keys and announces volume as a percentage in steps of 5.
  - 7. Starting a session announces the scene name and the block length once.
- **Data:** `user_prefs.announce_interval`.
- **API and events:** none.
- **UI:** a quiet scene toggle in sensory settings and a labelled control set.
- **Repo placement:** `apps/web/app/focus/page.tsx` (extended), `apps/web/src/components/ambient/SceneControls.tsx` (new).
- **Dependencies:** AMB-002, AMB-060, DSG-300.
- **Acceptance:**
  - [ ] Full session possible with a screen reader.
  - [ ] Announcement intervals match the setting.
  - [ ] Decorative layers are silent.
  - [ ] Mixer is keyboard operable with percentage announcements.
- **Test plan:** screen reader walk on two platforms, UI (keyboard mixer), accessibility audit.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/screen-reader.ts` holds the four landmarks in order, the user's announcement intervals, the hidden decorative layers, labelled controls with a state, five percent volume announcements and the start announcement; the route and the components are not built.
- **Arabic and RTL:** Announcements are translated and use locale digits; scene names read in their own direction.

### AMB-701 Shortcuts and discoverability in focus mode

- **Parent / sub-features:** child of AMB-002, children AMB-701.1 (map), AMB-701.2 (help), AMB-701.3 (conflicts)
- **What it does:** Focus mode has a small, documented shortcut set that never conflicts with browser or operating system shortcuts, and a help sheet listing every key.
- **Rules and edge cases:**
  - 1. Keys: Space pause, M mute, F fullscreen, N next block, S skip break, ? help, Esc exit fullscreen.
  - 2. No shortcut uses a browser reserved combination; the app checks against a list and refuses to bind a conflict.
  - 3. Shortcuts are disabled while a text field has focus, except Esc.
  - 4. The help sheet opens with `?` and lists every binding with its action, grouped by area.
  - 5. Users can rebind a shortcut; overrides are stored per device and shown with a reset action.
  - 6. A rebind that duplicates an existing binding is rejected with the conflicting action named.
  - 7. The first visit to focus mode shows a one line hint that `?` opens help, once per account.
- **Data:** `shortcut_overrides` in local storage, using the existing pattern in `apps/web/src/lib/shortcut-overrides.ts`.
- **API and events:** none.
- **UI:** help sheet with a search field and a rebind control per row.
- **Repo placement:** `apps/web/src/components/ambient/ShortcutHelp.tsx` (new), `apps/web/src/lib/shortcut-overrides.ts` (extended).
- **Dependencies:** AMB-002.
- **Acceptance:**
  - [ ] No browser reserved key is bound.
  - [ ] Shortcuts pause in text fields.
  - [ ] Duplicate rebinds are rejected.
  - [ ] Help lists every binding.
- **Test plan:** unit (conflict detection), UI (rebind and reset), manual script on three browsers.
- **Sources:** our design; existing shortcut override helper.
- **Baseline:** `[x]` shortcut overrides exist as a helper, and `packages/core/src/ambient/shortcuts.ts` holds the focus mode map, the reserved-combination refusal, the text field rule, the help sheet and the duplicate rebind rejection; the help component and the wiring into focus mode are not built.
- **Arabic and RTL:** The help sheet is translated and mirrors; key names stay as printed on the keyboard.

### AMB-702 Sensory safety settings and limits

- **Parent / sub-features:** child of AMB-060, children AMB-702.1 (flash limit), AMB-702.2 (motion), AMB-702.3 (sound)
- **What it does:** One settings page controls motion, flashing, brightness, volume and announcement levels, with hard limits that no scene or shared design can exceed.
- **Rules and edge cases:**
  - 1. No animation flashes more than three times per second; a test checks every generated animation and every overlay.
  - 2. Parallax and large area movement are off unless the user turns them on, and off always under reduced motion.
  - 3. Default volume is 0.5 and never starts above 0.7; audio starts only after a gesture.
  - 4. A shared scene cannot set a volume above the user's cap or enable motion the user disabled; its settings are clamped and the clamp is noted.
  - 5. Brightness control applies a dimming layer only inside the app and never changes system brightness.
  - 6. Settings are per device because they depend on the screen and the room.
  - 7. A reset to defaults restores all sensory settings in one action with a confirmation.
- **Data:** local `sensory_prefs { motion, flashSafe, brightness, volumeCap, announce }`.
- **API and events:** none.
- **UI:** Settings, Sensory, with sliders and switches and a live preview strip.
- **Repo placement:** `apps/web/app/settings/sensory/page.tsx` (new), `packages/core/src/ambient/sensory.ts` (new).
- **Dependencies:** AMB-060, AMB-106, MKT-106.
- **Acceptance:**
  - [ ] Flash test covers every animation and overlay.
  - [ ] Shared scenes are clamped to user limits.
  - [ ] Volume never starts above the cap.
  - [ ] Settings stay per device.
- **Test plan:** unit (clamping), visual (flash test capture), UI (reset flow).
- **Sources:** our design; WCAG flashing threshold as the external rule.
- **Baseline:** `[x]` `packages/core/src/ambient/sensory.ts` holds the flash, motion, parallax, volume and brightness limits, the clamp-and-note rule for shared scenes and the confirmed reset; the settings page is not built.
- **Arabic and RTL:** The page is translated, the preview strip mirrors, and labels are short enough for Arabic without truncation.
