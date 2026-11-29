# 07.400 Design marketplace: the five timer themes and a tree that is rebuilt thirty times

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The themes are the five factory functions in `apps/web/src/lib/three/Timer3DEngine.ts` (356 lines). They are placed by `setTimerTheme` and fed by `setProgress` in `apps/web/src/lib/three/SceneManager.ts`, driven from `apps/web/src/ui/WorldCanvas.tsx` and `apps/web/app/world/page.tsx`. The settings route is `apps/web/src/server/handlers/world/settings/route.ts`. The preview of the same themes is `399-the-item-preview-stage-that-rebuilds-and-leaks.md`, the world load is `398-the-world-page-load-the-ticker-and-a-heartbeat-count-frozen-at-start.md`, and the scene quality tiers are in `396-the-sky-clouds-and-fireflies-of-the-forest-world.md`. Studio contracts (lanes 44 and 45) and the 3D scene contracts in lane 25 are not repeated here. All claims are a reading of the code and nothing was run.

### MKT-40000 A timer theme setting that accepts a theme the person does not own

- **Parent / sub-features:** child of MKT-39900, children MKT-40000.1 (the pick), MKT-40000.2 (the save), MKT-40000.3 (the ownership)
- **What it does:** Sets how the timer theme is chosen and saved.
- **Rules and edge cases:**
  - 1. The page keeps `selectedTheme` and `handleChangeTheme` sets it, tells the canvas to swap the theme and posts `{ timerTheme }` to `/api/world/settings`. The post ends in `.catch(() => {})`, so a failed save is silent and the theme returns to the old one on the next load.
  - 2. The route validates the value against the five names (tree, hourglass, campfire, clockwork, crystal). It does not check that the person owns the matching catalog item (`timer_hourglass` and the others). Whether the page hides the buttons for unowned themes was not read here (unverified), so the check that matters is the one on the route.
  - 3. The catalog ids carry a `timer_` prefix and the setting does not. The preview strips nothing and uses a switch on the full id, and the scene uses a switch on the bare name. Two maps for one list, and a new theme must be added in four places (the enum, the scene switch, the preview switch and the catalog).
  - 4. The default is `tree`. A person who owns nothing gets the tree.
  - 5. The save error shows a small toast, and the theme stays selected for the session.
  - 6. The route refuses a theme the person has not bought, except `tree`.
  - 7. A test posts each theme with and without ownership.
- **Data:** the `timerTheme` setting in the world settings row.
- **API and events:** `POST /api/world/settings`.
- **UI:** the timer category in the world page.
- **Repo placement:** `apps/web/app/world/page.tsx`, `apps/web/src/server/handlers/world/settings/route.ts`.
- **Dependencies:** MKT-39900, MKT-38700.
- **Acceptance:**
  - [ ] A failed save shows a message.
  - [ ] The route checks ownership.
  - [ ] One map links names and catalog ids.
  - [ ] The default stays `tree`.
  - [ ] A test covers an unowned theme.
- **Test plan:** route test (post `crystal` without the item), manual script (go offline, change the theme, reload).
- **Sources:** `apps/web/app/world/page.tsx`, `apps/web/src/server/handlers/world/settings/route.ts`, `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/ItemPreview.ts`.
- **Baseline:** `[x]` the empty catch, the five name enum, the two switches and the `tree` default as read; `[ ]` an ownership check, a toast and one name map. Whether the page hides unowned themes was not read.
- **Arabic and RTL:** The theme labels are translated, and the 3D object does not mirror.

### MKT-40001 A growing tree that is rebuilt on every 3 percent and never disposed

- **Parent / sub-features:** child of MKT-40000, children MKT-40001.1 (the step), MKT-40001.2 (the species), MKT-40001.3 (the cost)
- **What it does:** Sets how the tree timer grows and what it costs.
- **Rules and edge cases:**
  - 1. `setProgress` clamps the value and rebuilds the whole tree when it moved more than 0.03 from the last rebuild. Over a block that is up to 33 rebuilds.
  - 2. A rebuild removes the old tree from the group and builds a new one with `createLowPolyTree`. The old tree's geometry and materials are not disposed, and the returned `dispose` of the timer is an empty function. Each rebuild leaves its meshes in the GPU memory until the context is lost (a reading, not run).
  - 3. The wind sway material sets `onBeforeCompile` for every new material. The program cache key is built from the strength, so the shader program is shared, and the cost is the geometry.
  - 4. The scene calls `createTreeTimer()` with no argument, so the species is always `tree_oak`. A person who owns a pine or a sakura sees an oak grow during the block, though the finished tree planted at the end can be the equipped species (MKT-39800 covers the planting).
  - 5. The first tree is built at 0.05 and the last rebuild is at the last step over 0.03, so the tree may reach 0.97 and never show a full tree before the block ends. A block that ends at 1.0 builds the last tree only if the step is passed.
  - 6. The timer takes the equipped species, and the rebuild frees the old tree through a walk helper.
  - 7. The tree changes shape at 1 percent steps only on a low tier, and the steps are 5 percent on the low tier (a proposal that uses the quality profile of MKT-39601).
