# 16.17 Battery, thermal and background execution limits

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `apps/web/tests/device-state.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what the app does when the device is hot, low on battery, or refuses to run it in the background. Performance budgets are 16.4 (PRF-001 to PRF-012); this file is about the operating system pushing back. Verified anchors: `apps/web/public/sw.js` for the service worker and `apps/native/src-tauri/capabilities/default.json` for the native side, which has no background task plugin. Research: `research/gap7-platform-accessibility-performance.md` (verified), `research/android-platform-07.md` (verified, provisional).

### BTH-001 Read the device state we are allowed to read

- **Parent / sub-features:** BTH-000 device limits. Children BTH-002 low battery, BTH-003 thermal, BTH-004 background pause, BTH-005 sync scheduling, BTH-006 interruption recovery, BTH-007 honest reporting, BTH-008 user control.
- **What it does:** The app reads battery level, charging state and thermal state where the platform exposes them, and uses them to decide what to defer.
- **Rules and edge cases:**
  1. Battery level and charging state are read on a platform that exposes them, and thermal state only where an official API exists.
  2. A platform without the API reports unknown, and every rule that depends on it is skipped rather than guessed.
  3. The state is read at most once a minute and on foreground.
  4. The values are used in memory only and never stored or sent.
  5. A reading that fails does not disable a feature; it falls back to normal behaviour.
  6. The rules that use the state are listed in one table in code.
  7. No feature is disabled permanently because of a device reading.
- **Data:** none.
- **API and events:** `getDeviceState()` in the native layer; no event.
- **UI:** the device state is not shown unless a rule is active, and then only as a line.
- **Repo placement:** `apps/web/src/platform/device-state.ts` (new), `apps/native/src-tauri/` battery plugin, tests `apps/web/tests/device-state.test.ts` (new).
- **Dependencies:** PRF-001, ODN-001.
- **Acceptance:**
  - [ ] Unknown is a distinct value from any real state.
  - [ ] A missing API skips its rule.
  - [ ] Values are never stored or sent.
  - [ ] A failed reading changes nothing.
- **Test plan:** unit on the fallback, manual on a platform without thermal API, check of the network payloads.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[~]` the reading rules are now owned by `apps/web/src/platform/device-state.ts` (verified by running, 5 cases in `apps/web/tests/device-state.test.ts`): `UNKNOWN_DEVICE_STATE` is a value of its own rather than zero, `shouldReadDeviceState` reads on foreground and at most once a minute otherwise, `DEVICE_STATE_PERSISTED` and `DEVICE_STATE_SENT` are both false so the values are held in memory only, `mergeReading` leaves the previous state in place when a reading fails, and `showsDeviceLine` is true only when a rule is acting. Still open: no native plugin reads the values and no surface calls this yet.
- **Arabic and RTL:** the active rule line follows interface direction.

### BTH-002 Low battery behaviour

- **Parent / sub-features:** BTH-001.
- **What it does:** Below a threshold and unplugged, the app stops background work it does not need, says so once, and keeps everything the user is doing working.
- **Rules and edge cases:**
  1. The threshold is 15 percent and is not user editable below 10 or above 30 (proposal).
  2. Background sync, prefetch, thumbnail generation and widget refresh pause.
  3. Reading, ink, capture and review keep working, including offline.
  4. One line in settings states the paused work and offers resume anyway.
  5. Resuming anyway lasts until the app is backgrounded, then the rule applies again.
  6. Charging restores normal behaviour within one minute, without a restart.
  7. A pause never drops queued writes; they wait for the next drain (ODN-005).
- **Data:** the threshold in local settings.
- **API and events:** reads the device state; event `device.battery_rule_active`.
- **UI:** a settings line naming what is paused and a resume anyway action.
- **Repo placement:** `packages/core/src/device/battery.ts` (new), tests `packages/core/tests/battery-rule.test.ts` (new).
- **Dependencies:** BTH-001, ODN-004, WDG-007.
- **Acceptance:**
  - [ ] The threshold applies only when unplugged.
  - [ ] Four background jobs pause and user work continues.
  - [ ] Charging restores behaviour within a minute.
  - [ ] Queued writes are never dropped.
- **Test plan:** unit on the rule, manual with a simulated low battery, plug and unplug check.
- **Sources:** our design.
- **Baseline:** `[~]` the rule is now owned by `packages/core/src/device/battery.ts` (verified by running, 7 cases in `packages/core/tests/battery-rule.test.ts`): `batteryRule` reduces background work at `LOW_BATTERY_THRESHOLD` (15) and only when unplugged, does nothing while charging and nothing when the platform will not say, `clampThreshold` keeps a chosen threshold between 10 and 30, `PAUSED_ON_LOW_BATTERY` names the work that pauses, `ALWAYS_WORKS` names reading, ink, capture, review and offline as never pausing, and the reduction is always resumable. Still open: the settings line and the resume action are not built, and nothing calls the rule yet.
- **Arabic and RTL:** the line follows interface language.

