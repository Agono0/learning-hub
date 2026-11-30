# 50.24 Focus handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/focus/**` (route headers cite M2-02, M2-03, M2-04 and M2-25 from the planned focus-lock spec, cross-owner; the settings folder 13 owns the FCS entry ids, so this file uses FOC). No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### FOC-101 Listing and starting focus sessions

- **Parent / sub-features:** FOC (focus handlers). Children: FOC-102..109.
- **What it does:** `GET /api/focus` returns the 20 most recent sessions plus the currently running one; `POST` starts a session.
- **Rules and edge cases:**
  1. Start takes `{ plannedMinutes, type?, task? }`: 1 to 600 minutes, type `pomodoro` (default), `deep` or `custom`, task trimmed to null when blank.
  2. The insert stamps `startedAt` from the server clock; answers 201 with the row.
  3. Nothing prevents overlapping open sessions at this layer (the repo's `getOpenFocusSession` reads one; flagged for the owner).
- **Data:** reads and writes `focus_sessions`.
- **API and events:** `GET` and `POST /api/focus`. No events.
- **UI:** the focus page.
- **Repo placement:** `apps/web/src/server/handlers/focus/route.ts`; `focusSessions`, `getOpenFocusSession` in `packages/db`.
- **Dependencies:** FOC-102.
- **Acceptance:**
  - [ ] `plannedMinutes: 601` is 400.
- **Test plan:** handler tests for the bounds and defaults.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the open-session overlap is flagged.
- **Arabic and RTL:** task labels pass through unchanged, Arabic included.

### FOC-102 Ending a session: XP on the completion transition only

- **Parent / sub-features:** FOC. Parent FOC-101.
- **What it does:** `PATCH /api/focus/[id]` ends a session with its actuals: minutes, leaks, completion, mood and notes.
- **Rules and edge cases:**
  1. `actualMinutes` rounds to one decimal; mood is 1 to 5.
  2. Re-PATCHing an ended session (adding mood or notes) keeps its end time: `endedAt` is `existing ?? now`, and an ended session's `completed` flag can no longer change.
  3. XP pays ONLY on the transition of a still-open session to completed (rule 7 via `awardXp`, source `focus`); an abandoned or early-exited session cannot be completed later. The streak updates through the shared `updateStreakInTx` in the same transaction, so session state and rewards commit atomically.
  4. `focus.completed` emits AFTER the commit, so listeners see durable state.
  5. Plugins load before anything runs (`ensurePluginsLoaded`), because events can only fire once plugins are registered.
- **Data:** writes `focus_sessions`, `xp_events`, `streaks`.
- **API and events:** `PATCH /api/focus/[id]`; emits `focus.completed` with durationMs after commit.
- **UI:** the focus page.
- **Repo placement:** `apps/web/src/server/handlers/focus/[id]/route.ts`; `awardXp`, `updateStreakInTx`, `withTransaction` in `packages/db`; `XP_REWARDS`, `eventBus` in `packages/core`.
- **Dependencies:** RVQ-105 (the shared streak helper); HBT-103 (the same pattern).
- **Acceptance:**
  - [ ] A second completing PATCH awards no XP.
  - [ ] An early-exited session can gain notes but never `completed`.
- **Test plan:** handler tests for the transition guard and the after-commit event.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** notes pass through unchanged, Arabic included.

### FOC-103 Allowlist presets: list and create

- **Parent / sub-features:** FOC (Max Focus allowlists).
- **What it does:** `GET /api/focus/allowlists` lists the saved presets; `POST` creates one from the core `focusAllowlistInputSchema`.
- **Rules and edge cases:**
  1. Create validation failures answer 400 with the message (not the shared task error map; this family returns its own `{ ok, error }` envelope).
  2. Answers 201 `{ ok: true, allowlist }`.
- **Data:** reads and writes focus allowlist rows.
- **API and events:** `GET` and `POST /api/focus/allowlists`. No events.
- **UI:** the focus settings.
- **Repo placement:** `apps/web/src/server/handlers/focus/allowlists/route.ts`; `listFocusAllowlists`, `createFocusAllowlist` in `packages/db`; the schema in `packages/core/focus-lock`.
- **Dependencies:** FOC-106 (a running lock freezes one of these).
- **Acceptance:**
  - [ ] A preset with no domains fails validation.
- **Test plan:** handler test over the schema.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** preset names pass through unchanged, Arabic included.

### FOC-104 Updating and deleting an allowlist preset

- **Parent / sub-features:** FOC. Sibling FOC-103.
- **What it does:** `PUT /api/focus/allowlists/[id]` applies a partial update; `DELETE` removes the preset.
- **Rules and edge cases:**
  1. The id check is `Number(id)` truthiness: `0` and non-numeric ids are 400 `Invalid id` (flagged: `Number('abc')` is NaN, falsy, so this works, but `-1` passes through to the repo and answers 404).
  2. The update validates against the partial core schema; missing preset: 404 `Allowlist not found`.
  3. Deleting a preset does not thaw a running lock: the lock froze its own snapshot at start (FOC-106).
- **Data:** writes and deletes allowlist rows.
- **API and events:** `PUT` and `DELETE /api/focus/allowlists/[id]`. No events.
- **UI:** the focus settings.
- **Repo placement:** `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`; `updateFocusAllowlist`, `deleteFocusAllowlist` in `packages/db`.
- **Dependencies:** FOC-103.
- **Acceptance:**
  - [ ] Editing a preset mid-lock changes nothing about the running lock.
- **Test plan:** handler test for the snapshot isolation.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the id check edge is flagged.
- **Arabic and RTL:** no direction-specific behavior.

### FOC-105 The extension bridge: pairing token, rotation, heartbeat

- **Parent / sub-features:** FOC. Sibling FOC-106.
- **What it does:** `GET /api/focus/bridge` returns the companion extension's pairing credentials; `POST` rotates the token or records a heartbeat.
- **Rules and edge cases:**
  1. GET creates the bridge row on first read (`getOrCreateFocusBridge`) and returns the pairing token, last heartbeat, extension id and the fixed loopback port 47615.
  2. POST `{ action: 'rotate' }` mints a new token (the old one dies immediately); `{ action: 'heartbeat', extensionId? }` stamps liveness.
  3. The pairing token is a credential: it appears only in these responses and is never logged by the handler (the FOC-106 proof path reads it without returning it).
- **Data:** reads and writes the bridge row.
- **API and events:** `GET` and `POST /api/focus/bridge`. No events.
- **UI:** the extension pairing screen.
- **Repo placement:** `apps/web/src/server/handlers/focus/bridge/route.ts`; `getOrCreateFocusBridge`, `rotateFocusBridgeToken`, `recordFocusBridgeHeartbeat` in `packages/db`.
- **Dependencies:** FOC-106 (the proof signature uses this token).
- **Acceptance:**
  - [ ] After rotation the previous token signs nothing.
- **Test plan:** handler test for rotation semantics.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### FOC-106 Max Focus: lock status, signed proof and session start

- **Parent / sub-features:** FOC (Max Focus, M2-03/M2-04).
- **What it does:** `GET /api/focus/max` returns the current lock state; `POST` starts a deep commitment lock.
- **Rules and edge cases:**
  1. The GET carries the persisted lock columns (state, tier, hardCapAt), the active allowlist and cooldown info.
  2. With a valid `nonce` query param, the GET also returns a signed proof for the extension's web fallback: the nonce is validated BEFORE anything is signed, the bridge token is read (never created) and never returned, and a session with no end (standard mode) signs as inactive because the extension cannot enforce it. Any signing failure just omits the proof.
  3. POST stamps the row `state: 'locked'` with a FROZEN allowlist snapshot, the absolute 4h hard cap, and the enforcement tier when the platform layer already knows it (M2-03).
  4. Starting while a lock runs answers 409 ("already in progress").
- **Data:** reads and writes focus lock rows.
- **API and events:** `GET` and `POST /api/focus/max?nonce=`. No events.
- **UI:** the focus page; the companion extension.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/route.ts`; `startMaxFocusSession`, `getActiveFocusLock`, `getFocusBridgeToken` in `packages/db`; `maxFocusStartSchema`, `signLockProof`, `isValidNonce`, `normalizeProofDomains`, `FOCUS_TIERS` in `packages/core/focus-lock`.
- **Dependencies:** FOC-103 (the snapshot source), FOC-105, FOC-107.
- **Acceptance:**
  - [ ] A garbage nonce yields no proof and no error.
  - [ ] A second start while locked is 409.
- **Test plan:** handler tests for the proof gating and the conflict.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### FOC-107 Early exit: the 60-second gate, the PIN and the friction log

- **Parent / sub-features:** FOC. Sibling FOC-106.
- **What it does:** `POST /api/focus/max/exit` runs the early-exit state machine: request starts a 60-second reflection cooldown, confirm ends the lock after the cooldown with PIN verification, cancel aborts and logs a resistance win.
- **Rules and edge cases:**
  1. Confirm requires BOTH `pin` and `vault` in the request: the vault record is device-local by design (M2-02, created client-side via `createPinVault`, kept in webview storage, outside the synced settings row). A reflection alone can never break the lock.
  2. The PIN verifies through core PBKDF2 `verifyPin`; a wrong PIN answers 401 (the verbatim message is `Incorrect PIN , the exit stays locked.`, quoted exactly as the code has it for test matching).
  3. Failed PIN attempts rate-limit in-memory per session: 5 within 5 minutes answers 429 with `retry-after` seconds. The counter is process-local: a server restart clears it (flagged; the header is explicit that this is friction, not adversary resistance, with the threat model in docs/LIMITATIONS.md).
  4. A successful verify clears the failure map entirely.
  5. The repo's reflection-gate refusals (cooldown incomplete, invalid state) map to 409, not 400.
  6. Every outcome lands in the append-only friction log (rule 8); FOC-109 reads it.
- **Data:** writes lock rows and the friction log.
- **API and events:** `POST /api/focus/max/exit`. No events.
- **UI:** the Max Focus exit sheet.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/exit/route.ts`; `requestMaxFocusEarlyExit`, `confirmMaxFocusEarlyExit`, `cancelMaxFocusEarlyExit`, `getActiveFocusLock` in `packages/db`; `focusExitActionSchema`, `verifyPin` in `packages/core/focus-lock`.
- **Dependencies:** FOC-106, FOC-109.
- **Acceptance:**
  - [ ] Confirm inside the cooldown is 409.
  - [ ] Five wrong PINs lock the session out with a retry-after.
- **Test plan:** handler tests for the cooldown, the 401/429 paths and the cancel log entry.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the process-local rate limit is flagged.
- **Arabic and RTL:** reflections pass through unchanged, Arabic included.

### FOC-108 Extending a running Max Focus session

- **Parent / sub-features:** FOC. Sibling FOC-106.
- **What it does:** `POST /api/focus/max/extend` pushes the planned end out.
- **Rules and edge cases:**
  1. The extension clamps to the absolute 4h hard cap (the locked Phase-1 decision, M2-04).
  2. Refused while an early exit is pending: extending mid-reflection would let a session outrun its own gate. This and the no-active-session case answer 409; other failures 400.
  3. The math lives in `extendMaxFocusSession` so web, MCP and CLI share one extension rule.
- **Data:** writes lock rows.
- **API and events:** `POST /api/focus/max/extend`. No events.
- **UI:** the focus page.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/extend/route.ts`; `extendMaxFocusSession` in `packages/db`; `maxSessionExtendSchema` in `packages/core/focus-lock`.
- **Dependencies:** FOC-107.
- **Acceptance:**
  - [ ] Extending past 4h lands exactly on the cap.
- **Test plan:** handler tests for the clamp and the pending-exit refusal.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### FOC-109 Max Focus history and the friction log

- **Parent / sub-features:** FOC. Sibling FOC-107.
- **What it does:** `GET /api/focus/max/history` returns recent Max Focus sessions plus the exit reflections from the append-only friction log.
- **Rules and edge cases:**
  1. `limit` is 1 to 100, default 20, applied to both lists (newest first).
  2. The exits come from the friction log verbatim (rule 8; M2-25), so the history is an honest record including resisted exits.
  3. The data lives in the repo so MCP/CLI reuse it unchanged.
- **Data:** reads session rows and the friction log.
- **API and events:** `GET /api/focus/max/history?limit=`. No events.
- **UI:** the focus page's history section.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/history/route.ts`; `listMaxFocusSessions`, `listMaxFocusExits` in `packages/db`.
- **Dependencies:** FOC-107.
- **Acceptance:**
  - [ ] A cancelled exit appears in the exits list.
- **Test plan:** handler test for the two lists.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** reflections render as stored, Arabic included; the UI owns direction.
