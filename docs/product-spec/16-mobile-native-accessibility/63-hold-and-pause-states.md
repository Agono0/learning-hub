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
- **What it does:** Render tests for each state in the HLD-001 vocabulary, starting with the offline banner that exists today.
- **Rules and edge cases:**
  1. Verified in `OfflineBanner`: it renders nothing before mount and while online; offline shows `role="status"` text 'You're offline. Saved data still works' with a long dash and a Dismiss button of 44 by 44 px; dismissing hides it until the next online to offline change (the `dismissed` flag resets when online returns).
  2. Verified: the banner reads `navigator.onLine` and listens to `online` and `offline`; it is English only (gap, see ARS rows).
  3. Each state is rendered with the screen reader spy and must produce one announcement: a name, a reason and the next step.
  4. Message check: no state text is empty, none is only an icon, and none uses color alone.
  5. Reduced motion: with `prefers-reduced-motion` the skeleton and spinner states show a static form.
  6. RTL: the icon sits on the start side and the dismiss button on the end side in an RTL render.
- **Data:** Fixture `states.json`: `{state, expectedText, role, hasNextStep}` for syncing, paused, offline, error, done, readOnly, lowPower.
- **API and events:** No runtime API; the spy records announcements.
- **UI:** Test only.
- **Repo placement:** `packages/core/src/states/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HLD-001
- **Acceptance:**
  - [ ] Online render gives no banner.
  - [ ] Offline render gives one status announcement containing 'offline'.
  - [ ] Dismiss hides it; online then offline shows it again.
  - [ ] All 7 states have a snapshot and an announcement.
  - [ ] Reduced motion and RTL variants pass.
- **Test plan:** Named cases: `offline_banner_hidden_online`, `offline_banner_status_role`, `offline_dismiss_then_reappear_on_new_drop`, `dismiss_button_44px`, `error_state_has_next_step`, `paused_state_has_resume`, `no_state_color_only`, `reduced_motion_static_skeleton`, `rtl_icon_on_start`. Inputs: online flag and events; outputs: announcements and DOM roles.
- **Sources:** `apps/web/src/ui/Toast.tsx` and `apps/web/src/ui/OfflineBanner.tsx` (read).
- **Baseline:** `[~]` offline banner exists (`apps/web/src/ui/OfflineBanner.tsx`, verified); the other states and tests are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
