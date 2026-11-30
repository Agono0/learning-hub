# 25. Platform-specific: crashes and diagnostics

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per crash and diagnostics concern. Content redaction follows DISC-016; these entries cover platform mechanics.

### PLAT-300 Crash capture and opt-in reporting

- **Parent / sub-features:** PLAT-040, PLAT-001, PLAT-020.
- **What it does:** What happens when the app crashes on any platform.
- **Rules and edge cases:**
  1. Crash capture is local by default: a crash writes a local report the user can include in a diagnostics export (LSYN-040); nothing uploads automatically (new rule).
  2. If a remote crash service is ever adopted it is opt-in per device with a preview of a sample report; until then no crash leaves the device (new rule).
  3. Reports strip user content: stack frames, device class, OS version, app version only; file names and data strings are redacted (new rule).
  4. A crash-loop detector (proposal: 3 crashes in 5 minutes) offers safe mode with sync and discovery disabled (new rule).
- **Data:** Local crash reports with a rolling cap (proposal 10).
- **API and events:** None external.
- **UI:** Safe-mode offer.
- **Repo placement:** Platform crash handlers (`unknown`: confirm locations).
- **Dependencies:** LSYN-040, DISC-016.
- **Acceptance:**
  - [ ] No automatic upload path exists.
  - [ ] Crash loops offer safe mode.
- **Test plan:** Forced-crash walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Safe-mode copy localized.

### PLAT-301 Web error boundaries

- **Parent / sub-features:** PLAT-080.
- **What it does:** Containing render failures in the web app.
- **Rules and edge cases:**
  1. Every major surface has an error boundary: a failed pane never blanks the whole app (new rule).
  2. Boundary fallbacks offer retry and report-via-diagnostics, and preserve unsaved input where the framework allows (new rule).
  3. A boundary catch logs to the local diagnostics log with the component name, never the content (LSYN-039 pattern).
  4. Repeated boundary failures on one surface disable that surface for the session with a named notice (new rule).
- **Data:** None persisted.
- **API and events:** Boundary log lines.
- **UI:** Fallback cards.
- **Repo placement:** `apps/web` (existing, extend).
- **Dependencies:** PLAT-300.
- **Acceptance:**
  - [ ] A pane failure never blanks the app.
  - [ ] Repeat failures disable the surface with a notice.
- **Test plan:** Fault injection per surface.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fallback copy localized.

### PLAT-302 Native crash behavior on desktop

- **Parent / sub-features:** PLAT-300, PLAT-040, PLAT-060.
- **What it does:** When the native shell itself crashes.
- **Rules and edge cases:**
  1. A native crash relaunches the app once automatically; a second crash within proposal 5 minutes stays closed and shows the crash report on next manual launch (new rule).
  2. Unsaved webview state is restored from the last autosave; the app never claims to restore what it did not save (new rule).
  3. The relaunch never re-opens an unlocked session without the lock state it had (PLAT-220; new rule).
  4. Crash report file names carry the app version and date only, no device identifiers (aligns with LSYN-040 rule 4).
- **Data:** Crash count in memory plus persisted flag.
- **API and events:** None.
- **UI:** Relaunch notice.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** PLAT-300, PLAT-220.
- **Acceptance:**
  - [ ] Relaunch preserves lock state.
  - [ ] Second crash stays closed.
- **Test plan:** Forced native crash walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-303 Background task failure surfaces

- **Parent / sub-features:** PLAT-003, PLAT-021.
- **What it does:** What the user sees when background work fails on mobile.
- **Rules and edge cases:**
  1. Background sync failures are silent unless they repeat: proposal 3 consecutive failures surface one in-app notice, never a notification storm (new rule).
  2. The notice names the likely cause class (network, battery restrictions, account) with one action each (new rule).
  3. Battery-restriction causes link to the platform's exemption flow once per install (aligns with PLAT-003 and PLAT-021).
  4. Failures log with stage and cause class only (LSYN-039 pattern).
- **Data:** Failure counters in memory.
- **API and events:** None.
- **UI:** In-app notice.
- **Repo placement:** Platform background schedulers (`unknown`: confirm locations).
- **Dependencies:** PLAT-003, PLAT-021.
- **Acceptance:**
  - [ ] Three failures produce exactly one notice.
- **Test plan:** Failure injection per cause class.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.
