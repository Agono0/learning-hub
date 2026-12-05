# 07.395 Design marketplace: the world that follows the app palette

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The six moods are in `apps/web/src/lib/three/WorldMood.ts` (`WORLD_MOODS`, `resolveWorldMood`), applied by `setMood` and `setQuality` in `apps/web/src/lib/three/SceneManager.ts`, driven through `apps/web/src/ui/WorldCanvas.tsx` from `usePalette()` in `apps/web/app/world/page.tsx` (line 149). The palette list is `PALETTES` and `normalizePalette` in `apps/web/src/components/ThemeSync.tsx`. The world's own settings are MKT-39300.

### MKT-39500 One palette name, one mood, six pairs

- **Parent / sub-features:** child of MKT-38700, children MKT-39500.1 (the pairs), MKT-39500.2 (the fallback), MKT-39500.3 (limits)
- **What it does:** Records how an app palette becomes a sky and light mood, and sets what a palette that has no mood gets.
- **Rules and edge cases:**
  - 1. The six palettes are calm, forest, ocean, sunset, blossom and midnight, and each has a mood of the same id, with labels "Calm Morning", "Verdant Noon", "Coastal Clear", "Golden Hour", "Sakura Dawn" and "Starlit Night".
  - 2. A palette id with no mood gets `calm`, as `resolveWorldMood` does, and `normalizePalette` also falls back to `calm`.
  - 3. A design from the marketplace that adds a palette id must add its mood in the same change, or the world uses `calm` and says so in the design's page.
  - 4. A mood sets the sky stops, the fog color and range, the sun color, strength and place, the hemisphere light, the ambient strength and the exposure.
  - 5. Only `midnight` has `night: true`, which wakes the stars and the fireflies.
  - 6. A new mood is checked by a test that every palette id in `PALETTES` has a mood.
  - 7. A test lists both and finds no palette without a mood.
- **Data:** the mood table in code.
- **API and events:** none.
- **UI:** the world scene; states: six palettes.
- **Repo placement:** `apps/web/src/lib/three/WorldMood.ts` and `apps/web/src/components/ThemeSync.tsx`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Six pairs.
  - [ ] Fallback calm.
  - [ ] New palette needs a mood.
  - [ ] Night only on midnight.
  - [ ] Pair test passes.
- **Test plan:** unit (every `PALETTES` id resolves to its own mood), manual script (switch each palette on the world page).
- **Sources:** `apps/web/src/lib/three/WorldMood.ts`, `apps/web/src/components/ThemeSync.tsx`.
- **Baseline:** `[x]` `WORLD_MOODS` holds calm, forest, ocean, sunset, blossom and midnight, `PALETTES` holds the same six ids, and `resolveWorldMood` returns calm for an unknown id; `[ ]` no test ties the two lists, so a new palette would not fail one, at commit 37105ab. Re-checked at 97b23303: both lists now hold seven ids (atelier came with the Atelier theme), each palette still has its own mood, and rule 1's list of six palettes is one short.
- **Arabic and RTL:** The mood labels are translated.

### MKT-39501 A mood that ignores light, dark and e-ink

- **Parent / sub-features:** child of MKT-39500, children MKT-39501.1 (the theme), MKT-39501.2 (the scene), MKT-39501.3 (limits)
- **What it does:** Records that the mood follows the palette and not the light or dark preference, and sets what the world does for each.
- **Rules and edge cases:**
  - 1. The app has a palette and a separate preference of dark, light, system or e-ink, as `ThemeSync` has it.
  - 2. The world reads the palette only, so a person on the light preference still sees a night scene on `midnight`, and a day scene on `calm` in the dark preference.
  - 3. The spec states that the world is a scene with its own sky and not a page that follows light and dark.
  - 4. On the e-ink preference the world page shows a still image and not the 3D scene, because the scene's soft light and motion fit that display badly.
  - 5. The still image is the latest frame drawn, or a plain text summary when none was drawn.
  - 6. A person on the e-ink preference can turn the scene on with one control on the page.
  - 7. A test sets e-ink and finds the still image.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the world page; states: scene, still image.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39500.
- **Acceptance:**
  - [ ] Palette only drives the mood.
  - [ ] Scene independence stated.
  - [ ] E-ink shows a still.
  - [ ] Still is the last frame or text.
  - [ ] One control turns it on.
- **Test plan:** component test (e-ink preference), manual script (change preference with the world page open).
- **Sources:** `apps/web/app/world/page.tsx`, `apps/web/src/components/ThemeSync.tsx`.
- **Baseline:** `[x]` `world/page.tsx` passes `mood={palette}` from `usePalette()` and `ThemeSync.tsx` keeps the theme preference apart from the palette; `[ ]` a search of the world page found no e-ink branch, though I did not read the whole page, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39502 Quality that is read once

