# 07.401 Design marketplace: the floating island terrain, its heights and a mushroom in the pond

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The terrain is `createLowPolyTerrain` and its helpers in `apps/web/src/lib/three/LowPolyTerrain.ts` (399 lines), added to the scene at `SceneManager.ts` line 177. The decor placement rule (the same island ring, with the pedestal and corridor keep-out zones) is `getDecorPlacement` in `packages/core/src/world/procedural.ts`, and the sky and atmosphere are `396-the-sky-clouds-and-fireflies-of-the-forest-world.md`. The timer on the pedestal is `400-the-five-timer-themes-and-a-tree-that-is-rebuilt-thirty-times.md`. The 3D scene contracts in lane 25 (263) are not repeated. Heights below were read from the numbers in the code and the one mushroom position was computed by running the file's own `seeded` function by hand in a script. No scene was rendered, so every visual claim is marked as a reading.

### MKT-40100 Heights that suggest the pond and the pedestal sit under the grass

- **Parent / sub-features:** child of MKT-40000, children MKT-40100.1 (the grass top), MKT-40100.2 (the props), MKT-40100.3 (the check)
- **What it does:** Sets the vertical layout of the island and what is checked on it.
- **Rules and edge cases:**
  - 1. The grass is a cylinder 1.2 high placed at y 0.2, so its top face sits at 0.8 before any change. The top vertices are then moved up by 0.1 within 4 units of the center, and elsewhere by `sin(0.25x) * cos(0.25z) * 0.8`, a value between minus 0.8 and 0.8. The top surface therefore lies between 0 and 1.6, and 0.9 near the middle.
  - 2. The pedestal is a cylinder 0.4 high at y 0.4, so its top is at 0.6. The water disc is at y 0.28, the sandy rim at 0.22, the lanterns start at 0.3, the boulders are centered at 0.4 and the stepping stones at 0.35.
  - 3. Read as written, the pedestal top (0.6) and the pond water (0.28) are lower than the grass top over most of their area (0.9 at the center, and about 0.92 at the pond center, where the bump term is near 0.12). A reader of the code would expect them to be buried, or to show through only where the bump is low. The grass mesh has no hole for the pond.
  - 4. This may be wrong in the scene: a different render order, a material setting or a scale somewhere else may change the picture. Nothing was rendered here (unverified), and the spec treats the layout as unconfirmed until someone looks.
  - 5. The flowers are at 0.85, the tufts at 0.5 and the mushrooms at 0.32 whatever the grass height below them, so on a crest (up to 1.6) tufts and mushrooms are buried, and in a dip (down to 0) flowers float.
  - 6. A first task is a screenshot of the world from the default camera and from above, saved as a fixture, and the heights are fixed only after that.
  - 7. A prop is placed from a function that returns the grass height at a point, and not from a number in each helper. The same function serves the decor placement.
