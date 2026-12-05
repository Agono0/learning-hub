# 07.397 Design marketplace: eight companions that share one brown coat

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The model builder is `createLowPolyCompanion` in `apps/web/src/lib/three/LowPolyCompanion.ts` (325 lines). It is called by `setCompanion` in `apps/web/src/lib/three/SceneManager.ts` and by the shop preview in `apps/web/src/lib/three/ItemPreview.ts`. The catalog rows are in `packages/core/src/world/catalog.ts` (ids `comp_turtle` to `comp_dragonling`, with `previewProps`), stored by `packages/db/src/migrations/017-companion-decor.ts`. The purchase is MKT-38700 and the equip route is MKT-39000 and are not repeated here. The sky layer is in `396-the-sky-clouds-and-fireflies-of-the-forest-world.md`.

### MKT-39700 Colors in the catalog that the model never receives

- **Parent / sub-features:** child of MKT-38700, children MKT-39700.1 (the options), MKT-39700.2 (the two callers), MKT-39700.3 (the stored props)
- **What it does:** Records that every companion is drawn in the default coat, and sets how a catalog color reaches the model.
- **Rules and edge cases:**
  - 1. The builder takes `bodyColor`, `bellyColor` and `emissive` options and falls back to brown `#8d6e63` and cream `#efebe9` when they are missing.
  - 2. The scene calls it with `{ companionId }` only, and the shop preview calls it with `{ companionId: itemId }` only. No caller passes a color.
  - 3. The catalog gives each companion its own colors in `previewProps` (green for the turtle, orange for the fox, near white for the bunny, rose with a glow for the axolotl, red with an orange glow for the dragonling). A search of `apps` and `packages` found no code that reads `previewProps` outside the repo mapping and the two migrations.
  - 4. So the fox, the cat, the bunny, the owl and the deer share one brown body, and only fixed colors in the builder (the fox ears and tail, the turtle shell, the owl beak, the axolotl fronds, the dragon wings) differ.
  - 5. The axolotl and the dragonling never glow, since the glow needs the `emissive` option, and the soft aura light is never added.
  - 6. The shop shows an item at a price by its name and picture (MKT-38900). A person who buys the 1500 coin dragonling gets a brown capsule with orange wings.
  - 7. The scene and the preview read the catalog row and pass its three color keys through a shared helper, so both show one coat.
- **Data:** `previewProps.bodyColor`, `previewProps.bellyColor`, `previewProps.emissive`.
- **API and events:** the world state returns `previewProps` in each item (repo mapping, `null` when absent).
- **UI:** the world scene and the shop preview.
- **Repo placement:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/lib/three/LowPolyCompanion.ts`.
- **Dependencies:** MKT-38700, MKT-39503.
- **Acceptance:**
  - [ ] Both callers pass the catalog colors.
  - [ ] The turtle is green in the world.
  - [ ] The axolotl and dragonling glow.
  - [ ] The preview and the scene match.
  - [ ] A row with no colors uses the defaults.
- **Test plan:** unit (the helper on each of the eight rows), manual script (equip each companion and compare with the shop picture).
- **Sources:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/ItemPreview.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the options, the defaults, both calls with the id alone and the catalog colors as read; `[ ]` any passing of colors, as a text search of `apps` and `packages` found no reader of `previewProps` (not run on generated code, and no render was made).
- **Arabic and RTL:** None. The scene has no text.

### MKT-39701 An id the table does not know, drawn as a cat with the wrong flags

- **Parent / sub-features:** child of MKT-39700, children MKT-39701.1 (the fallback), MKT-39701.2 (the flags), MKT-39701.3 (the new id)
- **What it does:** Sets what happens for a companion id that has no spec, such as one added to the catalog before the model exists.
- **Rules and edge cases:**
  - 1. The spec lookup falls back to `comp_cat` (walk, scale 0.95, no flying height) when the id is missing.
  - 2. The shape flags (`isBunny`, `isDeer`, `isFox`, `isOwl`, `isAxolotl`, `isDragon`, `isTurtle`) come from the id itself, so an unknown id sets none and gets the plain quadruped rig with the cat's motion.
  - 3. A new companion row in the catalog therefore appears in the shop and the world as a brown cat with no error and no log.
  - 4. The same lookup also takes any id, so `comp_` is not checked here. The preview decides on the prefix before it calls.
  - 5. A missing spec logs one warning with the id, in development builds.
  - 6. A test walks every catalog row with the category `companion` and finds a spec for each, so a new row without a model fails the build.
  - 7. The null id is handled by the caller, which removes the companion and returns.
- **Data:** the table `COMPANION_SPECS` with eight ids.
- **API and events:** none.
- **UI:** the scene and the shop preview.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `packages/core/src/world/catalog.ts`.
- **Dependencies:** MKT-39700, MKT-39104.
- **Acceptance:**
  - [ ] A missing spec warns in development.
  - [ ] Every catalog companion has a spec.
  - [ ] A test fails on a new row with no model.
  - [ ] The null id removes the companion.
  - [ ] The fallback is named in the spec.
- **Test plan:** unit (catalog ids against the spec table), manual script (add a row with a new id in a branch and open the shop).
- **Sources:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `apps/web/src/lib/three/ItemPreview.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the fallback to `comp_cat`, the id based flags and the null handling in `setCompanion`; `[ ]` the warning and the catalog test. MKT-39104 is cited as the catalog change entry of the nearby 391 file and was not re-read in this pass.
- **Arabic and RTL:** None.

### MKT-39702 A companion that never frees most of what it builds

