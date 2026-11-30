# 16.10 Device test matrix and release QA for native surfaces

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. CI already splits into parallel jobs (static, unit, e2e, UI shards on a production build) and the native workflow builds web, Windows and three Android variants (see area 22 for the pipeline itself). This file covers what must be run on real devices before a native release, and how results are recorded. Research: `../research/android-platform-07.md` (flagged provisional) and `../research/obsidian-inventory-17-mobile.md` (docs only).

### TST-001 Named device tiers and the test set

- **Parent / sub-features:** TST-000 device QA. Children TST-002 install matrix, TST-003 manual scripts.
- **What it does:** The project names three device tiers (low, mid, high) with one representative device each per platform, and every native release is checked on at least the low and mid tier.
- **Rules and edge cases:**
  1. Each tier records model, OS version, RAM and screen size.
  2. A tier is replaced when its OS stops receiving security updates, with the date recorded.
  3. The low tier is the floor for every performance budget in PRF-001.
  4. A release that cannot run on the low tier is a release blocker, not a note.
  5. The set is small on purpose: three Android, three iOS, one Windows, one macOS, one Linux profile.
- **Data:** a table in docs, no runtime data.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `docs/device-matrix.md` (new).
- **Dependencies:** PRF-001, UPD-002.
- **Acceptance:**
  - [ ] Three tiers are named per platform.
  - [ ] The low tier is used for budgets.
  - [ ] A low tier failure blocks a release.
  - [ ] Tier changes record a date and reason.
- **Test plan:** run one release against the matrix and record the results.
- **Sources:** our design; the CI job split is described in area 22.
- **Baseline:** `[ ]` no device matrix exists.
- **Arabic and RTL:** every tier also runs one Arabic session.

### TST-002 Install and upgrade path matrix

- **Parent / sub-features:** TST-001, UPD-002.
- **What it does:** Each release is tested on four paths: fresh install, upgrade from the previous stable, upgrade from the previous nightly, and rollback after a failed boot.
- **Rules and edge cases:**
  1. Fresh install runs the offline first run from UPD-008.
  2. Upgrade keeps documents, settings, positions and queued mutations.
  3. Upgrade from nightly to stable is tested because it is a downgrade.
  4. Rollback is tested with a deliberately broken test build.
  5. Each path records the time it took and the version before and after.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `docs/device-matrix.md` (new) with a results table.
- **Dependencies:** UPD-005, UPD-007, UPD-008.
- **Acceptance:**
  - [ ] Four paths run per release.
  - [ ] Queued mutations survive an upgrade.
  - [ ] Nightly to stable is covered.
  - [ ] Rollback is tested with a broken build.
- **Test plan:** run the four paths on Android and iOS, record times and versions.
- **Sources:** our design.
- **Baseline:** `[ ]` no install matrix exists.
- **Arabic and RTL:** one path per release runs in Arabic to catch locale migration issues.

### TST-003 Manual scripts for native-only behavior

- **Parent / sub-features:** TST-001.
- **What it does:** Scripts cover what automation cannot: back gesture, share sheet, keyboard insets, notification channels, background sync, widgets and lock screen capture.
- **Rules and edge cases:**
  1. Each script has a device, OS version, steps and expected result.
  2. A script that fails records a screenshot and the OS build.
  3. Scripts are run per release, not per commit.
  4. A script older than two releases is reviewed for drift.
  5. Each script names the entry id it verifies.
- **Data:** docs.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `docs/native-scripts/` (new).
- **Dependencies:** MOB-001, MOB-010, MOB-011, MOB-012.
- **Acceptance:**
  - [ ] Seven scripts exist.
  - [ ] Each names its entry id.
  - [ ] A failure records OS build and screenshot.
  - [ ] Scripts are reviewed every two releases.
- **Test plan:** run all seven on the mid tier, record results.
- **Sources:** our design.
- **Baseline:** `[ ]` no scripts exist.
- **Arabic and RTL:** two scripts run in Arabic: share sheet text and notification text.

### TST-004 Screen size and density coverage

