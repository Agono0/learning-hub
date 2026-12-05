# 16.54 Haptics and sound feedback

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover haptic and sound cues and their settings. Core accessibility is 16.1.

### HGT-001 Haptic cue set

- **Parent / sub-features:** HGT-000 haptics. Children HGT-002 to HGT-008.
- **What it does:** The haptic cue set that exists today, with its exact patterns, and the gaps in it.
- **Rules and edge cases:**
  1. Verified in `haptics.ts` (6 cues): light 12 ms (correct answers, check ins), medium 25 ms (grade buttons, unlocks), heavy 50 ms (achievement, session complete), warning pattern 40, 60, 40 ms (streak lost, friction gate, incorrect answer), hypercorrection pattern 20, 40, 20 ms (high confidence error), breathe pattern 20, 100, 20, 100, 30 ms (friction gate breathing).
  2. Verified: every helper does nothing while the master flag is off; the flag starts true and is set at boot from the saved setting; on a native shell the cue goes to the Tauri haptics plugin, and on any plugin error or on web it falls back to `navigator.vibrate`; vibration errors are swallowed.
  3. Verified: 36 files under `apps/web` call one of the cue helpers (grep), so the set is wide in use.
  4. Verified gap: iOS Safari has no Vibration API, so on iPhone web nothing happens (stated here as platform knowledge, not tested); the native iOS shell relies on the plugin.
  5. Unverified: the pattern calls to the plugin pass a plain array to `plugin:haptics|vibrate`; whether the plugin accepts an array is not checked in the repo read; if it does not, the catch hides the failure and the cue is silent on native.
  6. Rule: one cue per user action; cues closer than 80 ms apart are merged into the stronger one (proposal) so rapid grading does not buzz continuously.
  7. Rule: the longest pattern is 280 ms in total (breathe); no cue passes 300 ms.
  8. Rule: each cue has a text equivalent on screen (HGT-006) so no meaning is carried by vibration alone.
- **Data:** No stored data; constants for the 6 cues; the only flag is `user_settings.haptics_enabled` (HGT-007).
- **API and events:** Helpers `hapticLight`, `hapticMedium`, `hapticHeavy`, `hapticWarning`, `hapticHypercorrection`, `hapticBreathe`, `setHapticsEnabled`, `hapticsEnabled` (exist).
- **UI:** No UI of its own; test buttons are in HGT-007.
- **Repo placement:** Not built. `packages/core/src/haptics/` does not exist; `hapticLight`, `hapticMedium` and `hapticHeavy` in `apps/web/src/platform/haptics.ts` are platform glue, not the cue set. The cue set belongs in `hapticCueFor` in `packages/core/src/haptics/cues.ts` (new).
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Light calls vibrate with 12 and heavy with 50.
  - [ ] Warning calls vibrate with the array 40, 60, 40.
  - [ ] With the flag off none of the 6 helpers vibrates.
  - [ ] A plugin error falls back to the web vibrate call.
  - [ ] Two cues 50 ms apart produce one vibrate call.
