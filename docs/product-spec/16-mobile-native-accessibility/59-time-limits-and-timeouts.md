# 16.59 Time limits and timeouts

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover sessions, toasts and timers so users get enough time. Core accessibility is 16.1.

### TMP-001 Time limit inventory
- **Parent / sub-features:** TMP-000 time limits. Children TMP-002 to TMP-008.
- **What it does:** One table lists every timeout in the app with its value and extension rule.
- **Rules and edge cases:**
  1. Session, toast, undo, auth code, auto lock.
  2. Each can be extended or turned off where safe.
  3. Minimum 20 seconds warning (proposal).
  4. Review each release.
  5. Table in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/inventory.ts` (new), tests `packages/core/tests/inventory.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] Each timeout has a rule.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-002 Session expiry warnings
- **Parent / sub-features:** TMP-001.
- **What it does:** A warning shows before the session ends with a chance to continue.
- **Rules and edge cases:**
  1. Warn 2 minutes before (proposal).
  2. Continue by key.
  3. Draft kept.
  4. Announced assertively.
  5. Sign in returns to the same place.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/session.ts` (new), tests `packages/core/tests/session.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Draft kept on expiry.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-003 Toast and banner timing
- **Parent / sub-features:** TMP-001.
- **What it does:** Toasts stay until read time passes and pause on focus or hover.
- **Rules and edge cases:**
  1. Time scales with text length.
  2. Pause on focus.
  3. Dismiss key.
  4. Errors persist.
  5. Setting for longer times.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/toasts.ts` (new), tests `packages/core/tests/toasts.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Pause on focus works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-004 Auto lock and privacy timeout
- **Parent / sub-features:** TMP-001.
- **What it does:** App lock timeout is a user choice with clear options.
- **Rules and edge cases:**
  1. Options 1, 5, 15 minutes and never.
  2. Never has a note.
  3. Biometric fallback.
  4. Does not lose drafts.
  5. Per device.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/lock.ts` (new), tests `packages/core/tests/lock.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Draft survives lock.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-005 Timed one time codes
- **Parent / sub-features:** TMP-001.
- **What it does:** Codes show remaining time and allow resend without losing the form.
- **Rules and edge cases:**
  1. Countdown in text.
  2. Resend after 30 seconds.
  3. Paste works.
  4. Screen reader updates sparse.
  5. Longer window option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/codes.ts` (new), tests `packages/core/tests/codes.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Resend keeps form.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-006 Timed exam and quiz modes
- **Parent / sub-features:** TMP-001.
- **What it does:** Timed study modes allow extra time settings per user.
- **Rules and edge cases:**
  1. Multiplier 1x to 2x.
  2. Saved per course.
  3. Shown in text.
  4. Pause allowed in practice mode.
  5. No penalty text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/exam.ts` (new), tests `packages/core/tests/exam.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Multiplier applied.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-007 Animations and auto advance
- **Parent / sub-features:** TMP-001.
- **What it does:** Carousels and auto advancing content can be paused.
- **Rules and edge cases:**
  1. Pause control.
  2. No auto advance by default.
  3. Stop on focus.
  4. Reduced motion.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/auto.ts` (new), tests `packages/core/tests/auto.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Pause works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-008 Timeout tests
- **Parent / sub-features:** TMP-001.
- **What it does:** Tests with a fake clock for every timeout row.
- **Rules and edge cases:**
  1. Fake clock.
  2. Warning timing.
  3. Extension.
  4. Draft safety.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] All rows tested.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
