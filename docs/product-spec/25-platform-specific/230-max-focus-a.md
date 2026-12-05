# Platform: max focus routes A (allowlists, bridge, activation, exit)

Grounded in `apps/web/src/server/handlers/focus/{allowlists,allowlists/[id],bridge,max,max/exit}/route.ts` (read this session).

### PLAT-1560 Focus allowlists route contract

- **What it does:** focus/allowlists/route.ts (22 lines) lists and creates allowlist presets for Max Focus mode.
- **Repo placement:** `apps/web/src/server/handlers/focus/allowlists/route.ts`.
- **Rules:**
  - Input validates through core `focusAllowlistInputSchema`.
- **Acceptance:**
  - [ ] Presets validate through the core schema.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/allowlists/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/focus-lock`; `@learning-hub/db`.
- **Notes:** Presets snapshot into locks in PLAT-1563.

### PLAT-1561 Focus allowlist by id route contract

- **What it does:** focus/allowlists/[id]/route.ts (31 lines) updates or deletes one allowlist preset.
- **Repo placement:** `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`.
- **Rules:**
  - PUT validates with the same core schema; ids coerce to numbers.
- **Acceptance:**
  - [ ] Non-numeric ids are rejected.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/focus-lock`; `@learning-hub/db`.
- **Notes:** Companion to PLAT-1560.

### PLAT-1562 Focus bridge route contract

- **What it does:** focus/bridge/route.ts (46 lines) manages extension companion bridge credentials and heartbeat.
- **Repo placement:** `apps/web/src/server/handlers/focus/bridge/route.ts`.
- **Rules:**
  - Credentials come from `getOrCreateFocusBridge`; tokens rotate through `rotateFocusBridgeToken`; heartbeats record through `recordFocusBridgeHeartbeat`.
- **Acceptance:**
  - [ ] Token rotation invalidates the old token.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/bridge/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` bridge repos.
- **Notes:** The extension enforces locks outside the app.

### PLAT-1563 Max focus activation route contract

- **What it does:** focus/max/route.ts (80 lines) activates Max Focus sessions and reports lock status.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/route.ts`.
- **Rules:**
  - GET returns the current lock state, active allowlist, cooldown info, and the persisted lock columns (state, tier, hardCapAt); POST initiates a deep commitment lock with a frozen allowlist snapshot, stamping the row locked with the absolute 4-hour hard cap and, when the platform layer knows it, the enforcement tier.
  - The header's M2-03 ticket label is recorded descriptively.
- **Acceptance:**
  - [ ] Locks snapshot the allowlist at activation.
  - [ ] hardCapAt is set at lock time.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/max/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` focus repos; core/focus-lock.
- **Notes:** The frozen snapshot prevents mid-session weakening.

### PLAT-1564 Max focus exit route contract

- **What it does:** focus/max/exit/route.ts (116 lines) is the early-exit state machine for Max Focus sessions.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/exit/route.ts`.
- **Rules:**
  - `request` triggers a strict 60-second reflection cooldown; `confirm` requires the reflection plus PIN verified against the vault record with core PBKDF2 `verifyPin`, so a reflection alone can never break the lock; vault and PIN arrive per request because the vault is device-local by design; exits log to the friction log.
  - The header's M2-02 and M2-04 ticket labels are recorded descriptively.
- **Acceptance:**
  - [ ] Confirm without cooldown is refused.
  - [ ] PIN verifies through core PBKDF2.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/max/exit/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/focus-lock`; `@learning-hub/db`.
- **Notes:** Deliberate friction is the feature, not a bug.
