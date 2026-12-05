# 25. Platform: window management edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per window-management failure mode. Basics live in 03-windows, 04-macos-linux and 19-window (PLAT-042, PLAT-240, PLAT-243); these entries cover persistence corruption, monitor topology changes, multi-window races and platform-specific windowing quirks.

### PLAT-882 Corrupt window state recovery

- **Parent / sub-features:** PLAT-042, PLAT-240.
- **What it does:** Saved window geometry that no longer applies.
- **Rules and edge cases:**
  1. Persisted geometry validates against current displays before applying (aligns with PLAT-240) (new rule).
  2. Off-screen or zero-size saved states fall back to defaults, never restore blindly (new rule).
  3. Corrupt state files reset to defaults and log a support-visible event (aligns with LSYN-135-class recovery) (new rule).
  4. Restored windows always land fully visible on some connected display (new rule).
- **Data:** Window state records.
- **API and events:** None.
- **UI:** Window placement.
- **Repo placement:** `apps/desktop/` window layer (`unknown`).
- **Dependencies:** PLAT-042, PLAT-240.
- **Acceptance:**
  - [ ] No window ever restores off-screen.
- **Test plan:** Corrupt-state matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-883 Monitor topology changes

- **Parent / sub-features:** PLAT-044, PLAT-243.
- **What it does:** Displays connecting, disconnecting and rearranging.
- **Rules and edge cases:**
  1. Windows on a disconnected display migrate to the primary display within a bound (proposal: 1s) (new rule).
  2. DPI changes re-layout without clipping (aligns with PLAT-430 display rules) (new rule).
  3. Focus-mode locked windows across monitors follow PLAT-044 and re-assert after topology changes (new rule).
  4. Topology churn (docks, hubs) debounces before re-layout (proposal: 500ms) (new rule).
- **Data:** Display records.
- **API and events:** None.
- **UI:** Layout.
- **Repo placement:** `apps/desktop/` window layer (`unknown`).
- **Dependencies:** PLAT-044, PLAT-243, PLAT-430.
- **Acceptance:**
  - [ ] Unplugging a monitor never strands a window.
- **Test plan:** Topology matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-884 Multi-window race conditions

- **Parent / sub-features:** PLAT-243.
- **What it does:** Two windows editing the same state.
- **Rules and edge cases:**
  1. Cross-window edits serialize through the same store, never through UI events (aligns with PLAT-243) (new rule).
  2. Closing the last window during an active operation follows the operation's cancel-or-continue rule (new rule).
  3. Window focus races during notifications resolve deterministically (aligns with PLAT-140 timing rules) (new rule).
  4. State divergence between windows is tested and never silently picked (aligns with LSYN-008 merge discipline) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Windows.
- **Repo placement:** `apps/desktop/` window layer (`unknown`).
- **Dependencies:** PLAT-243, PLAT-140, LSYN-008.
- **Acceptance:**
  - [ ] Multi-window edits never corrupt state.
- **Test plan:** Concurrency matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-885 Fullscreen and presentation conflicts

- **Parent / sub-features:** PLAT-084.
- **What it does:** Fullscreen states fighting each other.
- **Rules and edge cases:**
  1. Focus fullscreen and OS fullscreen compose per PLAT-084, never stack invisibly (new rule).
  2. Screen wake lock releases on every exit path including crashes (aligns with PLAT-084) (new rule).
  3. Presentation mode on a second display does not steal focus from the primary (new rule).
  4. Exiting fullscreen restores prior geometry per PLAT-240 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Fullscreen states.
- **Repo placement:** `apps/desktop/` window layer (`unknown`).
- **Dependencies:** PLAT-084, PLAT-240.
- **Acceptance:**
  - [ ] Fullscreen exits always restore.
- **Test plan:** Fullscreen matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-886 Single-instance deep-link routing

- **Parent / sub-features:** PLAT-048.
- **What it does:** Deep links landing in a running instance.
- **Rules and edge cases:**
  1. Deep links to a running instance route to the correct window or open one per PLAT-048 (new rule).
  2. Links arriving during startup queue until the router is ready (new rule).
  3. Malformed links fail closed with a logged event, never a crash (aligns with DISC-105 malformed-input discipline) (new rule).
  4. Link storms rate-limit per source (proposal: 10 per second) (new rule).
- **Data:** Pending link queue.
- **API and events:** None.
- **UI:** Routing behavior.
- **Repo placement:** `apps/desktop/` shell layer (`unknown`).
- **Dependencies:** PLAT-048, DISC-105.
- **Acceptance:**
  - [ ] No deep link is ever lost or double-handled.
- **Test plan:** Link timing matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-887 ChromeOS windowing quirks

- **Parent / sub-features:** PLAT-462.
- **What it does:** ChromeOS window states beyond desktop norms.
- **Rules and edge cases:**
  1. ChromeOS lifecycle suspends resume per PLAT-462 without losing edits (new rule).
  2. Tablet-mode transitions re-layout within the same size-class rules as PLAT-027 (new rule).
  3. Virtual desk switches preserve window state per PLAT-240 rules (new rule).
  4. Android-container window limits degrade honestly per PLAT-727-class rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Layouts.
- **Repo placement:** `apps/desktop/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-462, PLAT-027, PLAT-240, PLAT-727.
- **Acceptance:**
  - [ ] ChromeOS mode switches never lose state.
- **Test plan:** ChromeOS matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-888 macOS window tabbing and spaces

- **Parent / sub-features:** PLAT-061.
- **What it does:** macOS-native window grouping.
- **Rules and edge cases:**
  1. Native tabbed windows share state per the multi-window rules in PLAT-884 (new rule).
  2. Mission Control and Spaces moves preserve state per PLAT-240 (new rule).
  3. Menu-bar-only mode follows PLAT-061 and never orphans hidden windows (new rule).
  4. Fullscreen-space transitions restore geometry per PLAT-885 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** macOS windowing.
- **Repo placement:** `apps/native/` macOS layer (`unknown`).
- **Dependencies:** PLAT-061, PLAT-240, PLAT-884, PLAT-885.
- **Acceptance:**
  - [ ] macOS window grouping never loses state.
- **Test plan:** macOS matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-889 Window state telemetry limits

- **Parent / sub-features:** PLAT-042, PLAT-240.
- **What it does:** What window telemetry may record.
- **Rules and edge cases:**
  1. Window telemetry records geometry and display counts only, never titles or content (aligns with DISC-075-class no-telemetry rules) (new rule).
  2. Telemetry buffers follow the bounds in LSYN-143 and LSYN-145 (new rule).
  3. Opt-out mid-session follows LSYN-144 (new rule).
  4. Retention follows LSYN-176 (new rule).
- **Data:** Telemetry records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/desktop/` diagnostics layer (`unknown`).
- **Dependencies:** PLAT-042, PLAT-240, LSYN-143, LSYN-144, LSYN-145, LSYN-176.
- **Acceptance:**
  - [ ] Window telemetry never captures content.
- **Test plan:** Telemetry audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