- **Parent / sub-features:** child of MKT-39500, children MKT-39502.1 (the profiles), MKT-39502.2 (the change), MKT-39502.3 (limits)
- **What it does:** Records the three quality profiles and what a change of quality reaches while the scene is open.
- **Rules and edge cases:**
  - 1. High is a pixel ratio of 2, a shadow map of 2048, bloom, 7 clouds and 44 fireflies, as `QUALITY_PROFILES` has it.
  - 2. Medium is 1.5, 1024, no bloom, 4 clouds and 24 fireflies, and low is 1, 512, no bloom, 2 clouds and 0 fireflies.
  - 3. Low turns off the sun's shadow, as `castShadow` is set by `quality !== 'low'`.
  - 4. `setQuality` changes the pixel ratio, the shadow switch and the shadow map size only, and not the clouds, the fireflies or the bloom.
  - 5. `WorldCanvas` has a handle for `setQuality` and an effect for the theme, the view and the mood, and none for the quality prop.
  - 6. A change of quality reaches the open scene through an effect on the prop, and the clouds and fireflies count follow it.
  - 7. A test changes quality to low and finds no shadow and 0 fireflies.
- **Data:** the saved quality.
- **API and events:** none.
- **UI:** the scene; states: high, medium, low.
- **Repo placement:** `apps/web/src/ui/WorldCanvas.tsx` and `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-39301.
- **Acceptance:**
  - [ ] Three profiles as listed.
  - [ ] Low has no shadow.
  - [ ] Clouds and fireflies follow.
  - [ ] Prop change reaches the scene.
  - [ ] Test passes.
- **Test plan:** unit (the profile table), manual script (change quality with the scene open and read the frame rate).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/ui/WorldCanvas.tsx`.
- **Baseline:** `[x]` the three profiles and the `setQuality` body are as listed, and `WorldCanvas` has effects at `[props.timerTheme]`, `[props.viewMode]` and `[props.mood]`; `[ ]` it has no effect for `lowPolyQuality`, which it passes only at construction, and `setQuality` does not touch clouds, fireflies or bloom, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39503 A mood change that is applied in one call

- **Parent / sub-features:** child of MKT-39500, children MKT-39503.1 (the call), MKT-39503.2 (the parts), MKT-39503.3 (limits)
- **What it does:** Records what `setMood` changes at once, and sets what it leaves.
- **Rules and edge cases:**
  - 1. `setMood` calls the atmosphere's `applyMood` and sets the background and fog to the fog color, the fog near and far, the sun color, strength and place, the hemisphere light colors and strength, the ambient strength and the exposure.
  - 2. It changes nothing in the trees, the character or the decor, whose colors are their own.
  - 3. The change is a jump with no fade, so a palette switch with the world open cuts from one sky to the next.
  - 4. The spec sets a short fade of about a second, and none when the person asks for reduced motion.
  - 5. A fog change applies only when the scene's fog is a standard fog, as the `instanceof` check says.
  - 6. The mood is also read at construction through the config, so the first frame is already right.
  - 7. A test switches from calm to midnight and finds the exposure 1.15 and the star dome visible.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene.
- **Repo placement:** `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-39500.
- **Acceptance:**
  - [ ] All parts set in one call.
  - [ ] Objects untouched.
  - [ ] Fade added.
  - [ ] Reduced motion cuts at once.
  - [ ] Construction already right.
- **Test plan:** unit (the values after `setMood('midnight')`), manual script (switch palettes in the settings with the world open).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/lib/three/WorldMood.ts`.
- **Baseline:** `[x]` `setMood` sets those values and `WorldCanvas` calls it from an effect on `props.mood`, and the constructor reads `resolveWorldMood(config.mood)`; `[ ]` no fade is in the code, and whether the star dome shows is done in `applyMood`, which I did not read, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39504 Limits of the world palette

- **Parent / sub-features:** child of MKT-39500, children MKT-39504.1 (the limits), MKT-39504.2 (the cost), MKT-39504.3 (checks)
- **What it does:** Holds the limits of the mood and quality code.
- **Rules and edge cases:**
  - 1. The moods are code and not data, so a design from the marketplace changes the world only by adding to the table in a release.
  - 2. The scene uses WebGL, and a device without it shows a message and the coin shop without the scene.
  - 3. The pixel ratio is capped by the device's own ratio, so a 1x screen is never drawn at 2.
  - 4. The shadow map is freed when its size changes, as `setQuality` does with `dispose`.
  - 5. The world makes no paid call and loads no outside file for its sky.
  - 6. A mood has no sound, and the soundscape is separate.
  - 7. A test creates the scene with no WebGL and finds the message.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the world page.
- **Repo placement:** `apps/web/src/ui/WorldCanvas.tsx`.
- **Dependencies:** MKT-39500.
- **Acceptance:**
  - [ ] Moods stated as code.
  - [ ] No-WebGL fallback.
  - [ ] Ratio capped by the device.
  - [ ] Shadow map freed.
  - [ ] Nothing paid.
- **Test plan:** component test (no WebGL), manual script (open the page in a browser with WebGL off).
- **Sources:** `apps/web/src/lib/three/SceneManager.ts`, `apps/web/src/ui/WorldCanvas.tsx`.
- **Baseline:** `[x]` `setPixelRatio(Math.min(window.devicePixelRatio, profile.pixelRatio))` and the shadow map `dispose` are in the code; `[ ]` the WebGL fallback message is not read in this pass and is unverified, at commit 37105ab.
- **Arabic and RTL:** The message is translated.
