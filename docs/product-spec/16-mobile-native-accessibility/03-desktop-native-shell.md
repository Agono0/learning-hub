# 16.3 Desktop native shell

**Status:** reachable - `apps/web/src/platform/update-progress.ts` exists and the import graph reaches it; `apps/web/tests/update-progress.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The desktop app is Tauri (`apps/native/src-tauri`), and the capabilities files `default.json`, `desktop.json` and `mobile.json` are the permission anchor. Research: `../research/gap7-platform-accessibility-performance.md` section 3 (small platform deltas) and `../research/obsidian-inventory-17-mobile.md` (mobile only, not used here). Platform behaviors not read in a primary source are `[unverified]`.

### DSK-001 Single instance and window restore

- **Parent / sub-features:** DSK-000 desktop shell. Children DSK-002 window state, DSK-003 tray.
- **What it does:** Opening the app a second time focuses the running window instead of starting a second process. On launch the window returns to its last size, position and maximized state, clamped to a visible display.
- **Rules and edge cases:**
  1. A second launch passes its arguments (a file path or a deep link) to the first instance and focuses it.
  2. A saved position on a display that is no longer connected is clamped to the primary display, never restored off screen.
  3. Minimum window size is 900 by 600; a smaller saved size is raised to the minimum.
  4. Window state is written on move and resize end, at most once per second.
  5. Launching with a file argument opens that file, not the last session.
- **Data:** `window_state(x, y, width, height, maximized)` in the native preferences store, per device.
- **API and events:** native command `window_state_save` (new) and `window_state_restore` (new), both in `apps/native/src-tauri/src/lib.rs` (existing file).
- **UI:** no new screen; the restored window is the visible result.
- **Repo placement:** native `apps/native/src-tauri/src/window.rs` (new), capability entries in `apps/native/src-tauri/capabilities/desktop.json` (existing), tests `apps/native/src-tauri/tests/window_state.rs` (new).
- **Dependencies:** DSK-002, MOB-003.
- **Acceptance:**
  - [ ] A second launch focuses the first window and passes its arguments.
  - [ ] An off-screen position is clamped to the primary display.
  - [ ] A saved size below the minimum is raised.
  - [ ] A file argument opens that file.
- **Test plan:** native unit test on the clamp function, manual with two monitors then one, manual with a second launch.
- **Sources:** our design; the single instance behavior is a desktop convention, `[unverified]` for the Tauri plugin version in use.
- **Baseline:** `[ ]` no window state module exists in `apps/native/src-tauri/src`.
- **Arabic and RTL:** window chrome follows the OS language, and the app content direction follows the app locale, not the window position.

### DSK-002 Menu bar and context menus

- **Parent / sub-features:** DSK-000.
- **What it does:** The app has a native menu bar on macOS and a window menu on Windows and Linux, plus context menus in the editor, the library list and the review screen. Every menu item that exists in the UI is also reachable from the menu.
- **Rules and edge cases:**
  1. Menu structure: File, Edit, View, Insert, Learn, Window, Help.
  2. Every item shows its shortcut and the shortcut is the same one the web app uses.
  3. An item that is unavailable is disabled with a reason in the Help panel, not removed.
  4. The Edit menu uses the native undo and redo items so system text fields keep working.
  5. Context menus mirror the pointer position and never open off screen.
  6. Menu labels come from the locale catalog and rebuild on a language change without a restart.
- **Data:** a menu definition table in code, not data.
- **API and events:** native menu build in `apps/native/src-tauri/src/menu.rs` (new), event `menu.action` with an action id.
- **UI:** native menus plus an in-app keyboard shortcut sheet (Help, Keyboard shortcuts).
- **Repo placement:** native `apps/native/src-tauri/src/menu.rs` (new), action ids in `packages/core/src/commands/registry.ts` (new), tests `packages/core/tests/command-registry.test.ts` (new).
- **Dependencies:** DSK-004, area 04 commands.
- **Acceptance:**
  - [ ] Every registry action has a menu entry or is documented as UI only.
  - [ ] Disabled items state why in the shortcut sheet.
  - [ ] A language change rebuilds the menu.
  - [ ] Context menus stay inside the window bounds.
- **Test plan:** unit over the registry to menu mapping, manual on macOS and Windows, screenshot check of the menu at 200 percent scale.
- **Sources:** our design; menu conventions are platform convention, not a vendor feature.
- **Baseline:** `[ ]` no menu module exists.
- **Arabic and RTL:** menu labels are translated; the native menu handles direction, and shortcut glyphs stay Latin.

### DSK-003 Tray icon and quick actions

- **Parent / sub-features:** DSK-000.
- **What it does:** A tray or menu bar icon shows the review due count, opens a small panel with today's plan, and can start a focus session without opening the main window.
- **Rules and edge cases:**
  1. Closing the main window hides to the tray when the setting is on; quitting from the tray exits.
  2. The tray panel shows due count, next due time and a start review button.
  3. The tray badge is off by default and is a setting.
  4. The tray icon has a monochrome variant for macOS menu bar and a colored one for Windows.
  5. The panel closes when it loses focus and never steals focus on a scheduled refresh.
  6. The tray is not present on Linux when the desktop environment has no tray support, and the app says so once.
- **Data:** tray preferences in the settings JSON.
- **API and events:** native tray build in `apps/native/src-tauri/src/tray.rs` (new), event `tray.action`.
- **UI:** tray panel window, 320 px wide, with the same components as the home header.
- **Repo placement:** native `apps/native/src-tauri/src/tray.rs` (new), panel page `apps/web/app/tray/page.tsx` (new), capability entries in `apps/native/src-tauri/capabilities/desktop.json` (existing).
- **Dependencies:** MOB-007, area 08 focus.
- **Acceptance:**
  - [ ] Closing hides to tray when the setting is on.
  - [ ] The badge shows the due count and can be turned off.
  - [ ] The panel does not steal focus on refresh.
  - [ ] A missing tray on Linux shows one notice.
- **Test plan:** manual on three desktop platforms, unit on the panel data builder.
- **Sources:** our design; tray availability per desktop environment is `[unverified]`.
- **Baseline:** `[ ]` no tray module exists.
- **Arabic and RTL:** the panel content follows the app locale and mirrors, the tray tooltip is translated.

### DSK-004 Global shortcut for quick capture

- **Parent / sub-features:** DSK-000, area 17 quick capture.
- **What it does:** One system-wide shortcut opens the capture window from any app, with the text field focused, and closes on Escape or on save.
- **Rules and edge cases:**
  1. Default is `Ctrl+Shift+Space` on Windows and Linux and `Cmd+Shift+Space` on macOS (proposal), and the user can rebind it.
  2. A shortcut already taken by the system is reported at registration with a suggested free alternative.
  3. The capture window opens on the display with the pointer.
  4. The window is 520 px wide and does not resize with content.
  5. Registration failure never blocks app start; capture stays available from the tray.
  6. The shortcut is released when the app quits and re-registered on start.
- **Data:** the shortcut string in the native preferences store.
- **API and events:** native `capture_shortcut_register` (new), event `capture.opened`.
- **UI:** capture window with a text field, a type detector line and a save button.
- **Repo placement:** native `apps/native/src-tauri/src/shortcut.rs` (new), window `apps/web/app/capture/page.tsx` (new), capability entries in `apps/native/src-tauri/capabilities/desktop.json` (existing).
- **Dependencies:** area 17 QCP entries.
- **Acceptance:**
  - [ ] The default shortcut opens capture from a third-party app.
  - [ ] A conflicting shortcut is reported with an alternative.
  - [ ] A failed registration does not block start.
  - [ ] Escape closes without saving and the text is kept as a draft.
- **Test plan:** manual on three platforms, unit on the conflict message builder.
- **Sources:** our design; global shortcut support in the Tauri version in use is `[unverified]` until read.
- **Baseline:** `[ ]` no global shortcut exists.
- **Arabic and RTL:** the capture field follows content direction, the placeholder is translated, and the shortcut glyphs stay Latin.

### DSK-005 Drag and drop onto the window

- **Parent / sub-features:** DSK-000, area 17.
- **What it does:** Dropping files, folders, links or selected text on the window imports or captures them. A drop zone shows what will happen before the user releases.
- **Rules and edge cases:**
  1. Files under 25 MB import as attachments; larger files are rejected with the size stated.
  2. A dropped folder is scanned and the file count is shown before import starts.
  3. A dropped URL becomes a clip through the same path as the clipper.
  4. Dropped text becomes a new note with the text as the body.
  5. A drop over the editor inserts at the caret; a drop over the library creates an item at the root.
  6. A drop of an unsupported type shows a rejection reason and does not create an empty item.
- **Data:** none new; the import path reuses the existing ingest pipeline.
- **API and events:** native drag events forwarded to the web layer, event `drop.received`.
- **UI:** a drop overlay with a dashed border and a target label that changes with the drop position.
- **Repo placement:** native `apps/native/src-tauri/src/dragdrop.rs` (new), web handler `apps/web/src/lib/drop-router.ts` (new), tests `apps/web/tests/drop-router.test.ts` (new).
- **Dependencies:** area 17 capture, area 15 import.
- **Acceptance:**
  - [ ] A file drop imports and shows progress.
  - [ ] A folder drop shows the file count before starting.
  - [ ] A URL drop creates a clip.
  - [ ] An unsupported type shows a reason and creates nothing.
- **Test plan:** manual with 6 payload types, unit on the router, handler test for oversize rejection.
- **Sources:** our design; the existing `packages/core/src/ingest.ts` extraction path (verified) is reused for URL drops.
- **Baseline:** `[~]` ingest exists in core; drag and drop routing is `[ ]`.
- **Arabic and RTL:** the overlay label is translated and mirrors, the file name is rendered with its own direction.

### DSK-006 File associations and open-with

- **Parent / sub-features:** DSK-000.
- **What it does:** The app can be chosen to open `.md`, `.txt`, `.pdf`, `.epub` and its own `.lhnote` export. Opening a file imports or opens it in a new tab.
- **Rules and edge cases:**
  1. Associations are offered during install and can be changed in system settings; the app never takes an association silently.
  2. Opening a supported file adds a tab and marks the document as imported from disk.
  3. Opening an unsupported file shows a one-line message and does not launch the app window a second time.
  4. A file already open focuses its existing tab instead of opening a duplicate.
  5. The app does not write back to the source file unless the user exports over it.
- **Data:** `imported_files(path, opened_at, document_id)` in migration `040` (placeholder).
- **API and events:** native open handler (new), event `file.opened`.
- **UI:** import banner on the opened document with "keep a copy" and "link to file" options.
- **Repo placement:** native `apps/native/src-tauri/src/open.rs` (new), web page `apps/web/app/import/[id]/page.tsx` (new), tests `apps/native/src-tauri/tests/open_file.rs` (new).
- **Dependencies:** DSK-001, area 15 import.
- **Acceptance:**
  - [ ] A `.md` file opens in a new tab.
  - [ ] Reopening the same file focuses the existing tab.
  - [ ] An unsupported file shows a message only.
  - [ ] No file is written without an explicit export.
- **Test plan:** manual on three platforms, unit on the duplicate detector.
- **Sources:** our design; association mechanics are OS convention, `[unverified]` per installer.
- **Baseline:** `[ ]` no file association handling exists.
- **Arabic and RTL:** file names with Arabic characters render with their own direction and the path stays logical order.

### DSK-007 Print and export to PDF from the desktop app

- **Parent / sub-features:** DSK-000, area 15 export.
- **What it does:** Any page, deck or course outline prints with a readable layout, and printing to a PDF file gives the same result as the print preview.
- **Rules and edge cases:**
  1. Print styles hide navigation, toolbars and the tab bar, and keep page breaks before level 2 headings.
  2. Wide tables and canvases scale to fit the page width and never clip content silently.
  3. Images print at 2x for a 300 dpi target where the source allows it.
  4. A page with an ink canvas prints the canvas as an image at print resolution.
  5. Headers and footers carry the document title and the page number, and can be turned off.
  6. Arabic pages print with the correct direction and shaping in the exported PDF.
- **Data:** none.
- **API and events:** native print command (new) and the browser print path on web.
- **UI:** print preview with a paper size and margin choice.
- **Repo placement:** native `apps/native/src-tauri/src/print.rs` (new), print styles `apps/web/app/print.css` (new), tests `apps/web/tests/print-layout.test.ts` (new).
- **Dependencies:** area 15 export, INK-001.
- **Acceptance:**
  - [ ] Print preview and printed output match on one page.
  - [ ] No content is clipped in a wide table.
  - [ ] An ink canvas prints as an image.
  - [ ] Arabic shaping is correct in the PDF.
- **Test plan:** visual diff of a printed PDF against a fixture, manual on three platforms.
- **Sources:** our design.
- **Baseline:** `[ ]` no print path exists.
- **Arabic and RTL:** print direction follows the document language, page numbers use locale numerals, and headers mirror in RTL.

### DSK-008 System theme, accent and contrast following

- **Parent / sub-features:** DSK-000, area 06 themes.
- **What it does:** The app follows the OS light or dark setting by default, can follow the OS accent color, and reacts to a high contrast OS mode.
- **Rules and edge cases:**
  1. Theme choice is system, light, dark or e-ink; system is the default.
  2. Accent following reads the OS accent where the platform exposes it and falls back to the product accent.
  3. A change applies without restart and without losing editor selection.
  4. High contrast OS mode raises borders and disables subtle gradients.
  5. The e-ink theme is available on desktop too, for reading on e-ink monitors.
  6. A custom theme from area 07 overrides colors but never overrides contrast floors.
- **Data:** theme choice in the settings JSON; accent hex when custom.
- **API and events:** `matchMedia('(prefers-color-scheme: dark)')` and a native theme event; event `theme.changed`.
- **UI:** appearance settings with three preview cards.
- **Repo placement:** `apps/web/src/lib/theme.tsx` (existing, verify), `apps/web/app/globals.css` (existing), native theme event in `apps/native/src-tauri/src/lib.rs` (existing file).
- **Dependencies:** A11-004, area 06, area 07.
- **Acceptance:**
  - [ ] Following the OS switches without restart.
  - [ ] Contrast floors hold in every theme.
  - [ ] A custom theme cannot break the floor.
  - [ ] E-ink theme renders on desktop.
- **Test plan:** unit on the theme resolver, visual diff per theme, manual with OS theme flip.
- **Sources:** our design; accent exposure per OS is `[unverified]`.
- **Baseline:** `[~]` theme tokens exist in `globals.css`; OS theme following is unverified.
- **Arabic and RTL:** no direction-specific behavior beyond mirrored surfaces.

### DSK-009 Window zoom, font size and display scaling

- **Parent / sub-features:** DSK-000, A11-009.
- **What it does:** Interface zoom is separate from text scale: zoom scales the whole window content, text scale changes type only. Both persist per device.
- **Rules and edge cases:**
  1. Zoom steps are 80, 90, 100, 110, 125, 150 and 200 percent.
  2. `Ctrl` with `+`, `-` and `0` change zoom; the values are shown in a temporary overlay.
  3. Zoom does not change the stored document zoom, which is a per-document view setting.
  4. At 200 percent the layout uses the phone breakpoint, not a horizontally scrolling desktop layout.
  5. An external display with a different scale factor re-renders at the right scale on move.
- **Data:** interface zoom in the native preferences store.
- **API and events:** native zoom command (new).
- **UI:** View menu zoom items and a status overlay.
- **Repo placement:** native `apps/native/src-tauri/src/zoom.rs` (new), `apps/web/app/globals.css` (existing), tests `apps/web/tests/zoom-layout.test.ts` (new).
- **Dependencies:** A11-009.
- **Acceptance:**
  - [ ] Zoom persists across restarts.
  - [ ] Document zoom and interface zoom are independent.
  - [ ] 200 percent uses the phone breakpoint.
  - [ ] Moving to another display keeps readable scale.
- **Test plan:** unit on the step table, manual on a HiDPI display, visual diff at 3 levels.
- **Sources:** our design.
- **Baseline:** `[ ]` no zoom control exists.
- **Arabic and RTL:** no direction-specific behavior; mirrored layouts follow the breakpoint rule.

### DSK-010 Native update channel with signature check

- **Parent / sub-features:** DSK-000, area 22 release.
- **What it does:** The desktop app checks a release channel, downloads an installer or a delta patch, verifies a signature, and offers restart to apply. The user sees the version and the size before download.
- **Rules and edge cases:**
  1. Channels are stable and nightly; the channel is chosen in settings and shown next to the version.
  2. A manifest is fetched over HTTPS and verified against a bundled public key before any download starts.
  3. A delta patch that fails verification falls back to the full installer once.
  4. The app never installs while a focus session or an exam is running; it waits and says so.
  5. A failed install leaves the current version running and reports the failure with a log path.
  6. Version downgrade is refused unless the user confirms twice.
- **Data:** `update_state(channel, current_version, last_checked_at, staged_version)` in the native preferences store.
- **API and events:** existing native commands `update_fetch_channel_pointer`, `update_fetch_verified_manifest`, `update_download_file`, `update_apply_delta_patch`, `update_get_slot_status`, `update_confirm_boot_ready` (verified in `apps/native/src-tauri/src/lib.rs`), event `update.state.changed`.
- **UI:** update banner, download progress with size, restart prompt, failure dialog with the log path.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), UI `apps/web/src/platform/updater.ts` and `apps/web/src/platform/update-progress.ts` (existing), tests `apps/native/src-tauri/tests/update_manifest.rs` (new).
- **Dependencies:** area 22 release pipeline.
- **Acceptance:**
  - [x] Manifest verification and delta patch commands exist.
  - [ ] A failed verification never installs.
  - [ ] An install waits for an exam to end.
  - [ ] A downgrade needs two confirmations.
- **Test plan:** unit on manifest verification with a tampered fixture, manual on a staged nightly, manual failure injection.
- **Sources:** our design; the existing command list in `apps/native/src-tauri/src/lib.rs` is verified code.
- **Baseline:** `[x]` update commands exist; channel UI and downgrade rules are `[~]`.
- **Arabic and RTL:** version numbers stay Latin, the banner text is translated, the log path is shown as a copyable LTR string.

### DSK-011 Protocol handler and loopback bridge

- **Parent / sub-features:** DSK-000, area 09.
- **What it does:** The desktop app registers `lh://` for sign-in callbacks and for local tool handshakes, and runs a loopback HTTP bridge so a browser extension or CLI can talk to it without exposing a port to the network.
- **Rules and edge cases:**
  1. The loopback bridge listens on `127.0.0.1` only, on an ephemeral port, and refuses non-loopback peers.
  2. Every request carries a per-session token that rotates on app start.
  3. The allowed routes are a fixed list; an unknown route returns 404 with no body detail.
  4. The bridge stops when the app quits and after 30 minutes idle (proposal).
  5. A callback URL is accepted once and never reused.
  6. The bridge is off by default and is enabled by the feature that needs it.
