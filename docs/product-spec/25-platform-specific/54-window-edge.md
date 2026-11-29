# 25. Platform specific: window and display edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per windowing failure mode. Window basics live in 19-window-and-shell; these entries cover displays changing under a running app.

### PLAT-562 Disconnected display recovery

- **Parent / sub-features:** 19-window-and-shell.
- **What it does:** A monitor vanishing with windows on it.
- **Rules and edge cases:**
  1. Windows on a disconnected display move to the primary display on next show (aligns with PLAT-240 rule 2).
  2. Saved window positions validate against current displays before restore (new rule).
  3. Fullscreen on a disconnected display exits fullscreen on the primary (new rule).
  4. No content ever lives on a phantom display (new rule).
- **Data:** Window geometry records.
- **API and events:** Display change events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` window layer (`unknown`).
- **Dependencies:** PLAT-240.
- **Acceptance:**
  - [ ] Unplugging a display never strands a window.
- **Test plan:** Display disconnect with windows open.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-563 DPI and scale factor changes

- **Parent / sub-features:** PLAT-562.
- **What it does:** Moving windows between displays with different scaling.
- **Rules and edge cases:**
  1. Windows re-render crisply on DPI change; no bitmap stretching (new rule).
  2. Dragging across mixed-DPI displays keeps pointer and content aligned (unverified per platform toolkit) (new rule).
  3. Text metrics re-measure on scale change; layouts never clip (new rule).
  4. Scale changes during dialogs keep them usable (new rule).
- **Data:** None.
- **API and events:** DPI change events.
- **UI:** All surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-562.
- **Acceptance:**
  - [ ] Mixed-DPI dragging never misaligns.
- **Test plan:** Mixed-DPI display rig.
- **Sources:** Toolkit behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL layouts re-measure correctly.

### PLAT-564 Display sleep and wake

- **Parent / sub-features:** PLAT-562.
- **What it does:** Screens sleeping while the app runs.
- **Rules and edge cases:**
  1. Display sleep pauses rendering work; sync continues per background rules (folder 26, 42-background-limits) (new rule).
  2. Wake revalidates display topology per PLAT-562 (new rule).
  3. Wake never flashes stale frames; the first presented frame is current (new rule).
  4. Video or call keep-awake is never requested by the app itself (new rule).
- **Data:** None.
- **API and events:** Power events.
- **UI:** None.
- **Repo placement:** Shared (`unknown`).
- **Dependencies:** PLAT-562.
- **Acceptance:**
  - [ ] Sleep-wake cycles never corrupt rendering.
- **Test plan:** Sleep cycle testing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-565 Fullscreen transitions

- **Parent / sub-features:** 19-window-and-shell.
- **What it does:** Entering and leaving fullscreen.
- **Rules and edge cases:**
  1. Fullscreen entry and exit preserve scroll position and selection (new rule).
  2. macOS native fullscreen creates its own space per platform convention (new rule).
  3. Dialogs during fullscreen stay on the fullscreen space (new rule).
  4. Esc exits fullscreen only when no modal consumes it first (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Fullscreen surfaces.
- **Repo placement:** `apps/native/src-tauri` window layer (`unknown`).
- **Dependencies:** 19-window-and-shell entries.
- **Acceptance:**
  - [ ] Transitions never lose editing state.
- **Test plan:** Fullscreen transition matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-566 Virtual desktops and Spaces

- **Parent / sub-features:** PLAT-565.
- **What it does:** Windows across virtual desktops.
- **Rules and edge cases:**
  1. Activation from a notification or deep link switches to the window's desktop where the platform supports it (unverified per platform) (new rule).
  2. New windows open on the current desktop, not a remembered one (new rule).
  3. All-desktops pin state persists if the user sets it (new rule).
  4. Desktop switches never reset scroll or selection (new rule).
- **Data:** Window placement.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` window layer (`unknown`).
- **Dependencies:** PLAT-565.
- **Acceptance:**
  - [ ] Activation lands on the right desktop.
- **Test plan:** Multi-desktop activation test.
- **Sources:** Platform support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-567 Stage Manager and tiling interactions

- **Parent / sub-features:** PLAT-566.
- **What it does:** macOS Stage Manager and OS window tiling.
- **Rules and edge cases:**
  1. Stage Manager grouping treats app windows per platform defaults; the app adds no custom behavior (unverified per macOS version) (new rule).
  2. OS tiling (snap layouts, tiling WMs) never breaks minimum window sizes (aligns with 33-large-screens) (new rule).
  3. Minimum sizes enforce gracefully: tiling below the minimum clips with scroll, never crashes (new rule).
  4. Linux tiling WM behavior is documented in 43-linux-distros notes (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** `apps/native/src-tauri` window layer (`unknown`).
- **Dependencies:** PLAT-566.
- **Acceptance:**
  - [ ] Tiling below minimum size degrades to scroll.
- **Test plan:** Tiling matrix per platform.
- **Sources:** Stage Manager behavior unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL tiling verified.

### PLAT-568 Minimize and restore fidelity

- **Parent / sub-features:** PLAT-565.
- **What it does:** Minimized windows coming back.
- **Rules and edge cases:**
  1. Restore from minimize returns the exact prior state: scroll, selection, undo stack (new rule).
  2. Long-minimized windows revalidate data freshness on restore (new rule).
  3. Minimize-to-tray follows the tray rules in 19-window-and-shell (new rule).
  4. Restore animations honor reduced motion (PLAT-490) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` window layer (`unknown`).
- **Dependencies:** PLAT-490, PLAT-565.
- **Acceptance:**
  - [ ] Restore is byte-identical in state.
- **Test plan:** Minimize-restore matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-569 Multi-window state coherence

- **Parent / sub-features:** 19-window-and-shell.
- **What it does:** Several windows onto one vault.
- **Rules and edge cases:**
  1. All windows reflect the same vault state within one frame of any change (new rule).
  2. Closing one window never closes others or loses their state (new rule).
  3. Per-window state (scroll, selection) is per window; vault state is shared (new rule).
  4. The last-closing window triggers per-platform quit-or-keep-running rules (19-window-and-shell) (new rule).
- **Data:** Per-window state.
- **API and events:** None.
- **UI:** All windows.
- **Repo placement:** `apps/native/src-tauri` window layer (`unknown`).
- **Dependencies:** 19-window-and-shell entries.
- **Acceptance:**
  - [ ] Edits in one window appear in all immediately.
- **Test plan:** Multi-window editing rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL windows coherent.