### BTH-003 Thermal pressure

- **Parent / sub-features:** BTH-001.
- **What it does:** When the device reports thermal pressure, the app reduces rendering cost before the system kills it, and the user is not left staring at a frozen screen.
- **Rules and edge cases:**
  1. On serious pressure, thumbnail rendering stops, animations are removed and live ink smoothing is simplified.
  2. On critical pressure, the app stops all background work and reduces the ink canvas to the current page only.
  3. The ink itself is never discarded or reduced in quality on disk; only the live rendering simplifies.
  4. A line appears only when a reduction is active, and it names what changed.
  5. Recovery is automatic and gradual, with the full pipeline returning in under a minute after pressure ends.
  6. A page that cannot render at all under pressure shows its strokes without smoothing rather than blank.
  7. The rules are listed in one table, with the reduction each state applies.
- **Data:** none.
- **API and events:** reads the device state; event `device.thermal_rule_active`.
- **UI:** one line naming the reduction, dismissible, plus a reduced rendering mode.
- **Repo placement:** `packages/core/src/device/thermal.ts` (new), `apps/web/src/ui/InkPad.tsx` (extend for a simplified render path), tests `packages/core/tests/thermal-rule.test.ts` (new).
- **Dependencies:** BTH-001, INK-001, PRF-003.
- **Acceptance:**
  - [ ] Serious and critical states apply the stated reductions.
  - [ ] Stored ink quality is unchanged.
  - [ ] Recovery returns to full rendering within a minute.
  - [ ] A page never renders blank under pressure.
- **Test plan:** unit on the reduction table, manual test under sustained load, visual check of the simplified render.
- **Sources:** `research/android-platform-07.md` (verified, provisional), `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[~]` the rule is now owned by `packages/core/src/device/thermal.ts` (verified by running, 5 cases in `packages/core/tests/thermal-rule.test.ts`): `thermalRule` draws the full path for `unknown` and `nominal`, starts the simplified path at `fair`, pauses `PAUSED_UNDER_PRESSURE` and says so at `serious`, and does not get worse at `critical`; `needsSimplifiedRender` is the one question a drawing surface asks. Still open: `apps/web/src/ui/InkPad.tsx` does not use the simplified path yet, and nothing reads a thermal state.
- **Arabic and RTL:** the reduction line follows interface language; rendering simplification is direction neutral.

### BTH-004 Background execution and the honest pause

- **Parent / sub-features:** BTH-001.
- **What it does:** When the platform suspends the app, in-progress work is checkpointed so nothing is lost and nothing is duplicated on resume.
- **Rules and edge cases:**
  1. A capture in progress is written to the local queue before the app can be suspended.
  2. An ink stroke in progress is committed on suspension, not left half stored.
  3. A reading position is saved on suspension and on background, not only on page change.
  4. A sync in progress records what completed, so resume continues rather than restarting.
  5. A voice recording continues only where the platform grants a background audio session, and otherwise stops cleanly with the audio kept.
  6. On resume the app re-reads the device state and the connection state once.
  7. Nothing is re-uploaded that already completed before suspension.
- **Data:** queue rows and position rows, no new tables.
- **API and events:** suspension and resume hooks in the native and web layers; events `app.suspended`, `app.resumed`.
- **UI:** no new surface; the states already exist per feature.
- **Repo placement:** `apps/web/src/platform/lifecycle.ts` (new), tests `apps/web/tests/lifecycle.test.ts` (new).
- **Dependencies:** BTH-001, CRL-002, INK-001, ODN-004.
- **Acceptance:**
  - [ ] A capture in progress survives suspension once, not twice.
  - [ ] Ink is committed on suspension.
  - [ ] A sync resumes rather than restarts.
  - [ ] A recording stops cleanly without a background session.
- **Test plan:** manual suspend during capture, ink, sync and recording on both platforms, check for duplicates.
- **Sources:** our design.
- **Baseline:** `[ ]` no lifecycle handling exists.
- **Arabic and RTL:** no direction-specific behavior.

### BTH-005 Scheduling background work fairly

- **Parent / sub-features:** BTH-001.
- **What it does:** Background work is scheduled with the platform's own mechanisms, in one queue with priorities, so two jobs never fight and the battery is not spent on low value work.
- **Rules and edge cases:**
  1. One scheduler holds every background job with a priority: capture queue, then sync, then thumbnails, then prefetch.
  2. Jobs run only in a window the platform grants, and a job that misses its window waits for the next.
  3. A job that fails three times backs off to hourly and says so in the job list.
  4. A user action that needs a job result promotes it to the front.
  5. Jobs never run when the device state rules say paused (BTH-002, BTH-003).
  6. The job list is visible in settings with state and last run.
  7. Cancelling a job removes it and its partial work.
