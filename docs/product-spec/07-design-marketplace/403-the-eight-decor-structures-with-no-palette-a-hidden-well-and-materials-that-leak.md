# 07.403 Design marketplace: the eight decor structures, with no palette, a hidden well and materials that leak

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The builder is `createLowPolyDecor` in `apps/web/src/lib/three/LowPolyDecor.ts` (274 lines). It has two callers: `SceneManager.setUnlockedDecor` (line 316) and `ItemPreview.ts` (line 103). The catalog rows are in `packages/core/src/world/catalog.ts` (lines 399 to 470) and the spot rule is `getDecorPlacement` in `packages/core/src/world/procedural.ts` (line 131). The terrain is `401`, the planted forest is `402`, and the 3D library files are listed in lane 25 (`262-web-lib-tail-3d-a.md`) and lane 26 (`213-three-lib-instrumentation.md`); this file adds only the decor angles. All claims about looks are a reading of the geometry numbers. Nothing was rendered.

### MKT-40300 A palette the builder accepts and no caller sends

- **Parent / sub-features:** child of MKT-40200, children MKT-40300.1 (the keys), MKT-40300.2 (the callers), MKT-40300.3 (the catalog)
- **What it does:** Sets how a decor colour reaches the mesh.
- **Rules and edge cases:**
  - 1. `createLowPolyDecor(itemId, palette?)` reads three keys through `colorOf`: `color`, `glow` and `accentColor`. A key that is missing or is not a string gives the built-in colour.
  - 2. Both callers call it as `createLowPolyDecor(itemId)` with no second argument. So the palette is never used, and every structure shows the hard coded fallback colours.
  - 3. The catalog rows carry `previewProps` such as `{ color: '#475569', glow: '#fbbf24' }` for the lantern post. These numbers equal the fallbacks in the builder, so the two lists must be kept equal by hand, and no test checks it.
  - 4. The keys are used unevenly. The bench ignores `glow`. The well takes `color` for the stone and ignores the roof and the water. The tent takes `color` only. The windmill and the pavilion take `accentColor`, and the others do not.
  - 5. A decor row that owns a new colour in its `previewProps` has no way to show it in the world until a caller passes the palette.
  - 6. The proposal: both callers pass the row's `previewProps`, the builder lists its keys in one exported constant, and a test compares the keys of each catalog row with that constant.
  - 7. An unknown key in a row is reported by the test and ignored in the scene.
- **Data:** none.
- **API and events:** none.
- **UI:** the world view and the item preview.
- **Repo placement:** `apps/web/src/lib/three/LowPolyDecor.ts`, `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-40200.
- **Acceptance:**
  - [ ] Both callers pass a palette.
  - [ ] Keys are listed once.
  - [ ] Each row matches the list in a test.
  - [ ] Fallbacks and catalog values agree.
  - [ ] Every key does something, or is removed.
- **Test plan:** unit (the keys of each catalog decor row against the builder's list), manual script (change a `previewProps` value and look at the world).
- **Sources:** `apps/web/src/lib/three/LowPolyDecor.ts`, `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/ItemPreview.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the three keys, the two calls without a palette and the matching fallbacks as read; `[ ]` a palette in the callers and the key test. Nothing was rendered.
- **Arabic and RTL:** None. Colours do not change by language.

### MKT-40301 Geometries that are freed, and materials and lights that are not

