# 16.54 Haptics and sound feedback

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover haptic and sound cues and their settings. Core accessibility is 16.1.

### HGT-001 Haptic cue set
- **Parent / sub-features:** HGT-000 haptics. Children HGT-002 to HGT-008.
- **What it does:** A short list of haptic cues for success, error, selection and long press.
- **Rules and edge cases:**
  1. Four cues.
  2. Never the only signal.
  3. Off setting.
  4. Strength follows system.
  5. Names in the spec table.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/cues.ts` (new), tests `packages/core/tests/cues.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Four cues defined.
  - [ ] Off works.
- **Test plan:** Manual on devices.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-002 Sound cue set
- **Parent / sub-features:** HGT-001.
- **What it does:** Optional sounds for capture and timer end.
- **Rules and edge cases:**
  1. Off by default.
  2. Volume follows system.
  3. Short under 1 second.
  4. No sound in silent mode.
  5. Own sounds only, no paid assets.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/sounds.ts` (new), tests `packages/core/tests/sounds.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] Silent mode respected.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-003 Haptics on ink and pen
- **Parent / sub-features:** HGT-001.
- **What it does:** Pen tools give light feedback on tool change and snapping.
- **Rules and edge cases:**
  1. Only on supported devices.
  2. Setting.
  3. Not per stroke.
  4. Battery note.
  5. Tested on one tablet.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] No per stroke haptic.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-004 Haptics with screen readers
- **Parent / sub-features:** HGT-001.
- **What it does:** Cues avoid clashing with screen reader speech.
- **Rules and edge cases:**
  1. Success cue short.
  2. Errors paired with speech.
  3. Setting reduce with reader.
  4. No loops.
  5. Tested with VoiceOver and TalkBack.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/sr.ts` (new), tests `packages/core/tests/sr.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] No clash in test.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-005 Timer and reminder alerts
- **Parent / sub-features:** HGT-001.
- **What it does:** Alerts for timers and reminders let the user pick vibration, sound or banner, and always obey the same gate that decides quiet hours, do not disturb and the daily cap.
- **Rules and edge cases:**
  1. Each alert type maps to a notification channel and uses `evaluateDelivery` before anything is shown or sounded (verified in `packages/core/src/notification-center/index.ts`).
  2. A suppressed alert is never sounded or vibrated; the in app history shows the reason.
  3. Per type choice: banner only, banner plus vibration, banner plus sound. Banner is always on, so no alert is sound only.
  4. Quiet hours default 22:00 to 08:00; the test button in settings is allowed during quiet hours but marked 'test'.
  5. Do not disturb presets 1h, 3h and until tomorrow morning are one tap and show the remaining time (`dndRemainingMs`).
  6. Escalating or repeating alerts are off and cannot be turned on in v1.
  7. Vibration strength and sound volume follow the system, with no in app override above the system level.
- **Data:** Existing `notificationPrefs`; new per channel `feedback: 'banner'|'vibrate'|'sound'` (proposal).
- **API and events:** `evaluateDelivery`, `deliverViaOs` (verified). Event `alert.suppressed {decision}`.
- **UI:** Settings page with a row per alert type, a three choice control, a Test button and the DND buttons with a countdown.
- **Repo placement:** `packages/core/src/haptics/alerts.ts` (new), tests `packages/core/tests/alerts.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] At 23:00 a timer alert is suppressed and the feed says 'Quiet hours (sleep protected)'.
  - [ ] Choosing sound still shows a banner.
  - [ ] The Test button works at 23:00 and is labelled test.
  - [ ] DND 1h shows about 60 minutes remaining and counts down.
  - [ ] No setting enables repeating alerts.
- **Test plan:** Unit with the gate: `alert_suppressed_in_quiet_hours`, `banner_always_present`, `test_button_bypasses_quiet_but_marked`, `dnd_remaining_ms_counts_down`. Manual: iOS and Android with system silent mode.
- **Sources:** our design
- **Baseline:** `[~]` the gate and DND helpers exist (`packages/core/src/notification-center/index.ts`, verified). Per alert feedback choice and the test button are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-006 Deaf and hard of hearing equivalents
- **Parent / sub-features:** HGT-001.
- **What it does:** Every sound has a visual or text twin.
- **Rules and edge cases:**
  1. Flash or banner.
  2. Caption text for audio notes link.
  3. Setting for LED flash where available.
  4. No audio only info.
  5. Audit list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/hoh.ts` (new), tests `packages/core/tests/hoh.test.ts` (new)
- **Dependencies:** HGT-002
- **Acceptance:**
  - [ ] Every sound has twin.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-007 Settings page for feedback
- **Parent / sub-features:** HGT-001.
- **What it does:** One page sets haptics, sounds and alerts.
- **Rules and edge cases:**
  1. Grouped.
  2. Test buttons.
  3. Reset.
  4. Searchable.
  5. Keyboard reachable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/settings.ts` (new), tests `packages/core/tests/settings.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] Reset works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-008 Feedback tests
- **Parent / sub-features:** HGT-001.
- **What it does:** Named tests proving every haptic or sound cue has a text or visual twin and that the off setting is silent.
- **Rules and edge cases:**
  1. Mock engine records calls `{cue, atMs}`; the test asserts the call list.
  2. Cue set from HGT-001 has four cues: success, error, selection, long press.
  3. Case: each of the 4 cues fired from its trigger produces exactly one engine call and exactly one text twin (visible text or announcement); a cue with no twin fails with `cue_without_twin:<cue>`.
  4. Case: setting `haptics.enabled = false` produces 0 engine calls for 4 triggers and the text twins still appear.
  5. Case: a second selection cue within 50 ms is dropped (rate limit, proposal) so fast scrolling does not buzz.
  6. Case: system reduced motion or system haptics off is read and respected: engine calls 0.
  7. Case: a device with no vibration support silently skips and shows no error.
  8. Device checklist: on one Android phone and one iPhone, run the 4 cues with the setting on and off (manual).
- **Data:** Mock engine call log; settings fixture `{haptics:{enabled}}`.
- **API and events:** Functions under test: `playCue(cue, engine, settings)`, `twinFor(cue)`.
- **UI:** Settings row 'Haptic feedback' with state word On or Off; text twins such as 'Saved' and 'Could not save'.
- **Repo placement:** `packages/core/src/haptics/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] 4 cues give 4 engine calls and 4 twins.
  - [ ] Setting off gives 0 calls and twins still shown.
  - [ ] Two selection cues 20 ms apart give 1 call.
  - [ ] No vibration support causes no error.
- **Test plan:** Vitest `packages/core/tests/feedback.test.ts`: `four_cues_four_calls_four_twins`, `cue_without_twin_fails`, `setting_off_zero_calls_twins_remain`, `selection_rate_limited_50ms`, `system_haptics_off_respected`, `no_vibration_support_silent`.
- **Sources:** our design
- **Baseline:** `[ ]` cue functions do not exist; the permission style of detection that never throws is in `apps/web/src/platform/permissions.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.

