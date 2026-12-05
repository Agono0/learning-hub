# 07.402 Design marketplace: the planted forest and its four stages that draw as two

**Status:** reachable - `apps/web/src/lib/three/LowPolyTree.ts` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The tree model is `createLowPolyTree` in `apps/web/src/lib/three/LowPolyTree.ts` (219 lines). The forest is `setPlantedPlots` in `apps/web/src/lib/three/SceneManager.ts` (line 331), fed from `apps/web/src/ui/WorldCanvas.tsx`. The growth curve is `calculateTreeGrowth` in `packages/core/src/world/procedural.ts`. The plot rows are in `packages/db/src/repos/world.ts` and `apps/web/src/server/handlers/world/plots/route.ts`. The same tree as a timer is `400-the-five-timer-themes-and-a-tree-that-is-rebuilt-thirty-times.md`, the planting call is MKT-39800 in `398-the-world-page-load-the-ticker-and-a-heartbeat-count-frozen-at-start.md`, and the island is `401-the-floating-island-terrain-its-heights-and-a-mushroom-in-the-pond.md`. The companion model (397) and the wind clock (396) are not repeated. All claims are a reading of the code and nothing was run.

### MKT-40200 Four plot stages that the scene draws as two

- **Parent / sub-features:** child of MKT-40100, children MKT-40200.1 (the map), MKT-40200.2 (the withered), MKT-40200.3 (the growing)
- **What it does:** Sets how a stored plot stage becomes a drawn tree.
- **Rules and edge cases:**
  - 1. A plot row has one of four stages: `sapling`, `growing`, `mature` and `withered`. The plots route accepts all four and defaults to `mature`.
  - 2. `setPlantedPlots` draws a tree with a growth of 0.3 when the stage is `sapling` and 1.0 for every other value. `growing` is drawn as a full tree, and `withered` is drawn as a full, healthy tree.
  - 3. The world therefore has no look for a withered tree. The stage exists in the table, the schema and the route, and no screen shows it. A person whose tree withers (the reason is a design question for the planting rules, outside this file) sees no change in the forest.
  - 4. The growth curve has three bands (below 0.2 a seedling, up to 0.7 a young tree, then full bloom). `growing` has no value of its own, so a half grown tree cannot be shown, though the curve supports it.
  - 5. A sapling at 0.3 sits in the second band, at scale 0.48. It is not a seedling (below 0.2).
  - 6. `growing` draws at 0.6 and `withered` draws with a grey brown tint and a lower canopy (a proposal for the look, a design choice for the person who owns the art).
  - 7. A test draws one plot of each stage and expects four different bounding boxes or colors.
- **Data:** the `growthStage` column of the plot row (exists).
- **API and events:** `POST /api/world/plots`.
- **UI:** the forest.
- **Repo placement:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/LowPolyTree.ts`.
- **Dependencies:** MKT-40100, MKT-39800.
- **Acceptance:**
  - [ ] Each of the four stages has its own look.
  - [ ] `growing` shows a half grown tree.
  - [ ] `withered` is visibly withered.
  - [ ] An unknown stage falls back to mature and is logged.
  - [ ] A test compares four stages.
- **Test plan:** unit (the growth value of each stage), manual script (post a plot of each stage and look at the forest).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `packages/core/src/world/procedural.ts`, `apps/web/src/server/handlers/world/plots/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the four stages in the route, the two way ternary in the scene and the three band curve as read; `[ ]` looks for growing and withered. Nothing was rendered.
- **Arabic and RTL:** None.

### MKT-40201 A forest rebuilt from nothing on every change and never freed

- **Parent / sub-features:** child of MKT-40200, children MKT-40201.1 (the call), MKT-40201.2 (the cost), MKT-40201.3 (the free)
- **What it does:** Sets how the forest is refreshed.
- **Rules and edge cases:**
  - 1. A change of the `plantedPlots` prop runs an effect that calls `setPlantedPlots` with the whole list. The function removes every child of the group and then builds one new tree per plot.
  - 2. The removal drops the tree from the group and nothing else. The trunk and canopy geometry and the materials of each old tree are not disposed.
  - 3. Each tree builds its own trunk geometry, trunk material and foliage material (and cones or strands where the species has them). Only the canopy clusters share one geometry within a tree. Two oaks share nothing. A forest of 60 trees has hundreds of geometries and 120 materials.
  - 4. Planting one tree replaces the list, so the whole forest is rebuilt, and the old one stays in the GPU memory. Over a long session of many blocks the loss grows with each plant (a reading, not measured).
  - 5. The materials set `onBeforeCompile` and a shared program key (`wind-` and the strength), so they share one program, which keeps the compile cost low. The geometry and the per tree material objects are the cost.
  - 6. The forest keeps one map from plot id to tree and changes only the plots that changed, and the geometry and the materials of a species are made once and shared.
  - 7. The forest has a limit on the number of drawn trees (a proposal, for example the newest 80), and the rest appear as a count on the page.