- **Parent / sub-features:** TST-001, MOB-006.
- **What it does:** The shell is checked at four widths (360, 412, 768, 1024 logical px) and two densities, in both directions, for overflow, clipping and touch target size.
- **Rules and edge cases:**
  1. Each width has a fixture page list of 6 screens.
  2. The check asserts no horizontal scroll and no target under 44 px.
  3. A two-pane layout is required at 768 and above for list and detail screens.
  4. A screen that needs a different breakpoint records it in the layout tokens.
  5. Results are stored as screenshots per width and direction.
- **Data:** screenshot artifacts.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `apps/web/tests/breakpoints.test.ts` (new), screenshots under `apps/web/tests/screenshots/breakpoints/` (new).
- **Dependencies:** MOB-006, A11-008.
- **Acceptance:**
  - [ ] Four widths run with six screens each.
  - [ ] No horizontal scroll at any width.
  - [ ] Two-pane appears at 768 and above.
  - [ ] Screenshots exist per direction.
- **Test plan:** run the matrix, fix the first failures, keep baselines.
- **Sources:** our design.
- **Baseline:** `[ ]` no breakpoint tests exist.
- **Arabic and RTL:** each width runs in both directions.

### TST-005 Battery and thermal soak test

- **Parent / sub-features:** TST-001, PRF-010.
- **What it does:** A 2 hour soak runs review, reading, ink and sync in a loop on the low tier and records battery drop, thermal state and frame rate.
- **Rules and edge cases:**
  1. The soak records battery percent every 5 minutes and the thermal state when the platform reports it.
  2. A drop over 15 percent per hour is a failure (proposal).
  3. Frame rate under 45 fps for more than 30 seconds is recorded as a jank event.
  4. The soak runs once per release line, not per release.
  5. Results are attached to the release record.
- **Data:** soak log artifact.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `scripts/soak/soak.mjs` (new).
- **Dependencies:** PRF-010, PRF-003.
- **Acceptance:**
  - [ ] Battery is sampled every 5 minutes.
  - [ ] A 15 percent per hour drop fails.
  - [ ] Jank events over 30 seconds are recorded.
  - [ ] Results attach to the release.
- **Test plan:** run one soak on the low tier, review the log format.
- **Sources:** our design; numbers are proposals.
- **Baseline:** `[ ]` no soak test exists.
- **Arabic and RTL:** the soak includes an Arabic reading session.

### TST-006 Offline and flaky network device test

- **Parent / sub-features:** TST-001, PRF-012.
- **What it does:** A device run covers airplane mode, 2G-like latency, packet loss and a network switch from Wi-Fi to mobile data during a sync.
- **Rules and edge cases:**
  1. Each condition runs a fixed script: open, edit, review 3 cards, sync, close.
  2. No edit is lost in any condition.
  3. A switch during sync resumes without duplicating a mutation.
  4. The status line shows the right state within 1 second of a change.
  5. A failed sync retries with backoff and reports the next attempt time.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `docs/native-scripts/offline.md` (new).
- **Dependencies:** DSK-012, MOB-012.
- **Acceptance:**
  - [ ] No edit is lost in the four conditions.
  - [ ] A mid-sync switch does not duplicate a mutation.
  - [ ] The status line reacts within 1 second.
  - [ ] Retry shows the next attempt time.
- **Test plan:** run the script under each condition with a network shaping tool, record results.
- **Sources:** our design.
- **Baseline:** `[ ]` no offline device script exists.
- **Arabic and RTL:** one condition runs in Arabic to check the status line text.

### TST-007 Accessibility on device, not only in the browser

- **Parent / sub-features:** TST-001, A11-005.
- **What it does:** The native shell is checked with TalkBack and VoiceOver on the mid tier for the six core flows, because a webview can behave differently from a browser.
- **Rules and edge cases:**
  1. Each flow records the announcements at each step.
  2. A native control (share sheet, notification, permission prompt) is included in the flow.
  3. A difference from the browser result is recorded as a platform difference, not as a pass.
  4. Results feed the matrix in A11-005.
  5. A flow that fails on device but passes in the browser is a severity 1 bug.
