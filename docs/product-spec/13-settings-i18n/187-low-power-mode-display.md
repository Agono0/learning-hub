# 13.187 Low-power mode display and behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LMP-001, LMP-002, LMP-003, LMP-004, LMP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LMP block: how the app responds to the device's low-power state and its own battery-saver setting, which effects pause, and what the learner sees. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LMP-001 Low-power response contract

- **Parent / sub-features:** Parent surface: Settings -> Battery -> Power saver.
- **What it does:** the app reduces its power use when the device reports low-power mode or the app's own power saver is on; the response set is fixed and documented.
- **Rules and edge cases:**
  1. The response set: background sync pauses, animations simplify, and media prefetch stops; the set lists in help.
  2. Foreground reading and editing never degrade; content stays fully usable, stated.
  3. The app's own power saver toggles in settings independently of the device state; default follows the device.
  4. The response applies within a documented short delay after the state changes.
  5. Leaving low-power restores normal behavior automatically, tested.
- **Data:** Per-device saver flag.
- **API and events:** Local persistence.
- **UI:** Power saver settings.
- **Repo placement:** Settings -> Battery; global behavior.
- **Dependencies:** STG-001, SYN-001.
- **Acceptance:**
  - [ ] Response set (manual scripted pass).
  - [ ] Restore behavior (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform power-management knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings strings localize.

### LMP-002 Sync behavior under power saver

- **Parent / sub-features:** Parent surface: Settings -> Battery -> Power saver.
- **What it does:** under power saver, background sync pauses while manual and on-open sync still work; the learner can always force a sync.
- **Rules and edge cases:**
  1. Background sync timers pause; opening the app still syncs on open, documented.
  2. A manual sync control remains available everywhere it normally appears (SYN rules).
  3. Pending outbound changes queue normally and show their queued state honestly.
  4. The sync status line notes when power saver is the reason for paused background sync, tested.
  5. Large media sync waits for normal power unless the learner approves it (BAK rules).
- **Data:** Sync queue rows.
- **API and events:** Sync.
- **UI:** Sync status line.
- **Repo placement:** Settings -> Battery; sync surfaces.
- **Dependencies:** BAK-001, LMP-001, SYN-001.
- **Acceptance:**
  - [ ] Pause and resume (integration test).
  - [ ] Status wording (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design; platform knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Status strings localize.

### LMP-003 Visual changes under power saver

- **Parent / sub-features:** Parent surface: Settings -> Battery -> Power saver.
- **What it does:** visual effects simplify under power saver: motion reduces and live previews pause; the changes follow a fixed list, not per-surface improvisation.
- **Rules and edge cases:**
  1. The list: ambient animations stop, live thumbnails freeze to static, and parallax effects disable; documented in help.
  2. The simplified rendering meets the same contrast and readability rules (ACC), tested.
  3. Reduced-motion settings combine with power saver: the stricter wins, documented.
  4. No content hides under power saver; only decorative motion changes, enforced.
  5. Surfaces never show a persistent low-power banner; the state lives in settings and the sync line only.
- **Data:** None.
- **API and events:** None.
- **UI:** Simplified effects.
- **Repo placement:** Global rendering.
- **Dependencies:** ACC-001, LMP-001, THB-001.
- **Acceptance:**
  - [ ] Effect list (manual scripted pass).
  - [ ] No content hiding (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### LMP-004 Power saver and media capture

- **Parent / sub-features:** Parent surface: Settings -> Battery -> Power saver.
- **What it does:** media capture and long recordings warn when power saver is on, since capture pauses can lose content; the warning appears before starting.
- **Rules and edge cases:**
  1. Starting an audio recording under power saver shows a one-line note that background capture may pause if the screen sleeps, with the choice to proceed.
  2. The note appears once per capture session, not repeatedly, tested.
  3. Ongoing recordings show their state honestly if the device throttles capture, documented.
  4. The app never disables capture outright under power saver, stated.
  5. Help documents the interaction of capture, screen lock and power saver per platform.
- **Data:** None.
- **API and events:** None.
- **UI:** Capture note.
- **Repo placement:** Audio capture; media capture.
- **Dependencies:** AUR-001, LMP-001, SND-001.
- **Acceptance:**
  - [ ] Note display (UI test).
  - [ ] Once-per-session (UI test).
- **Test plan:** UI.
- **Sources:** Platform capture knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Capture note localizes.

### LMP-005 Power state honesty in stats

- **Parent / sub-features:** Parent surface: Settings -> Battery -> Power saver.
- **What it does:** where stats or logs reference time, power-saver pauses never distort durations the learner sees; the docs state how pauses count.
- **Rules and edge cases:**
  1. Focus and reading timers count active time only; power-saver background pauses neither add nor subtract time, documented.
  2. Sync history entries note power-saver deferrals as their cause where relevant (LMP-002).
  3. No surface blames the learner for power-related delays; copy review enforces neutral wording.
  4. Battery impact claims in help avoid numbers the team cannot measure, marked [unverified] where estimates appear.
  5. The behaviors list in the battery help article.
- **Data:** Timer rows.
- **API and events:** Local persistence.
- **UI:** Stats surfaces.
- **Repo placement:** Stats; help.
- **Dependencies:** FCS-001, LMP-001, MTR-001.
- **Acceptance:**
  - [ ] Timer behavior (unit test).
  - [ ] Copy review (release process check).
- **Test plan:** Unit; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Stats labels localize.
