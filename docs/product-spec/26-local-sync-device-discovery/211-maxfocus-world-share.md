# Device sync: max focus exit, world rendering and sharing (exit gate, low poly tree, low poly terrain, remote leagues, share channels)

Grounded in `apps/web/src/{components/MaxFocusExitGate.tsx,lib/three/LowPolyTree.ts,lib/three/LowPolyTerrain.ts,components/RemoteLeaguesPanel.tsx,components/ShareChannelsPanel.tsx}` (read this session).

### DISC-926 Max focus exit gate contract

- **What it does:** MaxFocusExitGate.tsx (282 lines) is the PIN-gated exit flow for a locked Max Focus session.
- **Repo placement:** `apps/web/src/components/MaxFocusExitGate.tsx`.
- **Rules:**
  - The lock payload subset is structural (`MaxFocusExitGateLock` with exitState of none, locked, cooldown, can_confirm, or ended, plus cooldownRemainingSec), so tests and the extension bridge can feed a lock without importing the page.
  - The PIN vault is device-local and never leaves the device that created it, consistent with the Max Focus resume contract in `core/focus-lock/resume.ts`; built from `createPinVault` and `pinVaultSchema` in `@learning-hub/core`.
  - Exit actions post through the apiSend transport seam (PLAT-1375).
  - The header references the repo's M2-02 and M2-18 milestone labels, recorded descriptively.
- **Acceptance:**
  - [ ] The gate honors the lock's exitState transitions, including cooldown.
  - [ ] PIN verification happens against the device-local vault only.
- **Baseline:** [x] Implemented: `apps/web/src/components/MaxFocusExitGate.tsx` shipped.
- **Dependencies:** `@learning-hub/core` pin vault; `/api/focus/max` route; transport seam (PLAT-1375).
- **Notes:** Pairs with the report card (PLAT-1435): pin exits show no report.

### DISC-927 Low poly tree contract

- **What it does:** LowPolyTree.ts (219 lines) builds the procedural low-poly trees for the 3D world.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTree.ts`.
- **Rules:**
  - Species options cover the 8 tree types (oak, pine, birch, sakura, golden maple, willow, crystal, biomushroom) with growth progress 0 to 1 (default 1.0) and optional custom foliage color.
  - Growth comes from `calculateTreeGrowth` and colors from `LOW_POLY_PALETTE` and `parseHexColor`, all in `@learning-hub/core/world`.
  - Wind sway is injected into each material's vertex shader through `onBeforeCompile`, driven by one shared `WIND_TIME` uniform advanced by the SceneManager, so the whole forest sways in phase.
- **Acceptance:**
  - [ ] Every species builds at any growth progress.
  - [ ] All tree materials share the single wind clock.
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/LowPolyTree.ts` shipped.
- **Dependencies:** three.js; `@learning-hub/core/world`; SceneManager (DISC-891).
- **Notes:** Rendering math lives here; world state math lives in core.

### DISC-928 Low poly terrain contract

- **What it does:** LowPolyTerrain.ts (399 lines) builds the procedural low-poly floating forest island, version 2.
- **Repo placement:** `apps/web/src/lib/three/LowPolyTerrain.ts`.
- **Rules:**
  - Version 2 upgrades over v1, per the header: vertex-colored grass and cliff strata, a shimmering pond with a wooden dock, lantern posts with real warm lights, instanced flowers, grass tufts and mushrooms for volume without extra draw calls, and a rune ring around the study pedestal.
  - Randomness is a deterministic seeded pseudo-random in [0, 1) from an integer seed, stable per session.
  - Colors come from `LOW_POLY_PALETTE` in `@learning-hub/core/world`.
- **Acceptance:**
  - [ ] The same seed produces the same island layout.
  - [ ] Instanced detail meshes keep draw calls flat.
- **Baseline:** [x] Implemented: `apps/web/src/lib/three/LowPolyTerrain.ts` shipped.
- **Dependencies:** three.js; `@learning-hub/core/world`; SceneManager (DISC-891).
- **Notes:** Deterministic seeding keeps the island stable across renders.

### DISC-929 Remote leagues panel contract

- **What it does:** RemoteLeaguesPanel.tsx (458 lines) manages remote league memberships and invites.
- **Repo placement:** `apps/web/src/components/RemoteLeaguesPanel.tsx`.
- **Rules:**
  - Inactive by default: renders nothing unless the API reports `enabled: true` (the server's `LH_REMOTE_LEAGUES=1` flag).
  - Remote leagues are local, friendly practice: points are local activity scoring, not a verified skill measure, and the panel never shows a rank, per the header.
  - Roster parsing lives in `@/lib/remote-roster`; membership and invite building in `@/lib/remote-leagues-actions`; server calls go through the apiGet/apiSend transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] With the feature flag off, the panel renders nothing.
  - [ ] No rank is ever displayed.
- **Baseline:** [x] Implemented: `apps/web/src/components/RemoteLeaguesPanel.tsx` shipped.
- **Dependencies:** remote leagues API; remote roster and actions libs; transport seam (PLAT-1375).
- **Notes:** The no-rank and local-scoping rules are the honesty core.

### DISC-930 Share channels panel contract

- **What it does:** ShareChannelsPanel.tsx (1117 lines) publishes, subscribes, and updates shared material channels in the lh-share/v2 format.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`.
- **Rules:**
  - Engine calls go through `/api/share-channels`; subscriptions and local item copies persist in localStorage for manual mode.
  - Version handling uses `acceptChannelVersion` and `diffVersions` from `@learning-hub/core/share-channels`.
  - Manifests carry channelId, type, title, and authorHandle.
  - Update surfacing on the shared page pairs with the channel updates banner (DISC-923).
- **Acceptance:**
  - [ ] Publish, subscribe, and update flows round-trip through the API.
  - [ ] Subscriptions survive reload via localStorage.
- **Baseline:** [x] Implemented: `apps/web/src/components/ShareChannelsPanel.tsx` shipped.
- **Dependencies:** `/api/share-channels` route; `@learning-hub/core/share-channels`; channel subscription storage; transport seam (PLAT-1375).
- **Notes:** Applying updates preserves learner state, matching the banner's merge guarantee (DISC-923).
