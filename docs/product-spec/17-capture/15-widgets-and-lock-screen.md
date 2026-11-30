# 17.15 Home screen widgets, lock screen and quick actions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover capture entry points that live outside the app: home screen widgets, lock screen actions, app icon quick actions and the desktop tray. The mobile sheet itself is 17.3 (SHR) and the shortcuts are 16.14 (PSG). Verified anchor: `apps/native/src-tauri/capabilities/default.json` grants `notification:default` and `dialog`, with no widget or tray integration, so every surface here is new work. Research: `research/obsidian-inventory-17-mobile.md` (verified), `research/gap6-notifications-reminders-calendar.md` (verified).

### WDG-001 What a widget shows

- **Parent / sub-features:** WDG-000 out of app. Children WDG-002 widget actions, WDG-003 widget privacy, WDG-004 lock screen, WDG-005 quick actions, WDG-006 tray, WDG-007 refresh budget, WDG-008 failure states.
- **What it does:** The small widget shows the inbox count and the one capture action; the medium widget adds the last three captured items with their titles.
- **Rules and edge cases:**
  1. The small size shows the count of new items and a capture button.
  2. The medium size adds the three most recent items with titles and times.
  3. The large size adds the count of items older than a week.
  4. A count of zero shows the empty wording, not a zero badge.
  5. Titles are truncated at one line with an ellipsis and never wrap the layout.
  6. The widget uses the same numbers as the in-app badge, refreshed from the same source.
  7. Tapping the count opens the inbox, and tapping an item opens that item.
- **Data:** none stored by the widget; reads the inbox counts.
- **API and events:** a widget data endpoint returning counts and three titles; event `widget.rendered`.
- **UI:** three widget sizes with the stated content.
- **Repo placement:** `apps/native/src-tauri/` widget integration (new), `apps/web/src/server/handlers/capture/widget/route.ts` (new), tests `apps/web/tests/widget-data.test.ts` (new).
- **Dependencies:** ITG-001, SHR-001.
- **Acceptance:**
  - [ ] Three sizes show the stated content.
  - [ ] Zero shows empty wording, not a zero badge.
  - [ ] Counts match the in-app badge.
  - [ ] Taps open the right screen.
- **Test plan:** manual on iOS and Android home screens, count comparison, tap targets.
- **Sources:** `research/obsidian-inventory-17-mobile.md` (verified).
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** the widget mirrors in RTL and Arabic titles display as given with the same one line truncation.

### WDG-002 Capturing from a widget without opening the app

- **Parent / sub-features:** WDG-001.
- **What it does:** The widget's capture button opens a small sheet, not the whole app, and saving returns to the home screen.
- **Rules and edge cases:**
  1. The capture button opens the quick capture sheet (QCP-001) as a sheet, not a full app launch.
  2. Saving closes the sheet and returns to the home screen with a haptic confirmation.
  3. The widget shows a pending mark until the item exists on the server or in the queue.
  4. Cancelling returns to the home screen and leaves nothing.
  5. A capture made this way records its surface as widget, so attribution stays honest.
  6. A very slow network shows a saved for later line in the sheet rather than waiting.
  7. The sheet is dismissible by the same gestures as the in-app sheet.
- **Data:** reads and writes capture items with surface `widget`.
- **API and events:** the existing capture route with the surface field; event `capture.surface_used`.
- **UI:** the existing sheet presented from the widget.
- **Repo placement:** `apps/native/src-tauri/` widget action (extend), `apps/web/src/platform/sheet.ts` (new), tests `apps/web/tests/widget-capture.test.ts` (new).
- **Dependencies:** WDG-001, QCP-001, CAP-005.
- **Acceptance:**
  - [ ] The button opens a sheet, not the app.
  - [ ] Saving returns to the home screen with confirmation.
  - [ ] The surface is recorded as widget.
  - [ ] Cancel leaves nothing.
- **Test plan:** manual on both platforms, slow network run, attribution check.
- **Sources:** our design.
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** the sheet follows device language and direction.

### WDG-003 Widget privacy on a shared or locked device