- **Parent / sub-features:** child of MKT-39700, children MKT-39702.1 (the list), MKT-39702.2 (the preview), MKT-39702.3 (the light)
- **What it does:** Sets what `dispose` must free, since the list it walks leaves out some geometry and material.
- **Rules and edge cases:**
  - 1. The builder keeps a list of things to free and starts it with the three shared materials. Each branch adds the geometries it made.
  - 2. The quadruped branch frees the body, head, ear and leg geometry. It does not add the snout, the eye geometry, the antler cones, the tail cone, the turtle shell's material, the fox ear material or the fox tail material.
  - 3. The owl branch leaves out the beak cone and its material and the eye geometry. The axolotl and dragon branches free some fronds and wings and leave out the tail flame mesh geometry and its material.
  - 4. The scene's `setCompanion` calls dispose on each swap. A person who tries the eight companions in a row leaks the left out parts eight times. Each part is small, and the size was not measured.
  - 5. The shop preview builds a companion and returns it without a dispose function in the return value read in this pass, so its parts are never freed through the preview's own cleanup (the preview's remove path was not read to the end, unverified).
  - 6. The aura light of an emissive companion is a point light in the body group. A light that is removed with its group still changes the light count, which makes the materials compile again once. That cost is a spec note and was not measured.
  - 7. A test counts the geometries and materials made and the ones freed, and requires equal numbers.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-39700.
- **Acceptance:**
  - [ ] Every geometry made is freed.
  - [ ] Every material made is freed.
  - [ ] The preview frees its companion.
  - [ ] A test compares counts.
  - [ ] The light cost is stated.
- **Test plan:** unit (spy on `dispose` for each of the eight ids), manual script (swap companions twenty times and read the renderer's memory counts).
- **Sources:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the list contents and the left out parts named above as read; `[ ]` a count test, a preview dispose and any memory measurement.
- **Arabic and RTL:** None.

### MKT-39703 Follow behavior that depends on frame time and on a fixed trail

- **Parent / sub-features:** child of MKT-39700, children MKT-39703.1 (the trail), MKT-39703.2 (the lerp), MKT-39703.3 (the styles)
- **What it does:** Sets how the companion follows the scholar and how each style moves.
- **Rules and edge cases:**
  - 1. The target is 1.7 units behind the scholar and 0.7 to the left, rotated by the scholar's heading. The companion starts at (2.2, 0, 2.2) and so slides in from the corner on the first frames.
  - 2. The follow speed is 3.4 while the scholar moves and 1.2 while they stand, as a lerp amount of speed times the frame time, capped at 1. The scene caps the frame time at 0.1 second, so a long pause does not teleport it.
  - 3. Facing uses the wrapped angle difference and turns at 6 times the frame time. It only turns when the gap to the target is above 0.05 units, so a standing companion keeps its last facing and does not look at the scholar, though the comment says it does.
  - 4. Fliers and swimmers hold a height from the table (1.6 owl, 2.0 dragonling, 1.1 axolotl) with a gentle bob. The bunny hops by the absolute value of a sine. The walkers lift a little and swing legs only while the scholar moves.
  - 5. There is no ground or obstacle check. The companion follows in a straight line through trees and decor, and stands at height 0 whatever the terrain is.
  - 6. The wing flap, tail wag and ear sway have fixed rates and no reduced motion rule (MKT-39603 covers the scene).
  - 7. A test steps the update with a moving and a standing leader and checks the distance and the facing.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the scene.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCompanion.ts`.
- **Dependencies:** MKT-39700, MKT-39603.
- **Acceptance:**
  - [ ] The first frames start near the scholar.
  - [ ] A standing companion faces the scholar, or the comment is fixed.
  - [ ] Height follows the ground, or the spec says it does not.
  - [ ] A long frame does not teleport.
  - [ ] A test covers moving and standing.
- **Test plan:** unit (a leader that moves in a circle), manual script (walk through a tree).
- **Sources:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the trail numbers, the two follow speeds, the facing gate at 0.05 and the lack of any ground or obstacle check as read; `[ ]` facing the scholar when standing, ground height and a test.
- **Arabic and RTL:** None.

### MKT-39704 Limits of the companion models

- **Parent / sub-features:** child of MKT-39703, children MKT-39704.1 (scope), MKT-39704.2 (the budget), MKT-39704.3 (the pets)
- **What it does:** Holds the limits of what the companion code does and claims.
- **Rules and edge cases:**
  - 1. A companion is decoration. It has no stats, no mood, no hunger and no link to the timer or the review streak.
  - 2. The companion is chosen from the equipped item in the avatar state (MKT-39000 covers the route), and the builder has no way to hold two at once.
  - 3. The shapes are built from a small number of primitives with 4 to 7 sides each, so the cost is low and a quality tier does not change them.
  - 4. No name, tap response or sound belongs to a companion in this file.
  - 5. A person cannot tint a companion. If tinting is wanted it is a new item kind with its own price (MKT-38700 for the category rule).
  - 6. The numbers in this file are from the code at the pinned commit.
  - 7. No claim is made about how the companions look on screen, since no render was made.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCompanion.ts`.
- **Dependencies:** MKT-39703.
- **Acceptance:**
  - [ ] The scope is stated as decoration.
  - [ ] One companion at a time.
  - [ ] Tinting is a new item kind.
  - [ ] No claim about looks without a render.
  - [ ] Numbers match the code.
- **Test plan:** manual script (equip each of the eight and take a picture of each), review (read this file against the code).
- **Sources:** `apps/web/src/lib/three/LowPolyCompanion.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` no stat, mood or timer link in the file, a single companion field in the scene manager and the primitive sizes as read; `[ ]` a render of any companion.
- **Arabic and RTL:** None.
