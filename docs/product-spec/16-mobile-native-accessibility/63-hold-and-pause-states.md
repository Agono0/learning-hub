# 16.63 Busy, paused and offline states

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how the interface shows busy, paused and offline states. Core accessibility is 16.1.

### HLD-001 State vocabulary
- **Parent / sub-features:** HLD-000 busy states. Children HLD-002 to HLD-008.
- **What it does:** A fixed set of states with names, icons and text: syncing, paused, offline, error, done.
- **Rules and edge cases:**
  1. Text always.
  2. Icon plus color plus text.
  3. One status area per screen.
  4. Same words across the app.
  5. Table in spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/vocab.ts` (new), tests `packages/core/tests/vocab.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Same words everywhere.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-002 Offline banner
- **Parent / sub-features:** HLD-001.
- **What it does:** An offline banner states what still works and what waits.
- **Rules and edge cases:**
  1. Short text.
  2. Dismissible, returns on change.
  3. Announced once.
  4. No blocking modal.
  5. Queue count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/offline.ts` (new), tests `packages/core/tests/offline.test.ts` (new)
- **Dependencies:** HLD-001
- **Acceptance:**
  - [ ] Announced once.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-003 Paused sync state
- **Parent / sub-features:** HLD-001.
- **What it does:** Sync can be paused by the user with a visible state and a resume action.
- **Rules and edge cases:**
  1. Pause options 1 hour, until resumed.
  2. Battery saver link.
  3. Resume by key.
  4. Queue shown.
  5. Persisted.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/pause.ts` (new), tests `packages/core/tests/pause.test.ts` (new)
- **Dependencies:** HLD-001
- **Acceptance:**
  - [ ] Resume works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-004 Skeletons and loading
- **Parent / sub-features:** HLD-001.
- **What it does:** Loading placeholders have text equivalents and time limits.
- **Rules and edge cases:**
  1. Label loading.
  2. Timeout message after 10 seconds.
  3. No flashing.
  4. Reduced motion.
  5. Retry.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/loading.ts` (new), tests `packages/core/tests/loading.test.ts` (new)
- **Dependencies:** HLD-001
- **Acceptance:**
  - [ ] Timeout message shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-005 Error states with recovery
- **Parent / sub-features:** HLD-001.
- **What it does:** Every error screen offers a next step.
- **Rules and edge cases:**
  1. Retry.
  2. Copy details.
  3. Contact route.
  4. Back to safe screen.
  5. Log without content.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** TRM-003
- **Acceptance:**
  - [ ] Next step present.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-006 Read only and permission states
- **Parent / sub-features:** HLD-001.
- **What it does:** Read only states explain why and how to change.
- **Rules and edge cases:**
  1. Reason text.
  2. Link to setting.
  3. Disabled controls explained.
  4. No hidden controls.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/readonly.ts` (new), tests `packages/core/tests/readonly.test.ts` (new)
- **Dependencies:** HLD-001
- **Acceptance:**
  - [ ] Reason shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-007 Low power and data saver
- **Parent / sub-features:** HLD-001.
- **What it does:** The app respects low power and data saver and says so.
- **Rules and edge cases:**
  1. Reduce background work.
  2. Banner once.
  3. Override option.
  4. No surprise uploads.
  5. Test on both OS.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/lowpower.ts` (new), tests `packages/core/tests/lowpower.test.ts` (new)
- **Dependencies:** BTH-001
- **Acceptance:**
  - [ ] Uploads paused.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLD-008 State tests
- **Parent / sub-features:** HLD-001.
- **What it does:** Tests render each state with the screen reader spy.
- **Rules and edge cases:**
  1. Each state snapshot.
  2. Message checks.
  3. Reduced motion.
  4. RTL.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/states/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HLD-001
- **Acceptance:**
  - [ ] All states snapshotted.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
