# Platform Spec Entries - Web Lib Tail and 3D Scenes A

Platform-specific entries for the platform-specific lane. Batch 154, file 1 of 3: use-api-error plus the first four three.js scene modules. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1720 useApiError hook contract

What it does: useApiError - one hook for presenting request failures to the user. Bridges `@learning-hub/core/errors` classification to the kit's Toast plus Callout: hand it any thrown value (react-query's error, a caught fetch), get a classified AppError back and an optional toast. One voice for every failure surface.

Repo placement: `apps/web/src/lib/use-api-error.ts` (75 lines, 'use client').

Rules:

- Classification comes from core errors; presentation via the kit Toast/Callout.
- Accepts any thrown value and returns a classified AppError plus optional toast.
- One presentation voice across all failure surfaces.

Acceptance:

- [x] Any thrown value classifies to AppError via core errors
- [x] Toast/Callout presentation through the kit
- [x] Single hook shared by failure surfaces

Baseline: Implemented. useApiError hook shipped in apps/web.

Dependencies: errors core PLAT-1591; transport seam DISC-1194 (error source).

Cross-references: DISC-1287 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Centralizing error voice means wording and severity are consistent everywhere a request can fail.

### PLAT-1721 ArenaSceneManager contract

What it does: ArenaSceneManager - the 3D colosseum behind the Review Arena. A deliberately lightweight standalone scene (no post-processing composer, no OrbitControls): one fixed cinematic camera with idle sway and impact shake, a low-poly guardian built from primitives, and a tiered colosseum.

Repo placement: `apps/web/src/lib/three/ArenaSceneManager.ts` (853 lines).

Rules:

- Lightweight standalone scene: no composer, no OrbitControls.
- One fixed cinematic camera with idle sway and impact shake.
- Guardian built from primitives; colosseum tiered.

Acceptance:

- [x] Standalone composer-free arena scene
- [x] Fixed cinematic camera with sway and shake
- [x] Primitive-built guardian and tiered colosseum

Baseline: Implemented. Arena scene shipped in apps/web.

Dependencies: arena repo PLAT-1668 (the data behind the scene); world core PLAT-1667.

Notes: Dropping the composer is a deliberate perf stance for a scene that runs during reviews.

### PLAT-1722 ItemPreview stage contract

What it does: Marketplace item preview stage - a tiny self-contained three.js scene that renders any catalog item on a turntable with studio lighting. Deliberately separate from WorldSceneManager: the preview runs inside modals (several over a page's lifetime) so it must be small, allocation-lean and disposable.

Repo placement: `apps/web/src/lib/three/ItemPreview.ts` (330 lines).

Rules:

- Self-contained turntable preview with studio lighting for any catalog item.
- Separate from the world scene: small, allocation-lean, disposable per modal.

Acceptance:

- [x] Turntable preview renders any catalog item
- [x] Allocation-lean standalone scene for modal lifecycles

Baseline: Implemented. Item preview stage shipped in apps/web.

Dependencies: world repo DISC-1186 (marketplace catalog).

Notes: Disposability is the design driver: previews open and close repeatedly without leaking GPU memory.

### PLAT-1723 LowPolyCharacter contract

What it does: Low-poly character builder. Customization via `CharacterCustomizationOptions`: `characterId` (for example char_apprentice, char_ranger, char_alchemist, char_monk, char_mage, char_sage) and optional `headAccessory` (for example head_straw_hat, head_glasses, head_mage_hood, head_crown). Colors parse via core `parseHexColor`.

Repo placement: `apps/web/src/lib/three/LowPolyCharacter.ts` (240 lines).

Rules:

- Character identity by catalog `characterId`; accessories optional by id.
- Color handling through core `parseHexColor`.

Acceptance:

- [x] Character builder with id-keyed customization options
- [x] Core `parseHexColor` for colors

Baseline: Implemented. Low-poly character shipped in apps/web.

Dependencies: world core PLAT-1667 (catalog ids, color parsing).

Notes: Ids come from the world catalog, keeping render and economy on the same item identities.

### PLAT-1724 LowPolyCompanion and decor contract

What it does: Low-poly companion builder (`CompanionOptions`: companionId, optional bodyColor) and the decor instancer (`DecorInstance` carries the THREE.Group plus an optional per-frame animation such as windmill sails or archway runes). Both parse colors via core `parseHexColor`.

Repo placement: `apps/web/src/lib/three/LowPolyCompanion.ts` (325 lines) and `apps/web/src/lib/three/LowPolyDecor.ts` (274 lines).

Rules:

- Companions are id-keyed with optional color overrides.
- Decor instances may carry a per-frame animation hook.
- Colors via core `parseHexColor`.

Acceptance:

- [x] Companion builder with id plus color options
- [x] Decor instancer with optional per-frame animation
- [x] Core color parsing in both

Baseline: Implemented. Companion and decor builders shipped in apps/web.

Dependencies: world core PLAT-1667.

Notes: The optional animation hook keeps static decor cheap while animated pieces self-update.

---

_Batch 154, file 1 of 3. Entries PLAT-1720 through PLAT-1724. Sources: apps/web/src/lib heads (use-api-error.ts, three/ArenaSceneManager.ts, three/ItemPreview.ts, three/LowPolyCharacter.ts, three/LowPolyCompanion.ts, three/LowPolyDecor.ts), 2026-11-29._
