# 16.23 Desktop shell and window management

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the desktop menu, window state, tray, file open, hotkey and updates. Core desktop is 16.3.

### WNM-001 Desktop menu bar and commands

- **Parent / sub-features:** WNM-000 desktop shell. Children WNM-002 to WNM-008.
- **What it does:** The desktop app has a native menu bar with every main command and its shortcut.
- **Rules and edge cases:**
  1. Menus: File, Edit, View, Go, Window, Help.
  2. Each item shows its shortcut from the registry.
  3. Disabled items show why in a tooltip.
  4. Commands are the same set as the command palette.
  5. Menus are labeled for screen readers.
  6. A test compares menu items to the registry.
- **Data:** none.
- **API and events:** none.
- **UI:** menu bar.
- **Repo placement:** `packages/core/src/desktop/menu.ts` (new), tests `packages/core/tests/menu.test.ts` (new)
- **Dependencies:** DSK-001, PSG-001
- **Acceptance:**
  - [ ] Six menus exist.
  - [ ] Shortcuts match registry.
  - [ ] Disabled items explain.
  - [ ] Test compares menu and registry.
- **Test plan:** unit.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-002 Window state and restore

- **Parent / sub-features:** WNM-001.
- **What it does:** Window size, position and open documents are restored on launch, and an off screen window is brought back.
- **Rules and edge cases:**
  1. State is saved on close and every 30 seconds.
  2. A monitor that is gone moves the window to the primary one.
  3. Restore opens the last documents but not drafts silently.
  4. A setting turns restore off.
  5. Corrupt state resets to default.
  6. State is local only.
- **Data:** local file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/desktop/window-state.ts` (new), tests `packages/core/tests/window-state.test.ts` (new)
- **Dependencies:** WNM-001
- **Acceptance:**
  - [ ] State saves and restores.
  - [ ] Missing monitor handled.
  - [ ] Setting works.
  - [ ] Corrupt state resets.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-003 Tray and background behavior

- **Parent / sub-features:** WNM-001.
- **What it does:** Closing the window can hide the app to the tray for reminders, with a clear sign and a quit item.
- **Rules and edge cases:**
  1. Hide to tray is a setting, off by default.
  2. The tray shows state: idle, syncing, error.
  3. Quit is always in the tray menu.
  4. Reminders still fire while hidden within OS limits.
  5. The first hide explains what happens.
  6. The app never starts at login unless asked.
- **Data:** prefs.
- **API and events:** none.
- **UI:** tray icon.
- **Repo placement:** `packages/core/src/desktop/tray.ts` (new), tests `packages/core/tests/tray.test.ts` (new)
- **Dependencies:** DSK-001, NFH-001
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Quit exists.
  - [ ] State shown.
  - [ ] No login start by default.
- **Test plan:** manual.
- **Sources:** platform tray APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-004 File associations and open with

- **Parent / sub-features:** WNM-001.
- **What it does:** The desktop app can open supported files from the OS and send them to ingest.
- **Rules and edge cases:**
  1. Types: pdf, epub, md, txt (proposal).
  2. Opening shows a confirm of what will be added.
  3. Large files follow the file rules.
  4. Unsupported types are refused with a reason.
  5. Drag onto the window does the same.
  6. No file is uploaded before confirm.
- **Data:** none until confirm.
- **API and events:** event `ingest.file_opened`.
- **UI:** a confirm dialog.
- **Repo placement:** `packages/core/src/desktop/open-with.ts` (new), tests `packages/core/tests/open-with.test.ts` (new)
- **Dependencies:** DSK-001, CAP-005
- **Acceptance:**
  - [ ] Four types open.
  - [ ] Confirm before upload.
  - [ ] Refusals say why.
  - [ ] Drag works.
- **Test plan:** manual.
- **Sources:** `packages/core/src/ingest.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-005 Global quick capture hotkey

- **Parent / sub-features:** WNM-001.
- **What it does:** A system wide shortcut opens a small capture window from any app.
- **Rules and edge cases:**
  1. The shortcut is user set; none by default.
  2. The window opens focused with the clipboard offered, not inserted.
  3. Escape closes without saving.
  4. Save sends to the inbox and closes.
  5. Conflicts with other apps are reported.
  6. Works when the main window is hidden.
- **Data:** prefs.
- **API and events:** event `capture.created`.
- **UI:** a small window.
- **Repo placement:** `packages/core/src/desktop/quick-capture.ts` (new), tests `packages/core/tests/quick-capture.test.ts` (new)
- **Dependencies:** QCP-001, WNM-003
- **Acceptance:**
  - [ ] No default shortcut.
  - [ ] Clipboard offered not inserted.
  - [ ] Conflict is reported.
  - [ ] Works hidden.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-006 Auto update on desktop

- **Parent / sub-features:** WNM-001.
- **What it does:** Updates are checked on launch and installed on user choice, with release notes and rollback.
- **Rules and edge cases:**
  1. Check at most once a day.
  2. Install needs a click.
  3. Release notes show before install.
  4. A failed update leaves the old version running.
  5. Signed packages only.
  6. No update runs during an open exam.
- **Data:** none.
- **API and events:** event `update.available`.
- **UI:** an update dialog.
- **Repo placement:** `packages/core/src/desktop/update.ts` (new), tests `packages/core/tests/update.test.ts` (new)
- **Dependencies:** UPD-001
- **Acceptance:**
  - [ ] Daily check.
  - [ ] Install on click.
  - [ ] Failure keeps old version.
  - [ ] No update in exams.
- **Test plan:** manual.
- **Sources:** `apps/native` build config (not verified for updater; unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-007 Accessibility on desktop

- **Parent / sub-features:** WNM-001.
- **What it does:** The desktop shell passes keyboard, screen reader and high contrast checks on its three platforms.
- **Rules and edge cases:**
  1. Menu and tray are reachable by keyboard.
  2. Dialogs trap focus properly and return it.
  3. High contrast follows the OS.
  4. Screen reader names exist for all native items.
  5. Checks are listed per platform.
  6. Results are recorded honestly.
- **Data:** records.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/desktop/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** MAG-005, SWC-001
- **Acceptance:**
  - [ ] Checks per platform.
  - [ ] Dialogs return focus.
  - [ ] High contrast follows OS.
  - [ ] Records honest.
- **Test plan:** manual per platform.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WNM-008 Desktop crash and log handling

- **Parent / sub-features:** WNM-001.
- **What it does:** Crashes write a local report without content and offer to open the folder.
- **Rules and edge cases:**
  1. Reports hold version, platform and stack only.
  2. No captured text is included.
  3. Nothing is sent automatically.
  4. Reports older than 30 days are deleted.
  5. The folder is shown in settings.
  6. A test crashes the app and checks the file.
- **Data:** files.
- **API and events:** none.
- **UI:** a report notice.
- **Repo placement:** `packages/core/src/desktop/crash.ts` (new), tests `packages/core/tests/crash.test.ts` (new)
- **Dependencies:** WNM-001
- **Acceptance:**
  - [ ] Reports exclude content.
  - [ ] Nothing auto sent.
  - [ ] Old reports purge.
  - [ ] Test crash works.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