- **Data:** results in docs.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `docs/a11y-scripts/native.md` (new).
- **Dependencies:** A11-005, A11-032.
- **Acceptance:**
  - [ ] Six flows run on TalkBack and VoiceOver.
  - [ ] Native controls are included.
  - [ ] Platform differences are recorded as such.
  - [ ] Results update the matrix.
- **Test plan:** run the flows, record announcements, update the matrix.
- **Sources:** our design.
- **Baseline:** `[ ]` no native accessibility script exists.
- **Arabic and RTL:** two flows run in Arabic per platform.

### TST-008 Crash and error reporting on native builds

- **Parent / sub-features:** TST-001.
- **What it does:** A native crash writes a local report with the build, OS, last action and a stack, and the user can choose to send it. Nothing is sent by default.
- **Rules and edge cases:**
  1. The report is written to the app data directory and capped at 5 files.
  2. Sending requires an explicit action that shows what will be sent.
  3. The report never contains document content, only ids and action names.
  4. A crash on startup is written before the UI initializes.
  5. Reports older than 30 days are deleted.
- **Data:** crash files on disk.
- **API and events:** native crash hook (new), `POST /api/crash-report`.
- **UI:** crash dialog with a "send report" action and a preview.
- **Repo placement:** native `apps/native/src-tauri/src/crash.rs` (new), tests `apps/native/src-tauri/tests/crash_report.rs` (new).
- **Dependencies:** PRF-002.
- **Acceptance:**
  - [ ] A report is written locally on crash.
  - [ ] Nothing is sent by default.
  - [ ] No content appears in the report.
  - [ ] Startup crashes are captured.
- **Test plan:** force a crash in a test build, inspect the report, manual send.
- **Sources:** our design; no third party crash service is a dependency.
- **Baseline:** `[ ]` no crash reporting exists.
- **Arabic and RTL:** the dialog is translated and the report stays English for developers.

### TST-009 Native build verification before release

- **Parent / sub-features:** TST-001, area 22.
- **What it does:** A release build is verified for signature, version, permissions, size and the absence of debug flags before it is published.
- **Rules and edge cases:**
  1. The signature is checked against the expected certificate.
  2. The version matches the release tag.
  3. The permission list matches the manifest in the repo.
  4. The build size is within 5 percent of the previous release or the difference is explained.
  5. A debug flag or a dev menu in a release build fails the check.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `scripts/verify-build.mjs` (new), wired into `.github/workflows` (existing).
- **Dependencies:** UPD-002, UPD-006.
- **Acceptance:**
  - [ ] Signature is verified.
  - [ ] Version matches the tag.
  - [ ] Permissions match the manifest.
  - [ ] Debug flags fail the check.
- **Test plan:** run the script on the current builds and on a deliberately wrong build.
- **Sources:** our design.
- **Baseline:** `[ ]` no verification script exists.
- **Arabic and RTL:** no direction-specific behavior.

### TST-010 Device QA record per release

- **Parent / sub-features:** TST-001.
- **What it does:** Each release stores one record: device matrix results, script results, soak result, accessibility results and the open issues with severity.
- **Rules and edge cases:**
  1. The record links artifacts rather than embedding them.
  2. A release with a missing record is not published.
  3. The record is a markdown file committed with the release notes.
  4. A severity 1 issue blocks the record from being marked complete.
  5. The record states which tiers were skipped and why.
- **Data:** docs file per release.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `docs/releases/` (new).
- **Dependencies:** TST-002, TST-005, TST-007.
- **Acceptance:**
  - [ ] The record exists per release.
  - [ ] It links artifacts.
  - [ ] A severity 1 issue blocks completion.
  - [ ] Skipped tiers are named with a reason.
- **Test plan:** create the record for one release and review the template.
- **Sources:** our design.
- **Baseline:** `[ ]` no release record exists.
- **Arabic and RTL:** the record states whether the Arabic runs passed.