- **Data:** none.
- **API and events:** none.
- **UI:** the island in the world view.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTerrain.ts`.
- **Dependencies:** MKT-40000.
- **Acceptance:**
  - [ ] A screenshot fixture exists for two cameras.
  - [ ] The pond and the pedestal are visible.
  - [ ] Props follow one height function.
  - [ ] No prop is buried or floating.
  - [ ] A test samples the height at each prop.
- **Test plan:** unit (the height function at each prop position), manual script (view the island from above and from the side, with the grass hidden).
- **Sources:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `apps/web/src/lib/three/SceneManager.ts`, `packages/core/src/world/procedural.ts`.
- **Baseline:** `[x]` the cylinder sizes, the vertex change and the fixed y of each prop as read; `[ ]` any verified picture and a height function. The buried pond is a reading of numbers and nothing was rendered.
- **Implementation status (L3 PR1):** not changed. Needs a screenshot of the world from the default camera and from above, taken on the owner's device, before any height is fixed (rule 6). The sandbox has no GPU.
- **Arabic and RTL:** None. The island does not mirror.

### MKT-40101 A mushroom the file places inside the pond

- **Parent / sub-features:** child of MKT-40100, children MKT-40101.1 (the keep-out), MKT-40101.2 (the boulders), MKT-40101.3 (the order)
- **What it does:** Sets which props avoid the pond and which do not.
- **Rules and edge cases:**
  - 1. The pond is centered at (-10.5, 7.5) with water of radius 4.6 and a rim to 5.4. Flowers and tufts skip a square of plus or minus 5 around that point, and the loop tries three times as many positions as it needs so the count is met.
  - 2. The glowing mushrooms have no such test. Each takes an angle and a radius from `seeded` and is placed there. Running the function by hand for the 9 mushrooms of the high tier gives mushroom number 5 at about (-9.9, 7.9), 0.7 units from the pond center. That mushroom stands in the water (computed, not seen).
  - 3. On the medium tier the count is `floor(9 * 0.6) = 5` and on the low tier it is `floor(9 * 0.4) = 3`, since the floor is `max(0.4, density)`. Mushroom number 5 (the sixth) is created only on the high tier. The medium and low tiers do not show it.
  - 4. The boulders sit on a ring of radius 16 to 19 at ten fixed angles, and they are clear of the pond by calculation of the ring, and the reeds and the dock are placed by hand inside it.
  - 5. The lantern posts at (-3.4, 8.6) and (6.2, -7.4) are fixed numbers. They do not read the keep-out zones of the decor rule (pedestal radius 6, corridor under 2.5 in x), so a decor item can be placed beside or on a lantern (a reading).
  - 6. Every prop uses one shared keep-out function with a list of zones (the pond, the dock, the corridor, the pedestal and the lantern posts), and the mushroom loop tries again like the flowers do.
  - 7. A test places every prop for each tier and fails when one is inside a zone.
- **Data:** none.
- **API and events:** none.
- **UI:** the island.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `packages/core/src/world/procedural.ts`.
- **Dependencies:** MKT-40100.
- **Acceptance:**
  - [ ] No mushroom is in the pond.
  - [ ] One keep-out function serves all props.
  - [ ] Decor avoids the lanterns.
  - [ ] The three tiers show the same layout where they share props.
  - [ ] A test checks each tier.
- **Test plan:** unit (all prop positions against the zone list), manual script (compare the three tiers at the pond).
- **Sources:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `packages/core/src/world/procedural.ts`.
- **Baseline:** `[x]` the square test for flowers and tufts, the absent test for mushrooms and the mushroom 5 position by hand computation as read; `[ ]` a shared zone list and a test. The position was computed, not seen.
- **Arabic and RTL:** None.

### MKT-40102 A quality setting that changes flowers and nothing else

- **Parent / sub-features:** child of MKT-40100, children MKT-40102.1 (the density), MKT-40102.2 (the fixed cost), MKT-40102.3 (the lights)
- **What it does:** Sets what the quality tier controls on the island.
- **Rules and edge cases:**
  - 1. The terrain reads one option, `quality`, and passes it to the flora only. High is a density of 1 (70 flowers, 140 tufts, 9 mushrooms), medium is 0.6 and low is 0.3.
  - 2. Everything else is the same on all tiers: the island with 18 radial and 3 height segments, the grass with 28 and 2, the 10 boulders, the pond, the dock and the reeds (26 instanced). The count of flowers and tufts is the number of instances, and each is drawn in one call per instanced mesh.
  - 3. The two lantern posts each carry a real `PointLight` of intensity 6 with a distance of 9, on every tier. With a campfire or crystal timer (MKT-40003) that is four point lights in the scene, plus the sun and the fill. Every lit material pays per light, so the cost is paid by the low tier as well.
  - 4. The lanterns are the cheapest thing to cut. The low tier replaces the two lights with the lamp glow only (the emissive part is already on the lamp mesh), and keeps the post.
  - 5. The terrain is built once with the quality that the manager has at that time. A later change of quality does not rebuild it, which matches the known fault of the world canvas that the quality prop has no effect (recorded in MKT-39502).
  - 6. The numbers of lights and meshes for each tier are written in the spec, and a test counts them, so a new prop cannot raise the low tier cost by accident.
  - 7. The pond update sets the water color with `setHSL` every frame and moves it by a sine, and the rune ring updates its glow by a sine. Both run on every tier at no cost that matters.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40101, MKT-39502.
- **Acceptance:**
  - [ ] The low tier has no point lights from the lanterns.
  - [ ] A test counts lights and instances per tier.
  - [ ] A quality change rebuilds the terrain.
  - [ ] The counts are in the spec.
  - [ ] Medium shows fewer lights than high only if measured to help.
- **Test plan:** unit (count lights and instances for each tier), manual script on a low end phone (frame time on each tier).
- **Sources:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the density numbers, the unchanged geometry and the two lights on every tier as read; `[ ]` a light plan, a rebuild and a count test. No frame time was measured.
- **Arabic and RTL:** None.

### MKT-40103 Random numbers that come from `Math.sin` and may differ between devices

- **Parent / sub-features:** child of MKT-40100, children MKT-40103.1 (the seed), MKT-40103.2 (the engines), MKT-40103.3 (the rule)
- **What it does:** Sets how the island is made the same for everyone.
- **Rules and edge cases:**
  - 1. `seeded(n)` is `fract(sin(n * 127.1 + 311.7) * 43758.5453)`. The doc comment says "stable per session". The flowers, tufts, mushrooms and reeds all use it, so the same island appears on each reload on one device.
  - 2. A product of the sine and 43758 amplifies any difference in the last digits of `Math.sin`. The language does not fix `Math.sin` to the last digit, and engines may differ. Two devices may therefore place a flower in other spots. How far they differ was not tested (unverified).
  - 3. The decor rule in `procedural.ts` says in its comment that it uses integer arithmetic so that a placement is "stable across JS engines". The terrain does not follow that rule, so a decor item and a flower may overlap on one device and not on another.
  - 4. Screenshots shared between people (the world share feature, lane 26) would show two different flower fields for one island.
  - 5. A tuft is placed at y 0.5, and the number of tries is three times the count, so a high tier with many skipped points could fall short of its count. The placed count is set after the loop (`petals.count = placed`), so a short count is handled.
  - 6. The terrain uses an integer hash (the one in the decor rule) for every random value.
  - 7. A test records the first 20 values of the hash and compares them with a stored list, so a change to it is a visible decision.
- **Data:** none.
- **API and events:** none.
- **UI:** the flowers, the tufts and the mushrooms.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `packages/core/src/world/procedural.ts`.
- **Dependencies:** MKT-40102.
- **Acceptance:**
  - [ ] The terrain uses an integer hash.
  - [ ] A stored list of values is tested.
  - [ ] The decor and the flora share one source.
  - [ ] A shared picture matches on two devices.
  - [ ] The doc comment says what is stable.
- **Test plan:** unit (the hash against a stored list), manual script (open the island on two browsers and compare the flower near the dock).
- **Sources:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `packages/core/src/world/procedural.ts`.
- **Baseline:** `[x]` the sine based `seeded` function, the "stable per session" comment and the integer arithmetic comment in the decor rule as read; `[ ]` an integer hash and a stored list. The engine difference is a reading from the language rules and was not measured.
- **Arabic and RTL:** None.

### MKT-40104 Terrain that has no dispose and a fixed place in the world

- **Parent / sub-features:** child of MKT-40103, children MKT-40104.1 (the return value), MKT-40104.2 (the scene), MKT-40104.3 (the count)
- **What it does:** Sets what the terrain returns and what the scene does when it closes.
- **Rules and edge cases:**
  - 1. `createLowPolyTerrain` returns a group and an update function. It does not return a dispose, unlike the timers. The island, the grass, the pond, the dock and the instanced meshes are freed only when the renderer is.
  - 2. The scene manager keeps the update function and calls it each frame with the elapsed time. It does not keep the terrain handle, so it cannot free it, or replace it for a new quality tier (MKT-40102).
  - 3. The island is the largest mesh in the world, and each rebuild would leak it, so any future rebuild for quality must come with a dispose.
  - 4. The scene also has shadows on from the first frame, and all the terrain parts set `receiveShadow`. The boulders set `castShadow` and the island does not, so the rim of the island shows no shadow on the sky below it (a reading).
  - 5. The number of draw calls from the terrain is not stated anywhere. Instanced flowers and tufts are 3 calls, and each mushroom is two meshes of its own (up to 18), each boulder is a mesh (10), each plank is a mesh (5) and each post is a mesh (2).
  - 6. The terrain returns a handle with `dispose`, and the mushrooms and boulders are instanced so that the count of calls is under 30 for all the terrain.
  - 7. A test counts the meshes of the terrain group and fails over a stated limit.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40103, MKT-39901.
- **Acceptance:**
  - [ ] The terrain has a dispose.
  - [ ] The manager keeps the handle.
  - [ ] Mushrooms and boulders are instanced.
  - [ ] A test limits the mesh count.
  - [ ] The draw call count is written in the spec.
- **Test plan:** unit (count meshes in the group for each tier), manual script (read the renderer's call count in the world view).
- **Sources:** `apps/web/src/lib/three/LowPolyTerrain.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the two-part return value, the kept update function only and the per-prop mesh counts as read; `[ ]` a dispose, instancing and a mesh limit. No call count was read from a renderer.
- **Arabic and RTL:** None.
