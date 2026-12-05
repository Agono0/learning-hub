# Device sync: core modules R (notification center, notifications, online, peer instruction, permissions)

**Status:** reachable - `packages/core/src/notification-center/index.ts` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{notification-center/index.ts,notifications.ts,online/index.ts,peer-instruction/index.ts,permissions/index.ts}` (read this session).

### DISC-1136 Notification center policy contract

- **What it does:** `packages/core/src/notification-center/index.ts` (415 lines) is the notification center policy, pure and runtime-neutral.
- **Repo placement:** `packages/core/src/notification-center/`.
- **Rules:**
  - The user-managed gate between something happening and the OS buzzing: every OS notification funnels through `evaluateDelivery`, which consults channel choices, quiet hours, one-click Do-Not-Disturb, and the daily cap in that order, returning an honest decision with a reason shown in the history feed; distinct from the reminder planner: reminders decide what deserves attention, this layer decides how it may be delivered.
- **Acceptance:**
  - [ ] The four checks run in the recorded order.
  - [ ] Suppressions carry human-readable reasons.
- **Baseline:** [x] Implemented: `packages/core/src/notification-center/` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind DISC-1064.

### DISC-1137 Notifications derivation contract

- **What it does:** `packages/core/src/notifications.ts` (82 lines) derives the needs-attention list from dashboard facts.
- **Repo placement:** `packages/core/src/notifications.ts`.
- **Rules:**
  - Distinct from the agenda (things to do today): notifications are things that would otherwise be missed: due reviews, exams approaching, a streak at risk, unfinished lessons; tones are info, warning, danger; pure module.
- **Acceptance:**
  - [ ] Tones validate against the three-value set.
- **Baseline:** [x] Implemented: `packages/core/src/notifications.ts` shipped.
- **Dependencies:** None.
- **Notes:** Do-versus-missed split is the recorded distinction from PLAT-1600.

### DISC-1138 Online wire schemas contract

- **What it does:** `packages/core/src/online/index.ts` (147 lines) is online engagement wire schemas and pure utilities.
- **Repo placement:** `packages/core/src/online/`.
- **Rules:**
  - Implements room code generation, wire schemas for live study rooms, party boss raids, community library, and cryptographic signature envelopes; the room code alphabet excludes ambiguous characters (0, O, 1, I, L).
- **Acceptance:**
  - [ ] Room codes use the unambiguous alphabet.
- **Baseline:** [x] Implemented: `packages/core/src/online/` shipped.
- **Dependencies:** zod.
- **Notes:** Schemas behind PLAT-1570 through PLAT-1572.

### DISC-1139 Peer instruction engine contract

- **What it does:** `packages/core/src/peer-instruction/` is the peer instruction and ConcepTest domain.
- **Repo placement:** `packages/core/src/peer-instruction/`.
- **Rules:**
  - The index re-exports `conceptest-engine`.
- **Acceptance:**
  - [ ] The ConcepTest engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/peer-instruction/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the peer-instruction studio in DISC-960's cohort.

### DISC-1140 Permissions catalog contract

- **What it does:** `packages/core/src/permissions/index.ts` (434 lines) is the permissions domain logic, pure and runtime-neutral.
- **Repo placement:** `packages/core/src/permissions/`.
- **Rules:**
  - A single source of truth for every OS/browser capability the app asks for: what it is, why the app needs it, what breaks without it, and how to grant it per platform; the Permission Center UI, platform adapters, and the calm first-run nudge all derive from this catalog, so permission copy can never drift between screens.
- **Acceptance:**
  - [ ] All permission copy comes from the catalog.
- **Baseline:** [x] Implemented: `packages/core/src/permissions/` shipped.
- **Dependencies:** None.
- **Notes:** One-place-to-say-why is the recorded design rule.
