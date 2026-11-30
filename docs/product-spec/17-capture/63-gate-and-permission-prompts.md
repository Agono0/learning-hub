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
- **What it does:** Named permission tests that extend the nine existing permission center tests with the capture gate cases, using mocked states.
- **Rules and edge cases:**
  1. Existing coverage (read in `apps/web/tests/permission-center.test.ts`): platform detection, undetermined or unsupported without a DOM, corrupt prefs, safe no op notification delivery, manual capabilities return unsupported, decision round trip, five status presentation, readiness header, one ask rule shared by nudge and center.
  2. New cases use the four catalog ids `notifications`, `push`, `exact_alarms`, `battery_optimization` and the statuses granted, denied, undetermined, manual, unsupported.
  3. Case: capture gate asks for `notifications` only when a follow up reminder is turned on, never on first capture; expected asks: 0 on first capture, 1 when the toggle is turned on.
  4. Case: status denied returns `shouldAsk: false` for the same session even after 3 gate triggers; expected asks: 0.
  5. Case: decision 'never' persists across reload through prefs key `lh-permission-prefs`; expected `shouldAsk: false`.
  6. Case: status flips from granted to denied between two `detectPermissions()` calls; expected the capture follow up toggle switches off and one polite announcement 'Notifications turned off in system settings'.
  7. Case: `exact_alarms` on web resolves to unsupported and never shows a button.
- **Data:** Fixtures: 5 status values by 4 ids, a prefs object with `{notifications:'never'}`.
- **API and events:** Functions under test: `detectPermissions`, `requestPermission`, `recordPermissionDecision`, plus the gate decision function from GTE-001 (new).
- **UI:** Render tests: the denied row shows words and an Open settings action; the follow up toggle is disabled with a reason when status is denied.
- **Repo placement:** `packages/core/src/perm/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** GTE-001
- **Acceptance:**
  - [ ] First capture produces 0 permission asks.
  - [ ] Turning on the follow up toggle produces exactly 1 ask when undetermined.
  - [ ] Three triggers after a denial produce 0 asks.
  - [ ] A stored 'never' survives reload.
  - [ ] A granted to denied flip switches the toggle off with one announcement.
- **Test plan:** Extend `apps/web/tests/permission-center.test.ts`: `first_capture_zero_asks`, `toggle_on_one_ask_when_undetermined`, `denied_three_triggers_zero_asks`, `never_persists_across_reload`, `granted_to_denied_turns_toggle_off_and_announces`, `exact_alarms_web_unsupported_no_button`.
- **Sources:** our design
- **Baseline:** `[~]` nine permission tests exist (`apps/web/tests/permission-center.test.ts`, read) and the adapter is in `apps/web/src/platform/permissions.ts`. The capture gate cases are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
