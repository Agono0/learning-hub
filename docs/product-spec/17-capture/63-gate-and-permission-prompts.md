# 17.63 Permissions for capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover permission requests for camera, microphone, files and notifications. Core capture is 17.1 to 17.16.

### GTE-001 Permission inventory
- **Parent / sub-features:** GTE-000 permissions. Children GTE-002 to GTE-008.
- **What it does:** A table lists each permission, why it is needed and when it is asked.
- **Rules and edge cases:**
  1. Camera, mic, photos, files, notifications.
  2. Reason text.
  3. Moment of ask.
  4. Alternative path.
  5. Review.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/inventory.ts` (new), tests `packages/core/tests/inventory.test.ts` (new)
- **Dependencies:** EXN-001
- **Acceptance:**
  - [ ] Alternatives listed.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-002 Ask in context
- **Parent / sub-features:** GTE-001.
- **What it does:** Permissions are requested when the feature is first used.
- **Rules and edge cases:**
  1. Pre prompt screen.
  2. Not at launch.
  3. Skip.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/context.ts` (new), tests `packages/core/tests/context.test.ts` (new)
- **Dependencies:** GTE-001
- **Acceptance:**
  - [ ] Not at launch.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-003 Denied state handling
- **Parent / sub-features:** GTE-001.
- **What it does:** If denied the feature explains and offers an alternative.
- **Rules and edge cases:**
  1. Text.
  2. Settings link.
  3. Alternative.
  4. No nagging.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/denied.ts` (new), tests `packages/core/tests/denied.test.ts` (new)
- **Dependencies:** GTE-001
- **Acceptance:**
  - [ ] Alternative offered.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-004 Limited photo access
- **Parent / sub-features:** GTE-001.
- **What it does:** Limited library access is supported with a picker.
- **Rules and edge cases:**
  1. Picker.
  2. Manage selection.
  3. Message.
  4. Test.
  5. iOS and Android.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/photos.ts` (new), tests `packages/core/tests/photos.test.ts` (new)
- **Dependencies:** GTE-001
- **Acceptance:**
  - [ ] Limited works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-005 Microphone indicator and consent
- **Parent / sub-features:** GTE-001.
- **What it does:** Recording shows an indicator and stops on leaving.
- **Rules and edge cases:**
  1. Visible indicator.
  2. Stop on background unless allowed.
  3. Notice.
  4. Test.
  5. Audio focus.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/mic.ts` (new), tests `packages/core/tests/mic.test.ts` (new)
- **Dependencies:** VOX-001
- **Acceptance:**
  - [ ] Indicator visible.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-006 Permission changes at runtime
- **Parent / sub-features:** GTE-001.
- **What it does:** Revoked permissions are detected and handled.
- **Rules and edge cases:**
  1. Detect on resume.
  2. Banner.
  3. Queue safe.
  4. Test.
  5. No crash.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/revoked.ts` (new), tests `packages/core/tests/revoked.test.ts` (new)
- **Dependencies:** GTE-003
- **Acceptance:**
  - [ ] No crash on revoke.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-007 Extension permission prompts
- **Parent / sub-features:** GTE-001.
- **What it does:** Extension host access prompts explain each request.
- **Rules and edge cases:**
  1. Reason.
  2. On demand.
  3. Revoke.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/extension.ts` (new), tests `packages/core/tests/extension.test.ts` (new)
- **Dependencies:** EXN-001
- **Acceptance:**
  - [ ] Prompt explains.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GTE-008 Permission tests
- **Parent / sub-features:** GTE-001.
- **What it does:** Tests with mocked permission states.
- **Rules and edge cases:**
  1. Granted, denied, limited.
  2. Revoked.
  3. Prompt order.
  4. A11y.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/perm/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** GTE-001
- **Acceptance:**
  - [ ] States covered.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