- **Parent / sub-features:** child of MKT-40300, children MKT-40301.1 (the track list), MKT-40301.2 (the materials), MKT-40301.3 (the callers)
- **What it does:** Sets what `dispose` frees.
- **Rules and edge cases:**
  - 1. The builder wraps each geometry in `track(...)` and `dispose` frees only those. The materials are made by `stdMat(...)` and are not tracked. The archway's `MeshBasicMaterial` for the portal is not tracked either. So each rebuild leaves its materials to the garbage collector with their GPU programs.
  - 2. `setUnlockedDecor` rebuilds all structures on each call (line 314): it removes each group, calls `dispose`, and creates all again. With eight structures and a few calls in a session this is small. With the preview modal the builder runs again for each opened item.
  - 3. Materials are shared inside one structure (for example `wood` in the bench), so tracking them needs a set, since a second `dispose` call on the same material is allowed but wasteful.
  - 4. The two point lights (lantern post and archway) are not disposed. They own no GPU buffers without a shadow, so this is correct, and the shadow flag is not set on them.
  - 5. The proposal: `stdMat` pushes into `disposables`, the portal material is tracked, and the shared sail geometry is tracked once (it is, in the windmill).
  - 6. The scene's own `dispose` (line 639) calls each instance's `dispose`, so it is safe to call after the fix.
  - 7. A test counts the geometries and materials before and after a build and a dispose.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/LowPolyDecor.ts`.
- **Dependencies:** MKT-40300.
- **Acceptance:**
  - [ ] Materials are tracked.
  - [ ] The portal material is tracked.
  - [ ] A rebuild leaves no unfreed material.
  - [ ] The lights are listed as exempt.
  - [ ] A test counts resources.
- **Test plan:** unit (build and dispose each id and count the freed objects), manual script (reopen the preview modal many times and watch the renderer's memory counters).
- **Sources:** `apps/web/src/lib/three/LowPolyDecor.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` `track` on geometries only, the untracked `stdMat` and portal material and the full rebuild per call as read; `[ ]` tracked materials. The size of the leak is not measured.
- **Arabic and RTL:** None.

### MKT-40302 A well with water under its lid and a bucket on nothing

- **Parent / sub-features:** child of MKT-40300, children MKT-40302.1 (the water), MKT-40302.2 (the frame), MKT-40302.3 (the roof)
- **What it does:** Fixes the parts of the well so each one is visible and attached.
- **Rules and edge cases:**
  - 1. The well base is a closed cylinder (radius 0.9 at the top, height 0.9, centred at 0.45) so its top cap is at y 0.9. The water disc sits at y 0.86, which is 0.04 below that cap. A closed solid hides a disc under its cap, so the water is probably not visible from above (a reading of the numbers, not rendered). The emissive water setting is then wasted.
  - 2. Two posts stand at x of plus and minus 0.85, each 1.8 tall and centred at 1.6, so they end at 2.5. The bucket is a small cylinder at the centre at y 1.5, and nothing joins the posts, no beam and no rope. It floats.
  - 3. The roof is a four sided cone of radius 1.2 and height 0.7 at y 2.35, rotated a quarter turn, so its base is at 2.0 and its edge middle is 0.85 from the centre, the same as the posts. At that point the roof is at y 2.0 and the posts rise to 2.5. So each post pokes half a unit through the roof.
  - 4. A fix lowers the water cap rim by cutting the base into a ring (a lathe or a thick tube) or lifts the water to 0.92, adds a beam between the posts at 2.0 and a rope to the bucket, and shortens the posts to 2.0.
  - 5. The change keeps the vertex count near the current one (the flat look is part of the art style).
  - 6. A preview test makes a picture of the well from the side and from above and a person checks them (proposal: no image tests exist in the repo).
  - 7. The tint key `color` stays on the stone only.
- **Data:** none.
- **API and events:** none.
- **UI:** the well in the world and in the preview.
- **Repo placement:** `apps/web/src/lib/three/LowPolyDecor.ts`.
- **Dependencies:** MKT-40301.
- **Acceptance:**
  - [ ] The water shows from above.
  - [ ] A beam joins the posts.
  - [ ] Posts end inside the roof.
  - [ ] The bucket hangs from a rope.
  - [ ] Side and top images are checked.
- **Test plan:** manual script (the preview of the well from three sides), unit (the water height is above the base top).
- **Sources:** `apps/web/src/lib/three/LowPolyDecor.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the heights above, the missing beam and the posts passing the roof as read in the numbers; `[ ]` the fixes. Whether the water shows is a reading. Nothing was rendered.
- **Arabic and RTL:** None.

### MKT-40303 Two structures that can stand inside each other

- **Parent / sub-features:** child of MKT-40300, children MKT-40303.1 (the spots), MKT-40303.2 (the sizes), MKT-40303.3 (the rule)
- **What it does:** Checks that placed structures do not overlap.
- **Rules and edge cases:**
  - 1. A spot comes from a hash of the item id: an angle, a radius between 8.5 and 18.5, a step out of the middle zone (radius under 6 or a strip near the front), and a turn to face the centre. The island grass radius is about 22, so every spot is on grass.
  - 2. Nothing looks at the other structures. A script of the same rule (run for this file) gives these spots for the eight ids: lantern post (-3.81, -7.82), bench (-11.88, -3.18), well (-17.87, -3.47), tent (16.07, -5.22), windmill (11.22, -12.91), pavilion (-12.73, 12.73), monument (-9.38, 9.71), archway (12.89, -5.21).
  - 3. The tent and the archway are 3.18 apart. The archway spans 1.9 each side of its centre, and the tent's cone has a radius of 1.5, so the footprints can overlap by about 0.2 (a reading of the sizes, since they face the centre at different angles).
  - 4. The pavilion and the monument are 4.51 apart. The pavilion roof has a radius of 2.3 and the monument base a half diagonal of 1.13, so they clear each other by about 1.
  - 5. The spots are fixed for the eight catalog ids, so this is a one time check and a new decor row adds a new spot that no one has checked.
  - 6. The proposal: a unit test places all ids, checks the distance for each pair against the sum of their radii, and fails when a new row creates an overlap. The fix for the tent and the archway is a different salt for one of them.
  - 7. The well at radius 18.2 is near the edge (grass to 22) and is fine.