- **Parent / sub-features:** WDG-001.
- **What it does:** A user can hide item titles from the widget, so a glance at the home screen does not show what they are reading.
- **Rules and edge cases:**
  1. A setting offers titles, counts only, or nothing.
  2. Counts only is the default when the device has no passcode set.
  3. With titles hidden, items show as a generic row with the time.
  4. The lock screen widget never shows titles, regardless of the setting.
  5. The setting applies immediately without a reinstall of the widget.
  6. A private marked capture (CPA-005) never appears in any widget.
  7. The setting is per device, not synced.
- **Data:** local setting per device.
- **API and events:** the widget data endpoint respects the setting and never receives titles when hidden.
- **UI:** a widget privacy row in settings with three choices.
- **Repo placement:** `apps/web/app/settings/` (extend), `packages/core/src/capture/widget-privacy.ts` (new), tests `packages/core/tests/widget-privacy.test.ts` (new).
- **Dependencies:** WDG-001, CPA-005.
- **Acceptance:**
  - [ ] Three choices exist and apply at once.
  - [ ] Lock screen never shows titles.
  - [ ] A private item never appears.
  - [ ] The setting stays on the device.
- **Test plan:** unit on the data endpoint per setting, manual check on a locked device.
- **Sources:** our design.
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** generic rows follow interface language.

### WDG-004 Lock screen actions

- **Parent / sub-features:** WDG-000.
- **What it does:** A lock screen widget or action opens quick capture without unlocking, and the captured item is stored only after the device is unlocked if it needs the account.
- **Rules and edge cases:**
  1. The lock screen action opens the sheet with a note that it will save after unlock when the account is needed.
  2. A capture made from the lock screen and never unlocked is kept as a draft for 24 hours.
  3. No item content is displayed on the lock screen before unlock.
  4. A voice note from the lock screen records and stores locally, then uploads after unlock.
  5. The action respects the widget privacy setting.
  6. The sheet cannot navigate anywhere else without unlock.
  7. A cancelled lock screen capture leaves nothing.
- **Data:** drafts table entry with a 24 hour expiry.
- **API and events:** the sheet marks its surface as lock screen; event `capture.lock_screen_used`.
- **UI:** a minimal sheet with the note about unlock.
- **Repo placement:** `apps/native/src-tauri/` lock screen integration (new), `packages/core/src/capture/lock-drafts.ts` (new), tests `packages/core/tests/lock-drafts.test.ts` (new).
- **Dependencies:** WDG-003, DPL-004, QCP-001.
- **Acceptance:**
  - [ ] The sheet states that saving happens after unlock.
  - [ ] An unlocked never draft expires at 24 hours.
  - [ ] No content shows before unlock.
  - [ ] Cancel leaves nothing.
- **Test plan:** manual on iOS and Android locked device, expiry check with a shortened limit.
- **Sources:** our design.
- **Baseline:** `[ ]` no lock screen integration exists.
- **Arabic and RTL:** the sheet follows device language and direction.

### WDG-005 App icon quick actions

- **Parent / sub-features:** WDG-000.
- **What it does:** A long press on the app icon offers quick capture, scan a page, voice note and the inbox, each going straight to its action.
- **Rules and edge cases:**
  1. Four quick actions exist and are listed in a fixed order.
  2. Each action opens its own flow, not the home screen.
  3. Scan a page asks for camera at that moment, per DVP-002.
  4. An action whose permission is denied opens its denied state rather than failing.
  5. The quick action list is the same on both platforms, apart from platform limits on the count.
  6. A quick action used while the app is cold starting still lands on the right screen (DPL-003).
  7. The actions are not dynamic; they do not change with content.
- **Data:** none.
- **API and events:** native shortcut items; event `capture.surface_used` with `quick_action`.
- **UI:** four native shortcut entries.
- **Repo placement:** `apps/native/src-tauri/` shortcuts (new), tests `apps/web/tests/quick-actions.test.ts` (new).
- **Dependencies:** WDG-001, DVP-002, DPL-003.
- **Acceptance:**
  - [ ] Four actions exist in a fixed order.
  - [ ] Each opens its own flow.
  - [ ] A denied permission opens the denied state.
  - [ ] A cold start lands correctly.
- **Test plan:** manual long press on both platforms, cold start test, denied permission test.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no quick actions exist.
- **Arabic and RTL:** action labels follow device language.

### WDG-006 Desktop tray and menu bar

