# 07.396 Design marketplace: the sky, the clouds and the fireflies of the forest world

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The layer is `createAtmosphere` in `apps/web/src/lib/three/WorldAtmosphere.ts` (238 lines), built by `WorldSceneManager` in `apps/web/src/lib/three/SceneManager.ts` and fed by the mood presets in `WorldMood.ts`. The palette to mood pairing is MKT-39500, the quality profiles and the missing quality effect are MKT-39502 and its neighbors in `395-the-world-that-follows-the-app-palette.md`, and the contract line for this file is PLAT-1729 in the 25 lane. This file covers the behavior inside the layer that those do not.

### MKT-39600 Night that hides the stars and fireflies from the camera it cannot see

- **Parent / sub-features:** child of MKT-39500, children MKT-39600.1 (the night switch), MKT-39600.2 (the clouds), MKT-39600.3 (the fade)
- **What it does:** Sets what changes when a mood has `night: true`, and records that the cloud rule in `applyMood` has no effect.
- **Rules and edge cases:**
  - 1. `applyMood` sets the star opacity to 0.9 and the firefly opacity to 0.7 when `night` is true, and to 0 otherwise. The change is one frame, with no fade.
  - 2. The cloud line reads `clouds.group.visible = !preset.night || cloudCount > 0`. With the default counts (7, 4, 2) the second part is true, so the clouds stay visible at night. With a count of 0 the group is empty. The line can never hide anything that exists.
  - 3. The clouds at night are white (`0xffffff`, with a faint emissive) under a dark sky, and are lit by the sun and hemisphere light of the mood. Whether that reads as intended was not seen in a render.
  - 4. The star dome uses 260 points on the upper shell at radius 130, and the sky dome has radius 150, so the stars sit inside it. The camera far plane is 400 and the orbit distance stops at 70.
  - 5. A mood change moves the sky colors and light at once (see MKT-39501 for light, dark and e-ink). The spec asks for a short blend, about 400 ms, and a hard cut is the current reading.
  - 6. The stars turn slowly on the y axis (`0.004` rad per second) and never reset, so after hours the pattern has turned. No test depends on its angle.
  - 7. Only `midnight` is a night mood (MKT-39500 rule 5), so the other five show the stars at opacity 0.
- **Data:** the `night` flag in each `WorldMoodPreset`.
- **API and events:** none.
- **UI:** the 3D world on `/world`; states: day mood, night mood.
- **Repo placement:** `apps/web/src/lib/three/WorldAtmosphere.ts`, `apps/web/src/lib/three/WorldMood.ts`.
- **Dependencies:** MKT-39500, MKT-39501.
- **Acceptance:**
  - [ ] Night fades in and out.
  - [ ] The cloud rule either hides or dims, or is removed.
  - [ ] Stars sit inside the sky dome.
  - [ ] A mood change has no flash.
  - [ ] The star turn is stated as decoration.
- **Test plan:** unit (apply a night then a day preset and read the opacities), manual script (switch the palette to midnight and back, record the frame).
- **Sources:** `apps/web/src/lib/three/WorldAtmosphere.ts`, `apps/web/src/lib/three/WorldMood.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the opacity switch, the cloud line as quoted and the radii as listed in this reading of the code; `[ ]` a fade, a night cloud rule and a render check (no render was run).
- **Arabic and RTL:** None. The scene has no text.

### MKT-39601 Fireflies that move with the speed of the screen

- **Parent / sub-features:** child of MKT-39600, children MKT-39601.1 (the step), MKT-39601.2 (the height), MKT-39601.3 (the cost)
- **What it does:** Sets how the fireflies move, and records that the horizontal drift depends on the frame rate.
- **Rules and edge cases:**
  - 1. On each frame `update` adds `sin(t * 0.9) * 0.004` to x and `cos(t * 0.7) * 0.004` to z for each of the 44 points (24 and 0 at lower quality). The step is per frame and is not multiplied by the frame time.
  - 2. On a 120 Hz screen the drift runs twice as fast as on 60 Hz. The clouds, in contrast, use the frame time (`speed * delta`).
  - 3. The y position is set from the time on each frame, between 0.8 and about 4.2, so height does not drift.
  - 4. The starting spots lie on a ring of radius 4 to 19 around the origin, at a fixed pattern from the index, so two sessions look the same at the start.
  - 5. The positions are rewritten and `needsUpdate` is set on each frame, but only while the opacity is above 0, so the day moods cost nothing.
  - 6. Opacity pulses between about 0.35 and 0.75 from the time. The material has no fog setting, so fog dims it with distance (the stars and the sky turn fog off).
  - 7. The motion step is multiplied by the frame time so all screens agree.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the 3D world at night.
- **Repo placement:** `apps/web/src/lib/three/WorldAtmosphere.ts`.
- **Dependencies:** MKT-39600.
- **Acceptance:**
  - [ ] Drift speed is the same at 60 and 120 Hz.
  - [ ] Height stays in its band.
  - [ ] Day moods do no per frame work.
  - [ ] The pulse stays inside its range.
  - [ ] Fog is a stated choice.
- **Test plan:** unit (update with the same elapsed time at two deltas, compare x), manual script (run on a 120 Hz screen).
- **Sources:** `apps/web/src/lib/three/WorldAtmosphere.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the per frame step, the time driven height and the guard on opacity; `[ ]` frame time scaling. The loop passes `delta` to `update`, which does not use it for the fireflies.
- **Arabic and RTL:** None.

### MKT-39602 Clouds that are placed by a formula and turned by chance