- **Data:** none.
- **API and events:** none.
- **UI:** the tree on the pedestal during a block.
- **Repo placement:** `apps/web/src/lib/three/Timer3DEngine.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40000.
- **Acceptance:**
  - [ ] The old tree is freed on every rebuild.
  - [ ] The equipped species grows.
  - [ ] The last step always builds the full tree.
  - [ ] The step follows the quality tier.
  - [ ] A test counts live geometries after a full block.
- **Test plan:** unit (a fake group that records disposals, progress from 0 to 1 in 1 percent steps), manual script (run a block and read the renderer's geometry count).
- **Sources:** `apps/web/src/lib/three/Timer3DEngine.ts`, `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/LowPolyTree.ts`.
- **Baseline:** `[x]` the 0.03 step, the removed but not disposed tree, the empty dispose and the argument-less call as read; `[ ]` a free, a species and a last step rule. The leak is a reading, not run.
- **Arabic and RTL:** None.

### MKT-40002 Hourglass and clockwork: two timers that only look at progress

- **Parent / sub-features:** child of MKT-40000, children MKT-40002.1 (the sand), MKT-40002.2 (the hand), MKT-40002.3 (the end)
- **What it does:** Sets what these two themes show over a block.
- **Rules and edge cases:**
  - 1. The hourglass reads `calculateHourglassProgress` from the core world module: the top sand ratio is `1 - p`, the bottom is `p`, both clamped. The top and bottom sand are scaled uniformly on all three axes, so a half full bulb is a smaller sphere, and not a lower level, and the sand never looks like it settles flat.
  - 2. The stream is visible while progress is below 1 and hidden at 1. The `particleRate` field of the core function is not read by the engine (only the `p >= 1` meaning is repeated by hand).
  - 3. The clockwork sweeping hand turns `-progress * 2 pi` about its z axis, so one full turn is one block, whatever its length. There are no minute marks.
  - 4. The pendulum swings at a fixed speed (4 radians of phase per second, 0.25 radian wide). It does not follow the block, and keeps swinging after the block is complete or paused.
  - 5. A paused block does not stop the visuals, since `update` always runs. The hourglass keeps turning, and the hand holds still because it depends on progress only.
  - 6. At progress 1 each theme shows a finished state: the sand is all below, the stream is gone, and the hand is at the top. No theme plays a completion cue (the crystal turns gold, and the others do not).
  - 7. A block shorter or longer than 25 minutes uses the same scale, so a 90 minute block moves the hand at one quarter the speed, and the movement per minute is not stated to the person.
- **Data:** none.
- **API and events:** none.
- **UI:** the timer on the pedestal.
- **Repo placement:** `apps/web/src/lib/three/Timer3DEngine.ts`, `packages/core/src/world/procedural.ts`.
- **Dependencies:** MKT-40001.
- **Acceptance:**
  - [ ] The sand level falls, and does not only shrink.
  - [ ] `particleRate` is read by the engine.
  - [ ] The pendulum stops when paused.
  - [ ] Each theme has a completion cue.
  - [ ] A test checks the finished state for each theme.
- **Test plan:** unit (the ratios at 0, 0.5 and 1), manual script (pause a block and watch the pendulum).
- **Sources:** `apps/web/src/lib/three/Timer3DEngine.ts`, `packages/core/src/world/procedural.ts`.
- **Baseline:** `[x]` the ratios, the uniform scale, the stream flag, the fixed pendulum phase and the one turn hand as read; `[ ]` a falling level, a pause rule and cues. Whether pause is passed to the scene was not read.
- **Arabic and RTL:** The clock hand turns clockwise in every locale, since a clock is not mirrored.

### MKT-40003 Campfire and crystal: a light per theme and a fire that shrinks at the end

- **Parent / sub-features:** child of MKT-40000, children MKT-40003.1 (the fire), MKT-40003.2 (the crystal), MKT-40003.3 (the lights)
- **What it does:** Sets how these two themes show progress and what they cost.
- **Rules and edge cases:**
  - 1. The campfire sets `intensity = 0.7 + (1 - p) * 0.6`. It starts at 1.3 and falls to 0.7, so the fire shrinks to about half as the block ends. The comment says that the fire "glows warmer" as the timer finishes. A fire that dies as the block finishes may be the wanted look, and the comment and the code disagree.
  - 2. The flicker is a sum of sines driven by a counter that is not random, so two fires look the same. The point light intensity is 2.0 plus the flicker, with a distance of 8.
  - 3. The crystal is blue until progress reaches 0.9 and then gold. It is a switch, and not a blend, and `setProgress` sets four color values on every call, including calls with no change.
  - 4. The campfire and the crystal each add a `PointLight` to the scene. Adding or removing a light changes the number of lights in the standard material shader, so a theme swap can trigger a recompile of every lit material and a short stall. This is a known three.js behavior and the stall was not measured here.
  - 5. A swap between themes at quality tiers with few lights (MKT-39601) has no rule for lights.
  - 6. The two lights have a fixed count and are always created, and a "no lights" theme variant is used on the low tier (a proposal).
  - 7. The crystal's gold at 0.9 is a completion hint 10 percent early. A person who stops at 85 percent sees blue, and the "done" color is not the "done" state.
- **Data:** none.
- **API and events:** none.
- **UI:** the timer on the pedestal.
- **Repo placement:** `apps/web/src/lib/three/Timer3DEngine.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40002, MKT-39601.
- **Acceptance:**
  - [ ] The comment and the fire intensity agree.
  - [ ] The crystal blends its color.
  - [ ] Colors are set only when they change.
  - [ ] A theme swap does not stall a low tier.
  - [ ] A test covers the intensity at 0, 0.5 and 1.