- **Test plan:** Tests (new, `apps/web/tests/haptics.test.ts`; the existing file `settings-haptics.test.ts` covers only the saved setting): `light_12ms`, `medium_25ms`, `heavy_50ms`, `warning_pattern_40_60_40`, `hypercorrection_pattern_20_40_20`, `breathe_pattern_total_280`, `disabled_no_call_all_six` (spy on navigator.vibrate), `plugin_error_falls_back_to_web`, `vibrate_throw_swallowed`, `no_vibrate_api_no_throw`, `merge_cues_within_80ms` (after change), `plugin_array_shape_unverified_note`.
- **Sources:** `apps/web/src/platform/haptics.ts`, `apps/web/app/settings/page.tsx` (lines 395 to 510 and 833 to 850), `apps/web/src/server/handlers/settings/route.ts` and `apps/web/tests/settings-haptics.test.ts` (read).
- **Baseline:** `[x]` the 6 cues, the master flag and the native then web fallback exist (verified); cue merging and a cue test file are `[ ]`; the plugin array call is unverified.
- **Arabic and RTL:** Cues do not depend on language.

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
- **What it does:** The feedback settings page. Today only one switch exists, for haptics; sounds and alerts have no switch here.
- **Rules and edge cases:**
  1. Verified in the settings page: a section with id `settings-haptics` holds one 44 px switch (the shared Toggle) labeled 'Haptics' with the text 'Vibration feedback on grading and session boundaries. Off = completely silent.'; the state loads from the saved settings and is written with the other settings on save as `hapticsEnabled`.
  2. Verified: `PUT /api/settings` accepts `hapticsEnabled` as an optional boolean (zod rejects other types); `user_settings.haptics_enabled` is a boolean column, default true; `GET` round trips it; 4 tests in `settings-haptics.test.ts` cover default true, set false, set true and the type rejection.
  3. Verified gap: the flag is applied to the page by `setHapticsEnabled` at boot; flipping the switch does not call it until the next load (not seen in the lines read); rule: apply the new value immediately when the switch changes.
  4. Verified: the only other audio setting is the ambient soundscape (birds, rain, fire, wind, none; column `soundscape`, default none), which is in the world section, not here.
  5. Rule: the page `Feedback` lists 3 groups: Haptics (switch and Test buttons for the 6 cues), Sounds (soundscape and a cue volume, new), Alerts (reminder sound and vibration, new); each group has a 'Reset to default' button.
  6. Rule: each Test button plays one cue once and writes 'Played: warning' in a polite status line; a Test with the master switch off says 'Haptics are off' and plays nothing.
  7. Rule: the settings search finds the page by 'haptics', 'vibration', 'sound' and 'alert'; every control is reachable by Tab in reading order.
  8. Rule: saving is explicit with one Save for the whole settings page (current behavior), and the status says 'Saved'.
- **Data:** Existing `user_settings.haptics_enabled` and `soundscape`; proposed `cue_volume` 0 to 100 default 60, `alert_sound` boolean default true (placeholder migration).
- **API and events:** `GET` and `PUT /api/settings` with `hapticsEnabled` (exists); proposed `cueVolume`, `alertSound`.
- **UI:** Feedback section with 3 groups, a 44 px switch, 6 Test buttons, a volume slider, Reset buttons and a status line.
- **Repo placement:** `packages/core/src/haptics/settings.ts` (new), tests `packages/core/tests/settings.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] The switch saves and reloads as set.
  - [ ] Turning it off stops all 6 cues at once, without a reload.
  - [ ] A Test button plays its cue once and names it in text.
  - [ ] Reset restores haptics on, volume 60, alert sound on.
  - [ ] The page is searchable by the 4 words and every control is reachable by Tab.
- **Test plan:** Tests: existing in `settings-haptics.test.ts` (4): 'defaults to enabled (shipped behavior) until the user opts out', 'PUT persists hapticsEnabled: false; GET round-trips it', 'PUT persists hapticsEnabled: true again', 'zod rejects non-boolean values at the boundary'. New: `switch_applies_without_reload`, `test_button_plays_once_and_names_cue`, `test_button_when_off_says_off`, `reset_restores_defaults`, `volume_0_to_100_clamped`, `search_finds_by_vibration`, `tab_order_reading_order`, `status_text_saved`.
- **Sources:** `apps/web/src/platform/haptics.ts`, `apps/web/app/settings/page.tsx` (lines 395 to 510 and 833 to 850), `apps/web/src/server/handlers/settings/route.ts` and `apps/web/tests/settings-haptics.test.ts` (read).
- **Baseline:** `[~]` the haptics switch with saved state and 4 setting tests exist (verified); Test buttons, sounds and alerts groups, volume and Reset are `[ ]`; immediate apply is unverified in the lines read.
- **Arabic and RTL:** Labels exist in Arabic; the switch mirrors in right to left with its description on the start side.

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