- **Parent / sub-features:** child of MKT-39600, children MKT-39602.1 (the ring), MKT-39602.2 (the spin), MKT-39602.3 (the count)
- **What it does:** Sets where the clouds go, how they move, and where chance enters.
- **Rules and edge cases:**
  - 1. A cloud is 3 to 5 puffs of one shared icosahedron geometry and one shared material, so the cost grows with puffs and not with materials.
  - 2. Position is a formula of the index: radius 34 to 59, height 20 to 28, angle spread around the circle. Only the turn of the cloud on its own axis uses `Math.random`.
  - 3. So two visits show the same layout with different turns, and a snapshot test of the scene cannot match exactly.
  - 4. Each cloud circles the origin at 0.008 to about 0.012 rad per second, so one lap takes about nine to thirteen minutes.
  - 5. A `setCount` function exists inside the cloud builder, and the returned layer does not expose it. The count is fixed when the scene is made (this is why a quality change does not touch it, see MKT-39502).
  - 6. A seed passed in, or a fixed turn, makes the layout repeatable in a test.
  - 7. The cloud material is transparent at 0.92, which sorts by distance, and a cloud over another can flicker in order. This was not seen and is unverified.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the sky above the world.
- **Repo placement:** `apps/web/src/lib/three/WorldAtmosphere.ts`.
- **Dependencies:** MKT-39600.
- **Acceptance:**
  - [ ] The layout is repeatable under a seed.
  - [ ] The count can change in a live scene.
  - [ ] One material is shared.
  - [ ] A lap time is stated.
  - [ ] Transparency order is checked in a render.
- **Test plan:** unit (build twice with a seed and compare positions), manual script (watch two clouds cross).
- **Sources:** `apps/web/src/lib/three/WorldAtmosphere.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the formula placement, the random turn, the hidden `setCount` and the shared material; `[ ]` a seed, an exposed count and a render check.
- **Arabic and RTL:** None.

### MKT-39603 Motion that nothing can switch off

- **Parent / sub-features:** child of MKT-39600, children MKT-39603.1 (the setting), MKT-39603.2 (the pause), MKT-39603.3 (the fallback)
- **What it does:** Records that the scene has no reduced motion rule, and sets one.
- **Rules and edge cases:**
  - 1. A search of `SceneManager.ts`, `WorldCanvas.tsx` and the world page for reduced motion found none. The sky, the trees' wind, the terrain and the companion move on every frame.
  - 2. The dashboard honors reduced motion elsewhere (the count up hook checks `motionOK()`), so the world is the exception.
  - 3. A person who set the system to reduce motion still sees clouds circle and fireflies pulse.
  - 4. With the setting on, the scene draws one still frame and then updates only on input, or the quality is held at low.
  - 5. The render loop runs from `requestAnimationFrame` with no check of tab visibility in this reading, so a hidden tab may still be asked for frames by the browser (browsers throttle this, unverified).
  - 6. The e-ink palette (MKT-39501) also gets the still frame.
  - 7. A control in the world settings (see `WorldSettingsSection` in `apps/web/app/settings/page.tsx`) offers "calm sky" which turns off clouds and fireflies, and follows the system value at first.
- **Data:** a boolean for calm sky in the world settings (a new field, not in the settings schema now).
- **API and events:** `PATCH` of the world settings with the new field (the route's schema lists `lowPolyQuality` and others; this field is a proposal).
- **UI:** the world page and the settings section; states: motion, still.
- **Repo placement:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/server/handlers/world/settings/route.ts`.
- **Dependencies:** MKT-39601, MKT-39602.
- **Acceptance:**
  - [ ] The system setting is followed.
  - [ ] One still frame is drawn.
  - [ ] The loop pauses in a hidden tab.
  - [ ] The e-ink palette is still.
  - [ ] The person can override it.
- **Test plan:** component test (mock the media query, count frames), manual script (turn on reduced motion in the system and open the world).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/ui/WorldCanvas.tsx`, `apps/web/app/settings/page.tsx`.
- **Baseline:** `[x]` no reduced motion code in the three files named (a text search); `[ ]` any pause, still frame or setting. The other files in `lib/three` were not searched.
- **Arabic and RTL:** The setting label is translated.

### MKT-39604 Limits of the atmosphere layer and its cleanup

- **Parent / sub-features:** child of MKT-39603, children MKT-39604.1 (dispose), MKT-39604.2 (scope), MKT-39604.3 (tests)
- **What it does:** Holds the limits of the layer, including what its `dispose` does not free.
- **Rules and edge cases:**
  - 1. `dispose` frees the sky geometry and material, the cloud material and the puff geometry, and the star and firefly geometries.
  - 2. It does not dispose the star material or the firefly material, so two small GPU resources stay per scene. They are collected only when the page is left and the context goes.
  - 3. The scene's `dispose` calls the layer's, then the composer and the renderer. A person who opens and leaves `/world` many times in one session could leak the two materials each time (unverified, small).
  - 4. The layer has no text, no sound and no network. Sound is in the soundscape code of the scene manager and is out of scope here.
  - 5. The layer does not know about the timer. The forest timer and the plot trees are drawn by other files.
  - 6. The two materials are disposed in `dispose`, and a test checks that every material made is also freed.
  - 7. All numbers in this file are from the code at the pinned commit, and a change of a count or a radius changes the entries above.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/WorldAtmosphere.ts`.
- **Dependencies:** MKT-39603.
- **Acceptance:**
  - [ ] Every material is freed.
  - [ ] A test counts disposals.
  - [ ] The layer stays free of text and network.
  - [ ] Scope with the timer is stated.
  - [ ] Numbers match the code.
- **Test plan:** unit (spy on the dispose of each material), manual script (open and leave the world ten times, read the memory panel).
- **Sources:** `apps/web/src/lib/three/WorldAtmosphere.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the `dispose` body frees six things and not the two points materials; `[ ]` a test of disposal and any measurement of the leak.
- **Arabic and RTL:** None.