- **Data:** none persisted except the enabled flag.
- **API and events:** `apps/native/src-tauri/src/loopback_http.rs` (existing), event `bridge.request` for diagnostics.
- **UI:** a settings row that shows whether the bridge is on, the port, and the last request time.
- **Repo placement:** `apps/native/src-tauri/src/loopback_http.rs` (existing), handler list `packages/core/src/bridge/routes.ts` (new), tests `apps/native/src-tauri/tests/loopback.rs` (new).
- **Dependencies:** area 14 API, area 11 tokens.
- **Acceptance:**
  - [x] A loopback HTTP server exists in the native app.
  - [ ] Non-loopback peers are refused.
  - [ ] The session token rotates on start.
  - [ ] Unknown routes return a bare 404.
- **Test plan:** unit on the route table, integration test from the same host and from a second interface.
- **Sources:** our design; the existing `loopback_http.rs` is verified code.
- **Baseline:** `[~]` server exists, token and route rules unverified.
- **Arabic and RTL:** no direction-specific behavior; diagnostic text is translated.

### DSK-012 Offline indicator and queue visibility on desktop

- **Parent / sub-features:** DSK-000, area 12.
- **What it does:** A status line in the window shows connection state, the pending change count and the last successful sync time, and offers a manual retry.
- **Rules and edge cases:**
  1. The indicator has four states: online and synced, online with pending changes, offline with pending changes, offline with nothing pending.
  2. The pending count is the number of queued mutations, not files.
  3. A retry that fails twice within a minute backs off and shows the next attempt time.
  4. The indicator is a live region so it is announced once per state change.
  5. Clicking it opens a panel listing the queue by item, with a per-item error.
  6. The status never shows "synced" while a mutation is queued.
- **Data:** derived from `sync_queue` (existing, verify).
- **API and events:** reads existing sync state; event `sync.state.changed`.
- **UI:** status line in the window footer plus a queue panel.
- **Repo placement:** `apps/web/src/ui/SyncStatus.tsx` (new), `packages/db/src/sync.ts` (existing), tests `apps/web/tests/sync-status.test.ts` (new).
- **Dependencies:** area 12.
- **Acceptance:**
  - [ ] Four states render correctly.
  - [ ] The count matches queued mutations.
  - [ ] The indicator announces on change.
  - [ ] "Synced" never shows with a queued mutation.
- **Test plan:** unit on the state derivation, e2e with the network disabled, manual.
- **Sources:** our design; `packages/db/src/sync.ts` is verified code.
- **Baseline:** `[ ]` no status indicator exists.
- **Arabic and RTL:** the status line is translated, the count uses locale numerals, and the panel mirrors.