- **Data:** none.
- **API and events:** none.
- **UI:** the forest.
- **Repo placement:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/LowPolyTree.ts`.
- **Dependencies:** MKT-40200, MKT-39901.
- **Acceptance:**
  - [ ] Planting one tree builds one tree.
  - [ ] Removed trees are freed.
  - [ ] Species share geometry and materials.
  - [ ] The forest has a drawn limit.
  - [ ] A test counts geometries after ten plants.
- **Test plan:** unit (a fake group, plant ten times, count live geometries), manual script (plant ten trees and read the renderer info).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/LowPolyTree.ts`, `apps/web/src/ui/WorldCanvas.tsx`.
- **Baseline:** `[x]` the remove-all and rebuild-all loop, the per tree geometry and materials and the shared program key as read; `[ ]` a diff, a share and a limit. The leak and the cost are readings, not measured.
- **Arabic and RTL:** None.

### MKT-40202 A growth tint and a color option that nothing uses

- **Parent / sub-features:** child of MKT-40200, children MKT-40202.1 (the tint), MKT-40202.2 (the option), MKT-40202.3 (the scale)
- **What it does:** Sets which tree options have an effect.
- **Rules and edge cases:**
  - 1. `calculateTreeGrowth` returns four numbers: `scale`, `foliageScale`, `trunkHeight` and `colorMultiplier` (0.7 to 1.0). The tree code reads the first three. A search of the web app and the core package found no reader of `colorMultiplier` outside the function that makes it, so young trees are not darker or paler.
  - 2. `customFoliageColor` is an option of `createLowPolyTree` that is parsed with `parseHexColor` and a fallback. A search found no caller that passes it, so a person cannot pick a tint, and a catalog item with a color is not wired in.
  - 3. The size is applied twice. The trunk radius is multiplied by `growth.scale`, the canopy by `foliageScale`, and the whole group is then scaled by `growth.scale` again. The radius therefore follows the square of the scale (at 0.4 it is 0.16), while the height follows the scale times the trunk height factor. A young trunk is thin compared with a mature one by more than the curve intends (a reading of the formulas).
  - 4. The willow strands hang from `trunkHeight + 0.2` and reach down by half their own length, 1.3 times `fScale`. The comment says they brush the ground. At full size the tips are about 2.3 units above the base before the group scale, so they do not reach it (a reading, not seen).
  - 5. A species name that is not in the switch (a typo or a new catalog item with no case) gets the oak, with no message.
  - 6. A young tree takes the tint of `colorMultiplier`, or the field is deleted from the curve.
  - 7. The one scale is applied once and the trunk radius is set from a stated ratio.