- **Data:** none.
- **API and events:** none.
- **UI:** the world view.
- **Repo placement:** `packages/core/src/world/procedural.ts`, `apps/web/src/lib/three/LowPolyDecor.ts`.
- **Dependencies:** MKT-40302.
- **Acceptance:**
  - [ ] A footprint radius is listed per id.
  - [ ] A test checks all pairs.
  - [ ] The tent and archway are apart.
  - [ ] A new row is checked automatically.
  - [ ] The spots stay stable between releases.
- **Test plan:** unit (all pair distances against radii), manual script (own every decor item and look at the island from above).
- **Sources:** `packages/core/src/world/procedural.ts`, `apps/web/src/lib/three/LowPolyDecor.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the spot rule, the eight computed spots and the 3.18 and 4.51 distances (computed by a script on the same formula); `[ ]` a pair test and a fix. The overlap is a reading of sizes, not seen.
- **Arabic and RTL:** None. The island does not mirror.

### MKT-40304 Lights that grow with what the learner owns, and glow bands that hide in the monument

- **Parent / sub-features:** child of MKT-40300, children MKT-40304.1 (the lights), MKT-40304.2 (the bands), MKT-40304.3 (the unknown id)
- **What it does:** Sets the cost of the glowing structures and what the fallback shows.
- **Rules and edge cases:**
  - 1. Two ids carry a point light: the lantern post (intensity 8, distance 11) and the archway (6, 9). With both owned the scene has two more lights, and the terrain adds its own lantern lights (see `401`). The light count of the scene changes when the person buys or when the list loads, so shaders for lit materials can be rebuilt then (a Three behaviour to confirm by running).
  - 2. Each light is created at build time and never changes. The quality tier (`395`, MKT-39502) does not lower them.
  - 3. The monument has three torus bands with a radius of 0.41, 0.365 and 0.32 at heights of 1.2, 2.1 and 3.0. The shaft is a four sided cylinder that narrows from 0.5 to 0.28. At those heights its radius is about 0.445, 0.383 and 0.321, so the bands sit inside or flush with the corners of the shaft. The glow may be mostly hidden (a reading, not rendered). The `bands` array in the code is filled and never read.
  - 4. The glow pulse changes one shared material, which is right, and does not allocate per frame.
  - 5. An unknown `decor_` id falls back to a grey twelve faced stone, so a new catalog row without a case shows a rock and no error appears. The test in MKT-40300 covers the keys, and this entry adds a check that every catalog decor id has a case.
  - 6. The proposal: a cap of four decor lights, the rest turned into emissive meshes only, and bands that sit 0.06 outside the shaft.
  - 7. The builder returns `update` only for structures that animate, and the scene calls `update?.` so a missing update is safe.
- **Data:** none.
- **API and events:** none.
- **UI:** the world view at night.
- **Repo placement:** `apps/web/src/lib/three/LowPolyDecor.ts`.
- **Dependencies:** MKT-40303.
- **Acceptance:**
  - [ ] A light cap is set.
  - [ ] The bands show outside the shaft.
  - [ ] The unused array is removed.
  - [ ] Each catalog id has a case, in a test.
  - [ ] The fallback stone is logged in development.
- **Test plan:** unit (each catalog decor id builds something other than the fallback), manual script (own the monument and the archway and look at them at night).
- **Sources:** `apps/web/src/lib/three/LowPolyDecor.ts`, `packages/core/src/world/catalog.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the two lights, the band numbers, the unused array and the fallback stone as read; `[ ]` a cap, visible bands and the id test. The glow hiding is a reading. Nothing was rendered.
- **Arabic and RTL:** None.