- **Parent / sub-features:** WDG-000.
- **What it does:** The desktop build has a tray or menu bar item that opens quick capture, shows the inbox count and can be hidden entirely.
- **Rules and edge cases:**
  1. The tray item offers quick capture, open the inbox and quit.
  2. The count appears in the tooltip, not as a badge on the icon, so it stays readable.
  3. A setting turns the tray item off, leaving the app reachable from the dock or taskbar.
  4. Closing the window does not quit when the tray is on, and the app says so once.
  5. Quick capture from the tray opens a small window, not the full app.
  6. The tray menu follows the interface language and updates without a restart when the language changes.
  7. The tray is not available on platforms that do not support it, and the setting is hidden there rather than shown broken.
- **Data:** local setting per device.
- **API and events:** native tray integration; event `capture.surface_used` with `tray`.
- **UI:** tray menu with three items and a settings row.
- **Repo placement:** `apps/native/src-tauri/` tray (new), `apps/web/app/settings/` (extend), tests `apps/web/tests/tray.test.ts` (new).
- **Dependencies:** WDG-002, DSK-001.
- **Acceptance:**
  - [ ] Three menu items exist and the count is in the tooltip.
  - [ ] Turning the tray off keeps the app reachable.
  - [ ] Close does not quit when the tray is on, and says so once.
  - [ ] The setting is hidden where unsupported.
- **Test plan:** manual on Windows, macOS and Linux, language change check.
- **Sources:** our design.
- **Baseline:** `[ ]` no tray exists.
- **Arabic and RTL:** menu labels follow interface language.

### WDG-007 Refresh budget and honesty

- **Parent / sub-features:** WDG-001.
- **What it does:** The widget refreshes at a rate the platform allows, shows its own age when the data is old, and never drains the battery to look current.
- **Rules and edge cases:**
  1. Refresh happens on a platform-appropriate cadence, not more than every 15 minutes (proposal).
  2. A widget whose data is older than an hour shows a small age mark instead of pretending to be current.
  3. The widget refreshes on app foreground and after a capture, in addition to the cadence.
  4. No widget refresh runs in the background while the battery is below 15 percent and the device is not charging.
  5. A failed refresh keeps the last data with the age mark rather than showing an error.
  6. The widget never starts a network request more than once per refresh cycle.
  7. Turning the widget off stops its refreshes entirely.
- **Data:** last refresh time stored locally.
- **API and events:** refresh scheduling through the native layer; event `widget.refresh`.
- **UI:** the age mark and the empty state.
- **Repo placement:** `apps/native/src-tauri/` widget refresh (extend), tests `apps/web/tests/widget-refresh.test.ts` (new).
- **Dependencies:** WDG-001, ODN-001, PRF-001.
- **Acceptance:**
  - [ ] The cadence is at least 15 minutes.
  - [ ] Data older than an hour shows an age mark.
  - [ ] No refresh under 15 percent battery while unplugged.
  - [ ] A failed refresh keeps the last data.
- **Test plan:** unit on the cadence decisions, manual battery state test, check of the age mark.
- **Sources:** `research/obsidian-inventory-17-mobile.md` (verified).
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** the age mark follows interface language.

### WDG-008 When a widget cannot show data

- **Parent / sub-features:** WDG-001.
- **What it does:** A signed out, locked or failing widget shows a usable state with one action, never a blank rectangle.
- **Rules and edge cases:**
  1. Signed out shows a sign in action that opens the app to the sign in screen.
  2. A locked app shows the count only and no titles, per WDG-003.
  3. A failing data fetch shows the last known data with the age mark.
  4. No last data shows a single line and a capture action.
  5. An app update that changes the widget layout keeps the previous layout until the new one renders.
  6. The states are the same on both platforms.
  7. The widget never shows a technical error code.
- **Data:** none.
- **API and events:** the widget data endpoint returns a state field.
- **UI:** four widget states with one action each.
- **Repo placement:** `apps/native/src-tauri/` widget states (extend), tests `apps/web/tests/widget-states.test.ts` (new).
- **Dependencies:** WDG-001, WDG-003, DPL-004.
- **Acceptance:**
  - [ ] Four states exist with one action each.
  - [ ] Locked shows counts only.
  - [ ] No technical codes appear.
  - [ ] An update does not blank the widget.
- **Test plan:** manual sign out and check, fetch failure simulation, update path test.
- **Sources:** our design.
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** state copy follows interface language.