- **Data:** none.
- **API and events:** none.
- **UI:** the trees.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTree.ts`, `packages/core/src/world/procedural.ts`.
- **Dependencies:** MKT-40201.
- **Acceptance:**
  - [ ] `colorMultiplier` has a reader or is removed.
  - [ ] `customFoliageColor` has a caller or is removed.
  - [ ] Scale is applied once.
  - [ ] The willow strands reach the ground, or the comment changes.
  - [ ] A test lists the species handled in the switch.
- **Test plan:** unit (bounding boxes at four growth values), manual script (view each species at 0.1, 0.5 and 1.0).
- **Sources:** `apps/web/src/lib/three/LowPolyTree.ts`, `packages/core/src/world/procedural.ts`.
- **Baseline:** `[x]` the unread `colorMultiplier`, the uncalled option, the double scale and the willow numbers as read, with the two searches described above; `[ ]` fixes. Nothing was rendered.
- **Arabic and RTL:** None.

### MKT-40203 Eight species in the switch and what each one costs

- **Parent / sub-features:** child of MKT-40200, children MKT-40203.1 (the species), MKT-40203.2 (the glow), MKT-40203.3 (the meshes)
- **What it does:** Records what each species is made of.
- **Rules and edge cases:**
  - 1. The species are oak (the default), pine, birch, sakura, golden maple, willow, crystal and biomushroom, each with a trunk color and a canopy color from the switch. The catalog has the same eight ids.
  - 2. Pine and crystal share one shape (four stacked cones with 7 sides), and differ by color and glow. Oak, birch, sakura, maple and willow share the cluster canopy: 5 clusters, with 3 for birch and 6 for sakura.
  - 3. Birch is the only species with its own trunk size (3.8 high and 0.25 wide). All others use 2.6 and 0.45.
  - 4. Crystal and biomushroom are glowing species: a lower roughness, an emissive color and a weaker sway (0.015 against 0.055). Sakura has a small emissive value of 0.12.
  - 5. The mesh count of one full tree is 4 for birch, 6 for oak and maple and 7 for sakura (a trunk and 3, 5 or 6 clusters), 5 for pine and crystal (a trunk and 4 cones), 4 for biomushroom (a trunk, a cap, the gills and a ring), and 13 for the willow (a trunk, 5 clusters and 7 strands). The forest cost follows the species mix, and the preview and the timer use the same builder.
  - 6. The count of meshes and materials per species is written in the spec, and a test fails when a species goes over 14.
  - 7. A new species is added in three places: the switch, the catalog and the preview height, and a test checks all three agree.
- **Data:** none.
- **API and events:** none.
- **UI:** the trees, the preview and the timer.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTree.ts`, `packages/core/src/world/catalog.ts`.
- **Dependencies:** MKT-40202.
- **Acceptance:**
  - [ ] The counts per species are in the spec.
  - [ ] A test limits the meshes per tree.
  - [ ] The three lists agree.
  - [ ] An unknown species is reported.
  - [ ] Crystal and pine are distinct in silhouette, or the spec says they are not.
- **Test plan:** unit (build each species and count meshes and materials), manual script (view all eight side by side).
- **Sources:** `apps/web/src/lib/three/LowPolyTree.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the eight cases, the shared shapes, the trunk sizes and the glow values as read, with mesh counts added up by hand; `[ ]` a count test and a three list check. Nothing was built or run.
- **Arabic and RTL:** The species names in the catalog are translated. The model does not mirror.

### MKT-40204 Plot positions and the places a tree can stand

- **Parent / sub-features:** child of MKT-40203, children MKT-40204.1 (the position), MKT-40204.2 (the keep out), MKT-40204.3 (the height)
- **What it does:** Sets where a planted tree is drawn.
- **Rules and edge cases:**
  - 1. A tree is drawn at the stored `posX` and `posZ`, at the fixed height 0.3. The plot row defaults both to 0 when the caller sends none, which is the middle of the island, on the study pedestal.
  - 2. The scene does not test the position against the pond, the dock, the pedestal, the stepping stones or the lanterns (the lists of MKT-40101). A tree can stand in the pond or on the pedestal.
  - 3. Which code chooses the position at planting time was not read here (unverified). The world page and the plots route are the two places that may choose it, and MKT-39800 records the planting call.
  - 4. The height 0.3 is the same fixed number as the props of MKT-40100, so a tree on a hill (grass up to 1.6) may be sunk, and in a dip (down to 0) may float.
  - 5. Two plots at the same position are drawn on top of each other. The table has no unique index on the position (not read, unverified).
  - 6. The planting step picks a free spot from a list of allowed zones and the table refuses two plots within a minimum distance.
  - 7. A test plants 60 trees and expects no overlap and no tree in a keep-out zone.
- **Data:** `posX`, `posZ` on the plot row.
- **API and events:** `POST /api/world/plots`.
- **UI:** the forest.
- **Repo placement:** `apps/web/src/server/handlers/world/plots/route.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40203, MKT-40101.
- **Acceptance:**
  - [ ] No tree is drawn in a keep-out zone.
  - [ ] Two trees keep a minimum distance.
  - [ ] A missing position is chosen by the server.
  - [ ] The ground height decides the tree height.
  - [ ] A test plants 60 trees.
- **Test plan:** route test (two plots at one point), manual script (plant ten trees and look for overlaps).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/server/handlers/world/plots/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the stored position, the fixed height 0.3, the default of 0 and the absent zone test in the scene as read; `[ ]` zones, a distance rule and a ground height. How the position is chosen at planting was not read.
- **Arabic and RTL:** None.
