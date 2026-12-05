# 16.32 Platform integration

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover share targets, tiles, handlers, OS settings sync, background work, notification channels and print. Core native work is 16.3.

### SYS-001 OS share target

- **Parent / sub-features:** SYS-000 platform integration. Children SYS-002 to SYS-008.
- **What it does:** The app appears in the share sheet for text, links, images, PDFs and audio and routes them to ingest or capture.
- **Rules and edge cases:**
  1. Types accepted come from one list.
  2. A share shows a confirm card with destination choice.
  3. Shared items never save without the card unless the user turned that on.
  4. Large shares show progress and can be cancelled.
  5. Unsupported types are refused with a reason.
  6. The share extension has its own memory budget and falls back to saving a link.
- **Data:** none.
- **API and events:** event `capture.shared`.
- **UI:** a share card.
- **Repo placement:** `packages/core/src/platform/share-target.ts` (new), tests `packages/core/tests/share-target.test.ts` (new)
- **Dependencies:** SHR-001, CAP-005
- **Acceptance:**
  - [ ] Five types accepted.
  - [ ] Confirm card default.
  - [ ] Cancel works.
  - [ ] Reasons for refusals.
- **Test plan:** manual on devices (unverified until run).
- **Sources:** `apps/extension/src/manifest.json` (verified) for web; mobile share extension APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SYS-002 Quick settings tile and shortcuts

- **Parent / sub-features:** SYS-001.
- **What it does:** Where the OS allows, a tile or shortcut opens quick capture or the review queue.
- **Rules and edge cases:**
  1. Tile opens the capture window.
  2. Shortcuts list capture, review and continue reading.
  3. Each action works when locked only if the user allows.
  4. Names are plain words.
  5. No action needs data from outside the device to start.
  6. Support differs by OS and the settings page says which.
- **Data:** none.
- **API and events:** none.
- **UI:** tiles and shortcut entries.
- **Repo placement:** `packages/core/src/platform/tiles.ts` (new), tests `packages/core/tests/tiles.test.ts` (new)
- **Dependencies:** QCP-001, LKS-001
- **Acceptance:**
  - [ ] Tile opens capture.
  - [ ] Three shortcuts.
  - [ ] Lock rule respected.
  - [ ] Support list stated.
- **Test plan:** manual.
- **Sources:** platform APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SYS-003 Default handler and file types

- **Parent / sub-features:** SYS-001.
- **What it does:** The app can offer to open its file types, and says how to remove the setting.
- **Rules and edge cases:**
  1. Registered types: pdf, epub, md, txt (proposal).
  2. The OS decides the default; the app only registers.
  3. Settings page links to the OS page.
  4. No prompt at launch.
  5. Removal is explained in a line.
  6. Desktop and mobile lists differ and are stated.
- **Data:** none.
- **API and events:** none.
- **UI:** a settings entry.
- **Repo placement:** `packages/core/src/platform/handlers.ts` (new), tests `packages/core/tests/handlers.test.ts` (new)
- **Dependencies:** WNM-004
- **Acceptance:**
  - [ ] Types registered.
  - [ ] No launch prompt.
  - [ ] Removal explained.
  - [ ] Lists stated.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SYS-004 System dark mode, language and accessibility sync

- **Parent / sub-features:** SYS-001.
- **What it does:** The app reads OS settings for theme, language, text size and motion at launch and on change.
- **Rules and edge cases:**
  1. Changes apply live.
  2. User choice in the app wins over OS.
  3. A reset to OS follows is one action.
  4. No restart is needed.
  5. Values read are only these settings.
  6. A test toggles each OS value.
- **Data:** prefs.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/platform/os-settings.ts` (new), tests `packages/core/tests/os-settings.test.ts` (new)
- **Dependencies:** CLR-001, MAG-002, MAG-006
- **Acceptance:**
  - [ ] Live apply.
  - [ ] App choice wins.
  - [ ] Reset exists.
  - [ ] No restart.
- **Test plan:** simulation.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SYS-005 Background tasks and limits

- **Parent / sub-features:** SYS-001.
- **What it does:** Sync, downloads and indexing run as background work within OS limits and resume cleanly.
- **Rules and edge cases:**
  1. Tasks are chunked to survive being killed.
  2. A task shows state in the status chip.
  3. No background work runs on low battery by default.
  4. Metered networks follow data saver.
  5. Tasks cancel on sign out.
  6. Limits per OS are listed.
- **Data:** task table.
- **API and events:** event `bg.task_state`.
- **UI:** a status list.
- **Repo placement:** `packages/core/src/platform/background.ts` (new), tests `packages/core/tests/background.test.ts` (new)
- **Dependencies:** ONM-005, BTH-001
- **Acceptance:**
  - [ ] Chunked work.
  - [ ] Low battery pause.
  - [ ] Cancel on sign out.
  - [ ] Limits listed.
- **Test plan:** simulation.
- **Sources:** `packages/core/src/ingest.ts` (verified) for job shape.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SYS-006 Notifications permission and channels

- **Parent / sub-features:** SYS-001.
- **What it does:** Notification channels map to categories and ask permission in context.
- **Rules and edge cases:**
  1. No permission prompt at first launch.
  2. Ask when the first reminder is set.
  3. Channels: reminders, shares, sync problems.
  4. Denied state shows how to enable.
  5. Quiet hours are respected.
  6. Test notification per channel.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a channels page.
- **Repo placement:** `packages/core/src/platform/notify-channels.ts` (new), tests `packages/core/tests/notify-channels.test.ts` (new)
- **Dependencies:** NFH-001, CLN-007
- **Acceptance:**
  - [ ] In context ask.
  - [ ] Three channels.
  - [ ] Denied help.
  - [ ] Test works.
- **Test plan:** manual.
- **Sources:** `packages/core/src/notification-center/index.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SYS-007 Print and PDF output

- **Parent / sub-features:** SYS-001.
- **What it does:** Notes and annotated documents print or export to PDF with a layout preview.
- **Rules and edge cases:**
  1. Preview shows page breaks.
  2. Options: with or without annotations, with or without hidden layers.
  3. Margins and paper size options exist.
  4. RTL pages print right to left.
  5. Large prints run in the background.
  6. Print uses the OS dialog.
- **Data:** none.
- **API and events:** none.
- **UI:** a print dialog.
- **Repo placement:** `packages/core/src/platform/print.ts` (new), tests `packages/core/tests/print.test.ts` (new)
- **Dependencies:** CIT-007, LYR-005
- **Acceptance:**
  - [ ] Preview shown.
  - [ ] Annotation options.
  - [ ] RTL correct.
  - [ ] OS dialog.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** page order for RTL documents is right to left.

### SYS-008 Platform support matrix

- **Parent / sub-features:** SYS-001.
- **What it does:** A matrix lists each platform feature as verified, partial or untested.
- **Rules and edge cases:**
  1. Rows: share, tiles, handlers, notifications, print.
  2. Columns: iOS, Android, Windows, macOS, Linux, web.
  3. Default is untested.
  4. Updated per release with dates.
  5. Only real runs change a state.
  6. Stored in `docs/platform/`.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/platform/matrix.ts` (new), tests `packages/core/tests/matrix.test.ts` (new)
- **Dependencies:** AXR-003
- **Acceptance:**
  - [ ] Matrix exists.
  - [ ] Default untested.
  - [ ] Dated.
  - [ ] Real runs only.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
