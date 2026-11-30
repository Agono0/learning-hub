# Device sync: world rendering B and instrumentation (low poly character, world mood, low poly companion, low poly decor, instrumentation)

Grounded in `apps/web/src/{lib/three/LowPolyCharacter.ts,lib/three/WorldMood.ts,lib/three/LowPolyCompanion.ts,lib/three/LowPolyDecor.ts,instrumentation.ts}` (read this session).

### DISC-936 Low poly character contract

- **What it does:** LowPolyCharacter.ts (240 lines) creates the low-poly stylized character avatar with modular clothing, accessories, and animations.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Rules:**
  - Customization options: characterId (apprentice, ranger, alchemist, monk, mage, sage), optional head accessory (straw hat, glasses, mage hood, crown), optional hand accessory (quill, book, lantern, staff), and robe color.
  - The instance exposes its THREE.Group plus `update(deltaSeconds, isMoving)` and `setMoving` for animation.
  - Colors parse through `parseHexColor` from `@learning-hub/core/world`.
- **Acceptance:**
  - [ ] Each character id builds with any accessory combination.
  - [ ] `update` advances animation only when moving.
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/LowPolyCharacter.ts` shipped.
- **Dependencies:** three.js; `@learning-hub/core/world`; driven by the world canvas handle (DISC-891).
- **Notes:** Accessory catalogs live in the option comments.

### DISC-937 World mood contract

- **What it does:** WorldMood.ts (160 lines) holds the world mood presets, one per app color palette.
- **Repo placement:** `apps/web/src/lib/three/WorldMood.ts`.
- **Rules:**
  - A mood is the full atmospheric state of the 3D forest: sky gradient stops (zenith, horizon, below-horizon haze), fog color and near/far, sun/hemisphere/ambient light mix, tone-mapping exposure, and night features.
  - The Settings appearance picker picks a palette and the world follows, so the 2D UI and 3D sanctuary read as the same place, per the header.
- **Acceptance:**
  - [ ] Every app palette has a matching mood preset.
  - [ ] Switching palette switches the world's atmosphere.
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/WorldMood.ts` shipped.
- **Dependencies:** three.js; applied through the SceneManager (DISC-891).
- **Notes:** Presets are data, not per-render computation.

### DISC-938 Low poly companion contract

- **What it does:** LowPolyCompanion.ts (325 lines) creates the follow-AI companion creature for the 3D world.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCompanion.ts`.
- **Rules:**
  - Options: companionId with optional bodyColor, bellyColor, and emissive overrides.
  - The instance exposes its THREE.Group, an `update` advancing follow-AI and animation toward the leader's position, heading, and moving state, and `dispose`.
  - Colors parse through `parseHexColor` from `@learning-hub/core/world`.
- **Acceptance:**
  - [ ] The companion follows the leader position through `update`.
  - [ ] `dispose` releases its geometry and materials.
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/LowPolyCompanion.ts` shipped.
- **Dependencies:** three.js; `@learning-hub/core/world`; set through the world canvas handle (DISC-891).
- **Notes:** Follow-AI lives in this module, not the scene manager.

### DISC-939 Low poly decor contract

- **What it does:** LowPolyDecor.ts (274 lines) creates marketplace decor structures by catalog id for the 3D island.
- **Repo placement:** `apps/web/src/lib/three/LowPolyDecor.ts`.
- **Rules:**
  - All structures are hand-built low-poly and light their corner of the island where it matters, per the header.
  - Instances expose a THREE.Group, an optional per-frame `update` (windmill sails, archway runes), and `dispose`.
  - Standard materials share a helper defaulting to roughness 0.9 with flat shading.
  - Colors parse through `parseHexColor` from `@learning-hub/core/world`.
- **Acceptance:**
  - [ ] Each catalog id builds its structure.
  - [ ] Animated decor advances through its `update`.
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/LowPolyDecor.ts` shipped.
- **Dependencies:** three.js; `@learning-hub/core/world`; unlocked through the world canvas handle (DISC-891).
- **Notes:** Decor unlocks flow from `setUnlockedDecor`.

### DISC-940 Instrumentation hook contract

- **What it does:** instrumentation.ts (17 lines) is the Next.js instrumentation hook registering the connect-time pinned fetch.
- **Repo placement:** `apps/web/src/instrumentation.ts`.
- **Rules:**
  - Runs on the Node server runtime only; any other `NEXT_RUNTIME` returns immediately.
  - Registers the pinned fetch for bounded URL fetches (calendar import, article ingest) via `setPinnedFetch(createPinnedNodeFetch())`; the dynamic import keeps `node:` modules out of edge, browser, and Tauri static-export bundles.
  - Lives in `src/` because the app uses a src directory; bounded-fetch also fails closed on any Node runtime with no pinned fetch registered, so a missing or failed registration cannot silently fall back to the global fetch, per the header.
- **Acceptance:**
  - [ ] On the Node runtime, the pinned fetch is registered at startup.
  - [ ] With registration missing, bounded fetch fails closed.
- **Baseline:** [x] Implemented: `apps/web/src/instrumentation.ts` shipped.
- **Dependencies:** `@/server/bounded-fetch`; `@/server/pinned-fetch-node`.
- **Cross-references:** DISC-1363 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Fail-closed is the security property.