- **Data:** `background_jobs` (id, kind, priority, state, attempts, last run), migration `057` (placeholder).
- **API and events:** the scheduler wraps the platform APIs; events `job.queued`, `job.ran`, `job.failed`.
- **UI:** a job list in settings with state and a cancel action.
- **Repo placement:** `packages/core/src/device/scheduler.ts` (new), `apps/worker/src/` (extend), tests `packages/core/tests/scheduler.test.ts` (new).
- **Dependencies:** BTH-002, BTH-003, ODN-004.
- **Acceptance:**
  - [ ] One queue with the stated priorities.
  - [ ] A missed window waits for the next.
  - [ ] A user action promotes its job.
  - [ ] Paused rules block every job.
- **Test plan:** unit on priority and backoff, manual check of the job list, cancel check.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no scheduler exists.
- **Arabic and RTL:** the job list follows interface direction.

### BTH-006 Recovering from a kill

- **Parent / sub-features:** BTH-001.
- **What it does:** After the system kills the app, reopening restores the last screen, the last position and the queue, with no duplicate work and no lost stroke.
- **Rules and edge cases:**
  1. The last route and its parameters are stored on background, so reopening returns there.
  2. A kill during an ink stroke keeps the strokes committed before the kill and drops only the uncommitted segment.
  3. A kill during a capture keeps the queued input with its input id (CRL-001), so the retry cannot duplicate.
  4. A kill during a sync resumes from the recorded checkpoint.
  5. The restore is offered as a line on the home screen when the app was killed during an important flow, and is not offered after a normal quit.
  6. Restoring never replays a completed write.
  7. A restore more than 24 hours old is dropped.
- **Data:** a small local snapshot of route and flow state.
- **API and events:** written on background; read on launch; event `app.restored`.
- **UI:** a restore line on the home screen with open and dismiss.
- **Repo placement:** `apps/web/src/platform/lifecycle.ts` (extend), tests `apps/web/tests/kill-recovery.test.ts` (new).
- **Dependencies:** BTH-004, CRL-001, DPL-003.
- **Acceptance:**
  - [ ] Reopening returns to the last screen.
  - [ ] Only the uncommitted stroke segment is lost.
  - [ ] No completed write is replayed.
  - [ ] A stale restore is dropped at 24 hours.
- **Test plan:** manual kill during four flows on both platforms, duplicate check, stale snapshot check.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore exists.
- **Arabic and RTL:** the restore line follows interface language.

### BTH-007 Telling the user the truth about background limits

- **Parent / sub-features:** BTH-001.
- **What it does:** The app states what it can and cannot do in the background on this device, so a missing reminder or a late sync is understood rather than mysterious.
- **Rules and edge cases:**
  1. A settings section names the background abilities on this platform in plain words.
  2. It states that reminders may be delayed by the system and that the app cannot guarantee exact delivery.
  3. It states which work needs the app open.
  4. It links the notification permission state and the battery rule state.
  5. The wording is per platform and is reviewed when a platform changes its policy.
  6. The app never claims background sync it does not have on a platform.
  7. The section is one screen, not a document.
- **Data:** none.
- **API and events:** none.
- **UI:** a background section in settings with three short paragraphs.
- **Repo placement:** `apps/web/app/settings/` (extend), tests `apps/web/tests/background-copy.test.ts` (new).
- **Dependencies:** BTH-005, DVP-006.
- **Acceptance:**
  - [ ] The section exists and differs per platform.
  - [ ] It states reminder delay honestly.
  - [ ] It links the two permission and battery states.
  - [ ] No platform is described with abilities it lacks.
- **Test plan:** review of the copy on three platforms, check of the links.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no background section exists.
- **Arabic and RTL:** the section follows interface language.

### BTH-008 A user override that is respected

- **Parent / sub-features:** BTH-001.
- **What it does:** The user can choose how much the app is allowed to do in the background, and the choice is applied and remembered per device.
- **Rules and edge cases:**
  1. Three modes exist: full, balanced and minimal.
  2. Balanced is the default and matches BTH-002 and BTH-003.
  3. Minimal stops all background work except the capture queue and the sync of the user's own edits.
  4. Full ignores the battery rule but never ignores thermal critical.
  5. The mode is per device and never synced.
  6. Changing the mode applies immediately and is stated in one line.
  7. The mode is named in the job list so a stopped job is explainable.
- **Data:** the mode in local settings.
- **API and events:** reads the mode in the scheduler and the device rules; event `device.mode_changed`.
- **UI:** a three way choice in the background settings with one line per mode.
- **Repo placement:** `packages/core/src/device/mode.ts` (new), tests `packages/core/tests/device-mode.test.ts` (new).
- **Dependencies:** BTH-002, BTH-003, BTH-005.
- **Acceptance:**
  - [ ] Three modes exist with the stated behaviour.
  - [ ] Full still respects thermal critical.
  - [ ] The mode stays on the device.
  - [ ] The job list names the mode.
- **Test plan:** unit on the mode table, manual switch on two devices, thermal critical check.
- **Sources:** our design.
- **Baseline:** `[ ]` no mode exists.
- **Arabic and RTL:** the choice follows interface direction.