- **Test plan:** unit (the intensity at three points, the color at 0.89 and 0.9), manual script (swap themes ten times on a low end device and note stalls).
- **Sources:** `apps/web/src/lib/three/Timer3DEngine.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the intensity formula, the flicker sines, the 0.9 switch and the two point lights as read; `[ ]` a blend, a change guard and a light plan. The recompile cost is the known three.js behavior, not measured.
- **Arabic and RTL:** None.

### MKT-40004 What happens to a timer when the scene closes or the theme swaps

- **Parent / sub-features:** child of MKT-40003, children MKT-40004.1 (the swap), MKT-40004.2 (the close), MKT-40004.3 (the contract)
- **What it does:** Sets the lifecycle contract of a timer instance.
- **Rules and edge cases:**
  - 1. The interface has `dispose`, and all five factories return `() => {}`. `setTimerTheme` removes the old group, calls `dispose` and drops the reference, which frees nothing. Geometry and material from each swap stay in memory.
  - 2. The scene calls `dispose` of the active timer when it closes (line 636 area). The renderer's disposal is a separate step and does not walk the scene (as read in MKT-39702 for the companion).
  - 3. Each factory builds its geometry and materials in the function body, so a walk helper over the group can free all of them. The helper is the same one that MKT-39901 asks for.
  - 4. The timer's group sits at (0, 0.5, 0) in the scene. The preview places the same group at the origin on its own pedestal, so a shape that is right in one is off by half a unit in the other.
  - 5. The ArenaCanvas has its own `setProgress` through the same manager, and the arena's use of the timer was not read here (unverified).
  - 6. The interface is changed to return a free function that is not empty, and a test fails on any empty dispose.
  - 7. A swap while a block runs keeps the progress. The new timer is built at 0 and gets the next `setProgress` call, which is the next tick, so a swap shows the new theme at the start for up to a second (a reading, not run).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/Timer3DEngine.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40003, MKT-39901.
- **Acceptance:**
  - [ ] No factory returns an empty dispose.
  - [ ] A swap frees the old theme.
  - [ ] A swap keeps the current progress.
  - [ ] The two views frame the group the same way.
  - [ ] A test fails on an empty dispose.
- **Test plan:** unit (call each factory and then `dispose`, count freed geometries), manual script (swap five times mid-block).
- **Sources:** `apps/web/src/lib/three/Timer3DEngine.ts`, `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/ItemPreview.ts`.
- **Baseline:** `[x]` the five empty disposes, the swap code and the position of 0.5 in the scene as read; `[ ]` real disposal, a progress carry and a shared frame. The mid block flash is a reading, not run.
- **Arabic and RTL:** None.
