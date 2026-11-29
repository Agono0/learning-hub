# 25. Platform-specific: window and shell behavior

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per desktop shell concern. Anchor: `apps/native/src-tauri/tauri.conf.json` (read at baseline).

### PLAT-240 Window state persistence

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Remembering window size, position and display across launches.
- **Rules and edge cases:**
  1. Size, position and display identity persist per device and restore on launch (new rule).
  2. A saved position that lands off-screen (display disconnected) falls back to the primary display centered; the app never opens invisible (new rule).
  3. Maximized and fullscreen states restore as such; a fullscreen restore on macOS uses the native fullscreen space (new rule).
  4. State saves on close and on move or resize end, throttled to proposal once per 2 seconds during drags (new rule).
- **Data:** Window state in per-device settings (`new`).
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/src/` (`unknown`: confirm window-state module).
- **Dependencies:** PLAT-040, PLAT-060.
- **Cross-references:** Overlapping but distinct: PLAT-042 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Off-screen saved positions fall back visibly.
- **Test plan:** Display-disconnect walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-241 Single instance behavior

- **Parent / sub-features:** PLAT-040.
- **What it does:** What a second launch of the desktop app does.
- **Rules and edge cases:**
  1. The desktop app is single-instance: a second launch focuses the existing window and passes any deep link to it (new rule; Tauri single-instance plugin, unverified whether currently enabled in `tauri.conf.json`).
  2. A deep link arriving at a locked instance queues until unlock, then continues (aligns with PLAT-203 rule 3).
  3. CLI invocations are separate processes and unaffected (PLAT-104).
  4. A crashed first instance leaves a stale single-instance marker; the next launch detects the stale marker, starts fresh and logs the recovery (new rule).
- **Data:** None.
- **API and events:** Deep link forward to the running instance.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** PLAT-201, PLAT-203.
- **Acceptance:**
  - [ ] Second launch focuses and forwards.
- **Test plan:** Second-launch walkthrough with a deep link.
- **Sources:** Tauri single-instance convention; enablement unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-242 Tray and menu bar behavior

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** System tray on Windows and Linux, menu bar extra on macOS.
- **Rules and edge cases:**
  1. The tray shows sync status at a glance and offers quick actions: open, sync now, lock, quit (proposal set).
  2. Closing the window keeps the app in the tray only when the user enabled "keep running in background"; default is quit on close (new rule; surprising persistence is worse than surprising quit).
  3. The tray icon reflects the lock state (PLAT-220): a locked app shows the locked icon (new rule).
  4. Linux tray support degrades silently where the desktop environment lacks a tray protocol (new rule).
- **Data:** Background-running setting per device (`new`).
- **API and events:** None.
- **UI:** Tray menu.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** PLAT-220.
- **Acceptance:**
  - [ ] Default close quits the app.
  - [ ] Locked state shows in the icon.
- **Test plan:** Tray walkthroughs per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Tray menu localized.

### PLAT-243 Multi-window behavior

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Whether the desktop app supports multiple windows.
- **Rules and edge cases:**
  1. v1 is single-window; secondary windows open only as transient sheets (pairing, conflict resolution) owned by the main window (scope rule).
  2. A sheet never outlives its parent window; closing the main window closes its sheets (new rule).
  3. All windows share one webview state; there is no second independent session (new rule).
  4. Sheets open centered on their parent window; a parent on a disconnected display re-centers per PLAT-240 rule 2 before the sheet appears (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Sheets.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-240.
- **Acceptance:**
  - [ ] Sheets never outlive the main window.
- **Test plan:** Sheet lifecycle test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
