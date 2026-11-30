# Platform Spec Entries - 3D Scenes B

Platform-specific entries for the platform-specific lane. Batch 154, file 2 of 3: the remaining three.js scene modules (terrain, tree, scene manager, timer engine, atmosphere, mood). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1725 LowPolyTerrain contract

What it does: Low-poly terrain builder. Uses the core `LOW_POLY_PALETTE` for terrain coloring, keeping the ground visually consistent with the rest of the world palette.

Repo placement: `apps/web/src/lib/three/LowPolyTerrain.ts` (399 lines).

Rules:

- Terrain colors come from core `LOW_POLY_PALETTE`.

Acceptance:

- [x] Terrain builder using the core low-poly palette

Baseline: Implemented. Low-poly terrain shipped in apps/web.

Dependencies: world core PLAT-1667 (palette).

Notes: Palette-in-core keeps every low-poly surface (terrain, trees, characters) on one color language.

### PLAT-1726 LowPolyTree contract

What it does: Low-poly tree builder. `TreeSpeciesOptions`: `type` (tree_oak, tree_pine, tree_birch, tree_sakura, tree_golden_maple, tree_willow, tree_crystal, tree_biomushroom), `growthProgress` (0..1, default 1.0) and optional `customFoliageColor`. Growth math via core `calculateTreeGrowth`; palette via `LOW_POLY_PALETTE`; colors via `parseHexColor`.

Repo placement: `apps/web/src/lib/three/LowPolyTree.ts` (219 lines).

Rules:

- Eight species ids as listed; growth progress is 0..1 defaulting to 1.0.
- Growth shape via core `calculateTreeGrowth`; colors via core helpers.

Acceptance:

- [x] Eight-species tree builder with growth progress
- [x] Core growth math and palette used

Baseline: Implemented. Low-poly tree shipped in apps/web.

Dependencies: world core PLAT-1667; forest plots DISC-1186 (growth source from focus sessions).

Notes: Growth progress is what ties the 3D forest to focus-session facts.

### PLAT-1727 SceneManager contract

What it does: The full 3D world scene manager. Uses OrbitControls plus an EffectComposer stack (RenderPass, UnrealBloomPass, OutputPass) and core `getDecorPlacement` for decor layout.

Repo placement: `apps/web/src/lib/three/SceneManager.ts` (646 lines).

Rules:

- Full scene with OrbitControls and post-processing (bloom via UnrealBloomPass).
- Decor placement computed by core `getDecorPlacement`.

Acceptance:

- [x] OrbitControls plus composer stack scene manager
- [x] Core decor placement used

Baseline: Implemented. World scene manager shipped in apps/web.

Dependencies: world core PLAT-1667; contrast with the composer-free arena scene PLAT-1721.

Notes: The world scene carries the composer the arena deliberately drops: ambient browsing gets bloom, timed reviews get speed.

### PLAT-1728 Timer3DEngine contract

What it does: 3D focus timer engine. `Timer3DInstance` carries the THREE.Group plus `setProgress(progress)` (0..1); hourglass progress math via core `calculateHourglassProgress`. Uses the low-poly tree builder.

Repo placement: `apps/web/src/lib/three/Timer3DEngine.ts` (356 lines).

Rules:

- Progress is a 0..1 value set via `setProgress`.
- Hourglass math via core `calculateHourglassProgress`.

Acceptance:

- [x] 3D timer instance with setProgress interface
- [x] Core hourglass progress math used

Baseline: Implemented. Timer3D engine shipped in apps/web.

Dependencies: world core PLAT-1667; focus timer family DISC-1117.

Notes: The setProgress seam keeps render and timing decoupled: any timer source can drive the scene.

### PLAT-1729 WorldAtmosphere contract

What it does: Atmosphere layer for the 3D world: gradient sky dome, drifting clouds, twinkling star dome and wandering fireflies. Everything is procedural and cheap - no textures, no loaders - so it also runs inside the native webview.

Repo placement: `apps/web/src/lib/three/WorldAtmosphere.ts` (238 lines).

Rules:

- All atmosphere elements procedural: no textures, no loaders.
- Must run inside the native webview (cheap by design).

Acceptance:

- [x] Procedural sky, clouds, stars and fireflies
- [x] No textures or loaders; webview-safe

Baseline: Implemented. World atmosphere shipped in apps/web.

Dependencies: WorldMood PLAT-1730 (preset typing).

Notes: Texture-free procedural atmosphere is the compatibility stance for the native webview.

### PLAT-1730 WorldMood presets contract

What it does: World mood presets - one per app color palette. A mood is the full atmospheric state of the 3D forest: sky gradient, fog, sun/hemisphere/ambient light mix, tone-mapping exposure and night features. The Settings appearance picker picks a palette; the world follows along, so the 2D UI and the 3D sanctuary always feel like the same place.

Repo placement: `apps/web/src/lib/three/WorldMood.ts` (160 lines).

Rules:

- One mood preset per app color palette.
- Mood covers sky, fog, light mix, exposure and night features.
- Appearance picker drives the world mood.

Acceptance:

- [x] Mood presets keyed to app palettes
- [x] Full atmospheric state per mood
- [x] Settings picker drives world mood

Baseline: Implemented. World mood presets shipped in apps/web.

Dependencies: design tokens PLAT-1615 (palettes); WorldAtmosphere PLAT-1729.

Notes: Palette-matched moods are the coherence rule between 2D UI and 3D world.

---

_Batch 154, file 2 of 3. Entries PLAT-1725 through PLAT-1730. Sources: apps/web/src/lib/three heads (LowPolyTerrain.ts, LowPolyTree.ts, SceneManager.ts, Timer3DEngine.ts, WorldAtmosphere.ts, WorldMood.ts), 2026-11-29._
