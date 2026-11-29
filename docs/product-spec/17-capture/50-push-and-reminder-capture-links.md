# 17.50 Notifications that lead to capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover reminders and notifications that open a capture quickly. Core capture is 17.1 to 17.16.

### PSH-001 Capture reminder notification
- **Parent / sub-features:** PSH-000 capture notifications. Children PSH-002 to PSH-008.
- **What it does:** A reminder opens the composer with a chosen template.
- **Rules and edge cases:**
  1. Time or place not used, time only.
  2. Template pick.
  3. Quiet hours.
  4. Zone aware.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/reminder.ts` (new), tests `packages/core/tests/reminder.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Opens composer.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-002 Quick reply capture
- **Parent / sub-features:** PSH-001.
- **What it does:** A notification action lets the user type a quick note.
- **Rules and edge cases:**
  1. Reply field.
  2. Stored as capture.
  3. Offline queue.
  4. Source notification.
  5. Limits.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/reply.ts` (new), tests `packages/core/tests/reply.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Reply stored.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-003 Notification permission flow
- **Parent / sub-features:** PSH-001.
- **What it does:** The app asks for permission at a useful moment with a reason.
- **Rules and edge cases:**
  1. Not at first launch.
  2. Reason text.
  3. Decline path.
  4. Settings link.
  5. Test on both OS.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/permission.ts` (new), tests `packages/core/tests/permission.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Not at first launch.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-004 Notification grouping and limits
- **Parent / sub-features:** PSH-001.
- **What it does:** Capture related notifications group by type with a daily cap.
- **Rules and edge cases:**
  1. Cap 5 per day (proposal).
  2. Group summary.
  3. Per type switch.
  4. Quiet hours.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/group.ts` (new), tests `packages/core/tests/group.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Cap enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-005 Local notifications only
- **Parent / sub-features:** PSH-001.
- **What it does:** Notifications are local with no server push required for capture.
- **Rules and edge cases:**
  1. Scheduled locally.
  2. No tracking ids.
  3. Works offline.
  4. Restore after reboot.
  5. Cap of scheduled items on iOS noted.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/local.ts` (new), tests `packages/core/tests/local.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Reboot restore works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-006 Notification content privacy
- **Parent / sub-features:** PSH-001.
- **What it does:** Lock screen text can be hidden or generic.
- **Rules and edge cases:**
  1. Setting.
  2. Generic default for private items.
  3. Preview off option.
  4. Screen reader text.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Generic text option works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-007 Notification history in app
- **Parent / sub-features:** PSH-001.
- **What it does:** A list shows past capture notifications and their results.
- **Rules and edge cases:**
  1. 30 days.
  2. Clear.
  3. Open item.
  4. Count.
  5. Filter.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] List shows results.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-008 Notification tests
- **Parent / sub-features:** PSH-001.
- **What it does:** Tests for schedule, quiet hours and actions.
- **Rules and edge cases:**
  1. Schedule cases.
  2. Quiet hour cases.
  3. Action cases.
  4. Zone cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
