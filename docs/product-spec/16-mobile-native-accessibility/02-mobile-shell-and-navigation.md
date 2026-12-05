# 16.2 Mobile shell, navigation and device behavior

**Status:** reachable - `apps/web/app/inbox/page.tsx` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-17-mobile.md` (docs only, nothing run) and `../research/android-platform-07.md` (flagged provisional: Android developer docs fetched without a terms check). Platform claims that were not read in a primary source are marked `[unverified]`. Our design decisions are marked `proposal` where a number is chosen.

### MOB-001 Back gesture and back button contract

- **Parent / sub-features:** MOB-000 shell. Children MOB-002 tab bar, MOB-003 resume.
- **What it does:** Android hardware back and the iOS edge swipe do the same thing: close the topmost overlay, then leave the screen, then leave the section, then ask before leaving the app. A user never lands on a blank screen and never exits by accident from a deep screen.
- **Rules and edge cases:**
  1. Order of consumption: open sheet, open dialog, open command palette, edit mode, nested page, section root, app exit.
  2. An editor with unsaved changes shows a discard sheet before the back action leaves the page.
  3. Back during a running focus session keeps the session and shows the mini timer, it does not end the session.
  4. Back inside a multi-step form returns to the previous step before leaving the form.
  5. A back press with nothing left to pop at the section root goes to the home tab, and a second press within 2 seconds exits (proposal).
  6. Back is never used to dismiss a destructive confirmation; that dialog requires a choice.
- **Data:** none; the stack is held in memory and mirrored in the URL on web.
- **API and events:** native command `app_back_intent` (new in `apps/native/src-tauri/src/lib.rs`), web equivalent a `popstate` handler in `apps/web/src/platform/shims/navigation.ts` (new).
- **UI:** a shared `useBackHandler` hook registers a handler with a priority; the shell renders a discard sheet and a "press again to exit" toast.
- **Repo placement:** `apps/web/src/platform/shims/navigation.ts` (new), `apps/web/src/ui/AppShell.tsx` (new), native `apps/native/src-tauri/src/navigation.rs` (new), tests `apps/web/tests/back-contract.test.ts` (new).
- **Dependencies:** MOB-002, MOB-005.
- **Acceptance:**
  - [ ] Each overlay closes on back in the stated order.
  - [ ] Unsaved editor changes trigger the discard sheet.
  - [ ] Back during a focus session keeps the session alive.
  - [ ] The exit toast appears only at the section root.
- **Test plan:** handler unit test over a stack of handlers, device test on Android with gesture navigation and 3-button navigation, manual on iOS.
- **Sources:** our design; Android back behavior background in `../research/android-platform-07.md` (flagged provisional).
- **Baseline:** `[ ]` no shared back handler exists; the shell is web-first today.
- **Arabic and RTL:** the iOS edge swipe side mirrors in RTL so the gesture starts from the reading-start edge.

### MOB-002 Bottom tab bar with five destinations

- **Parent / sub-features:** MOB-001.
- **What it does:** The phone shell has a bottom bar with Home, Learn, Capture, Library and You. A tab keeps its own navigation stack, and returning to a tab restores the last screen.
- **Rules and edge cases:**
  1. Five tabs at most; a sixth destination lives inside You.
  2. Tapping the active tab pops its stack to the root, a second tap scrolls the root to the top.
  3. The bar hides on scroll down and returns on scroll up, and is always visible when a keyboard is open.
  4. Each tab has a badge for at most one count, and the count is a number up to 99 then "99+".
  5. The bar respects the bottom safe area and never overlaps content; the content container reserves its height.
  6. In landscape the bar stays at the bottom on phones and becomes a side rail on tablets.
- **Data:** none; tab order is fixed.
- **API and events:** none.
- **UI:** `TabBar` component with an active indicator that slides, icon plus label, and a focus ring for keyboard users.
- **Repo placement:** `apps/web/src/ui/TabBar.tsx` (new), shell layout `apps/web/src/ui/AppShell.tsx` (new), tests `apps/web/tests/tab-bar.test.ts` (new).
- **Dependencies:** MOB-001, A11-008.
- **Acceptance:**
  - [ ] Five tabs render with labels and 44 px targets.
  - [ ] Returning to a tab restores its last screen.
  - [ ] A second tap on the active tab scrolls to top.
  - [ ] Content is not covered by the bar on a notched device.
- **Test plan:** UI test on stack restore, visual test at 3 device sizes, manual on a notched phone.
- **Sources:** our design; bottom navigation patterns noted in `../research/obsidian-inventory-17-mobile.md` (docs only, nothing run).
- **Baseline:** `[ ]` no mobile tab shell exists.
- **Arabic and RTL:** tab order runs right to left in RTL, icons keep their meaning, labels are translated and never truncated with an ellipsis in Arabic.

### MOB-003 Resume where the user left off

- **Parent / sub-features:** MOB-001, MOB-004.
- **What it does:** After the app is killed by the system, reopening returns to the same screen, scroll position and open document, without re-running the network load for data that is already stored.
- **Rules and edge cases:**
  1. The shell persists the last route, the scroll offset and the open document id, written at most once per 2 seconds.
  2. A restore that points at a deleted item falls back to the parent list with a one-line notice.
  3. A restore never reopens a modal that was open at kill time, except a running exam, which resumes with its timer.
  4. The restore path is skipped when the app was killed by the user with a swipe from the recents list (proposal).
  5. A cold start with no stored state opens Home.
- **Data:** a `shell_state` record in local storage and in the native preferences store, keyed by device.
- **API and events:** none; local only.
- **UI:** no new screen; the fallback notice is a toast.
- **Repo placement:** `apps/web/src/platform/shims/storage.ts` (existing, verify), `apps/web/src/lib/route-memory.ts` (new), native `apps/native/src-tauri/src/lib.rs` (existing) for the preferences store.
- **Dependencies:** MOB-001, area 12 offline.
- **Acceptance:**
  - [ ] Reopening after a system kill lands on the same screen and offset.
  - [ ] A deleted target falls back with a notice.
  - [ ] An exam resumes with the remaining time.
  - [ ] A fresh install opens Home.
- **Test plan:** device test with "don't keep activities" enabled on Android, manual force quit on iOS.
- **Sources:** our design; app state restoration is described as a platform expectation in `../research/obsidian-inventory-17-mobile.md` (docs only).
- **Baseline:** `[ ]` no route memory exists.
- **Arabic and RTL:** the restored scroll offset is stored in logical, not pixel, terms so a direction change does not land mid-sentence.

### MOB-004 Deep links and universal links

- **Parent / sub-features:** MOB-000.
- **What it does:** A link to a page, deck, card, course lesson or share invite opens the app on the right screen when installed, and the web page when not.
- **Rules and edge cases:**
  1. The URL scheme is `lh://` for native and `https://` app links for public links; both map to one router table.
  2. An unknown path opens Home with a notice, never a blank screen.
  3. A link to an item the account cannot read shows the request-access screen, not a 404.
  4. A link that arrives while signed out is stored and replayed after sign-in once.
  5. A deep link inside a running exam does not interrupt the exam; it opens after the exam ends (proposal).
  6. Every route in the router table has a web fallback URL.
- **Data:** none; the router table is code.
- **API and events:** native intent handling in `apps/native/src-tauri/src/lib.rs` (existing file, new handler), web route `apps/web/app/link/[...path]/page.tsx` (new).
- **UI:** the target screen plus a "link could not be opened" notice with the reason.
- **Repo placement:** `packages/core/src/links/router.ts` (new), native `apps/native/src-tauri/src/deep_link.rs` (new), tests `packages/core/tests/link-router.test.ts` (new).
- **Dependencies:** MOB-001, area 11 access, area 04 routes.
- **Acceptance:**
  - [ ] Every router entry has a web fallback.
  - [ ] An unknown path shows Home with a notice.
  - [ ] A denied item shows the request-access screen.
  - [ ] A pre-sign-in link is replayed once.
- **Test plan:** unit over the router table, device test with `adb shell am start` and with a tapped link, manual on iOS.
- **Sources:** our design; URI handling for notes is described in `../research/obsidian-inventory-18-uri-cli.md` (docs only) as a comparison.
- **Baseline:** `[ ]` no deep link handling exists in the shell.
- **Arabic and RTL:** a deep link path never carries Arabic text; the slug is ASCII and the title is rendered from the record.

### MOB-005 Keyboard insets and text entry

- **Parent / sub-features:** MOB-000.
- **What it does:** The on-screen keyboard never covers the field being edited, the caret stays visible, and the layout does not jump when the keyboard opens or closes.
- **Rules and edge cases:**
  1. The scroll container pads by the keyboard height reported by the platform, with a 12 px gap under the field.
  2. A multi-line editor grows to at most 40 percent of the viewport before it scrolls internally.
  3. Dismissing the keyboard by dragging the list keeps the field focused but hides the keyboard.
  4. Switching between Latin and Arabic keyboards does not change the field direction; direction comes from content, not from the keyboard.
  5. A hardware keyboard hides the software keyboard and keeps all shortcuts working.
  6. Returning from the emoji picker restores the same caret position.
- **Data:** none.
- **API and events:** platform inset events through `apps/web/src/platform/shims/keyboard.ts` (new).
- **UI:** a `KeyboardAware` wrapper used by every form screen.
- **Repo placement:** `apps/web/src/ui/KeyboardAware.tsx` (new), native `apps/native/src-tauri/src/insets.rs` (new), test `apps/web/tests/keyboard-insets.test.ts` (new).
- **Dependencies:** MOB-002.
- **Acceptance:**
  - [ ] The focused field stays above the keyboard in every form.
  - [ ] No layout jump on keyboard open in a long form.
  - [ ] Mixed direction text keeps its own direction per paragraph.
  - [ ] Caret position survives the emoji picker.
- **Test plan:** device test on Android and iOS with 3 keyboard types, visual test with a screenshot diff.
- **Sources:** our design; the keyboard and inset behavior is `[unverified]` per platform until tested on device.
- **Baseline:** `[ ]` no keyboard inset handling exists.
- **Arabic and RTL:** the Arabic keyboard does not flip the field; bidi text follows the first strong character rule and the caret moves logically.

### MOB-006 Orientation and tablet two-pane layout

- **Parent / sub-features:** MOB-000.
- **What it does:** Phones work in portrait and landscape; tablets and foldables show a list beside a detail pane above 900 px width, and collapse to one pane below it.
- **Rules and edge cases:**
  1. Rotating keeps the scroll position and the open item.
  2. A video or a drawing canvas may lock orientation; every other screen follows the device.
  3. The two-pane split remembers its width, bounded between 30 and 45 percent.
  4. A foldable hinge gap is respected; no control sits across the hinge.
  5. In two-pane mode back closes the detail pane only.
  6. A dialog in one pane does not resize the other pane.
- **Data:** split width stored per device.
- **API and events:** platform resize events through `apps/web/src/platform/shims/viewport.ts` (new).
- **UI:** `SplitLayout` component with a draggable divider and a keyboard-resizable divider.
- **Repo placement:** `apps/web/src/ui/SplitLayout.tsx` (new), shell `apps/web/src/ui/AppShell.tsx` (new), test `apps/web/tests/split-layout.test.ts` (new).
- **Dependencies:** MOB-002, A11-009.
- **Acceptance:**
  - [ ] Rotation preserves the open item and offset.
  - [ ] The split width persists between sessions.
  - [ ] Back closes the detail pane in two-pane mode.
  - [ ] No control overlaps a hinge gap in the emulator profile.
- **Test plan:** UI test at 3 widths, manual on a tablet and a foldable profile.
- **Sources:** our design; tablet layout expectations noted in `../research/obsidian-inventory-17-mobile.md` (docs only).
- **Baseline:** `[ ]` no split layout exists.
- **Arabic and RTL:** the list pane is on the right in RTL, the divider drag direction mirrors, and the divider is reachable by keyboard in both directions.

### MOB-007 Widgets and lock screen surfaces

- **Parent / sub-features:** MOB-000 surface.
- **What it does:** A home screen widget shows today's due count, the next review time and a one-tap "start review" action. A lock screen widget shows the due count only.
- **Rules and edge cases:**
  1. The widget reads from a shared snapshot store, never from a network call in the widget process.
  2. The snapshot is refreshed on app background and at most every 15 minutes by the system scheduler (proposal, platform limits vary and are `[unverified]`).
  3. The lock screen widget shows no page titles and no deck names, only counts.
  4. Tapping the widget opens the review screen directly.
  5. A stale snapshot older than 24 hours renders a "last updated" line instead of a count.
  6. Widgets follow the system light and dark theme.
- **Data:** `widget_snapshot` JSON with `due_count`, `next_due_at`, `streak`, `updated_at`, stored in the shared container.
- **API and events:** native refresh on background in `apps/native/src-tauri/src/lib.rs` (existing file, new command `widget_snapshot_write`).
- **UI:** small, medium and lock screen variants.
- **Repo placement:** native widget code under `apps/native` (new, platform specific), snapshot builder `packages/core/src/widgets/snapshot.ts` (new), tests `packages/core/tests/widget-snapshot.test.ts` (new).
- **Dependencies:** MOB-003, area 10 review.
- **Acceptance:**
  - [ ] The widget renders the due count from the snapshot without network.
  - [ ] A stale snapshot shows the last updated line.
  - [ ] The lock screen variant shows counts only.
  - [ ] Tapping opens the review screen.
- **Test plan:** unit on the snapshot builder, manual on device with the app killed.
- **Sources:** our design; widget support per platform is `[unverified]` until read in platform docs.
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** counts use locale numerals, the widget mirrors in RTL, and the label is short enough for Arabic at the small size.

### MOB-008 App shortcuts and quick actions

- **Parent / sub-features:** MOB-000 surface.
- **What it does:** Long pressing the app icon offers New note, New card, Start focus and Search. Android also gets these as launcher shortcuts and iOS as quick actions.
- **Rules and edge cases:**
  1. Four actions at most, in a fixed order.
  2. Each action opens the target screen with the right mode already active, for example the capture box focused.
  3. An action that needs a signed-in account while signed out opens sign-in and then the action once.
  4. Shortcut labels are localized and never truncated below 12 characters.
  5. A disabled action is omitted, not shown greyed.
- **Data:** static manifest entries, plus dynamic entries for the last 2 opened documents (proposal).
- **API and events:** platform shortcut registration in `apps/native` (new).
- **UI:** no screen; the target screens open in their action mode.
- **Repo placement:** `apps/native` shortcut manifest (new), `packages/core/src/links/actions.ts` (new), tests `packages/core/tests/link-actions.test.ts` (new).
- **Dependencies:** MOB-004.
- **Acceptance:**
  - [ ] Four shortcuts appear after install.
  - [ ] Each opens its screen with the mode active.
  - [ ] A signed-out action completes after sign-in.
  - [ ] Labels are localized.
- **Test plan:** manual on Android and iOS launchers, unit on the action table.
- **Sources:** our design; the platform mechanism is `[unverified]` per OS version.
- **Baseline:** `[ ]` no shortcuts exist.
- **Arabic and RTL:** labels are translated and the launcher handles direction; no direction-specific behavior in our code.

### MOB-009 Haptic feedback with a settings gate

- **Parent / sub-features:** MOB-000 feedback.
- **What it does:** Short haptics mark a completed action, a failed action and a long-press threshold. The user can turn haptics off, and the OS silent mode is respected.
- **Rules and edge cases:**
  1. Three intensities only: light for success, medium for failure, selection tick for pickers.
  2. No haptic fires more than once per 120 ms.
  3. Haptics never carry information alone; a visual and an announcement always accompany them.
  4. The setting is per device, not per account.
  5. Haptics are skipped on devices that report no haptic support, without an error.
- **Data:** `accessibility.haptics` boolean per device.
- **API and events:** `apps/web/src/platform/haptics.ts` (existing, verify behavior) and a native command for the desktop no-op.
- **UI:** switch in settings under feedback.
- **Repo placement:** `apps/web/src/platform/haptics.ts` (existing), settings row `apps/web/app/settings/feedback/page.tsx` (new), tests `apps/web/tests/haptics.test.ts` (new).
- **Dependencies:** A11-001.
- **Acceptance:**
  - [x] A haptics helper exists in `apps/web/src/platform/haptics.ts`.
  - [ ] The setting suppresses all calls.
  - [ ] No information is carried by haptics alone.
  - [ ] Unsupported devices skip silently.
- **Test plan:** unit with a mocked navigator, manual on 3 devices.
- **Sources:** our design; the existing helper is verified code.
- **Baseline:** `[~]` helper exists, the gate and policy are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### MOB-010 Share target: receiving content from other apps

- **Parent / sub-features:** MOB-000, area 17 capture.
- **What it does:** The app appears in the system share sheet for text, links, images and files, and saves the item to the inbox with the destination optional.
- **Rules and edge cases:**
  1. A shared link saves URL plus title; a shared image saves the file plus a preview; a shared file saves the file with its name.
  2. The share sheet path never asks for a destination unless the user taps "choose".
  3. Items arriving while the app is cold are queued in a bounded store and processed on next launch.
  4. A shared item over the size limit is rejected with the limit stated.
  5. The app declares the minimum MIME types it accepts.
  6. Sharing the same URL twice within 10 seconds saves once and shows a duplicate notice.
- **Data:** share queue rows `share_inbox(id, kind, payload, received_at, state)` in migration `040` (placeholder).
- **API and events:** native share intent handler (new), `POST /api/capture/share` handler, event `capture.shared`.
- **UI:** the inbox with a new item highlighted, and a "saved from" label with the source app name when the OS provides it.
- **Repo placement:** native `apps/native/src-tauri/src/share.rs` (new), handler `apps/web/src/server/handlers/capture/share/route.ts` (new), page `apps/web/app/inbox/page.tsx` (new).
- **Dependencies:** area 17 SHR entries, MOB-003.
- **Acceptance:**
  - [ ] Text, link, image and file shares each save the right fields.
  - [ ] A cold-start share is processed on next launch.
  - [ ] Oversize items are rejected with the limit.
  - [ ] A duplicate within 10 seconds saves once.
- **Test plan:** device test from 4 source apps, handler test with fixtures, manual cold start.
- **Sources:** our design; share target mechanics are `[unverified]` per platform.
- **Baseline:** `[ ]` no share target exists; `apps/extension` covers desktop browsers only.
- **Arabic and RTL:** shared Arabic text keeps its direction and is stored as typed; the source label follows the page language.

### MOB-011 Notification channels and quiet hours

- **Parent / sub-features:** MOB-000, area 13 notifications.
- **What it does:** Review reminders, sync failures, course updates and social mentions each have their own notification channel with its own importance, and quiet hours silence all but the exam and security channels.
- **Rules and edge cases:**
  1. Four channels with fixed ids so a user's per-channel choice survives app updates.
  2. Quiet hours are a local time range and follow the device time zone; a changed time zone moves the window.
  3. Security and exam integrity notices ignore quiet hours and say so in settings.
  4. A channel with no events for 30 days is not removed, only silent.
  5. Tapping a notification opens the item and marks it read once.
  6. A notification never contains page content when the lock screen privacy setting is on.
- **Data:** `notification_prefs(user_id, channel, enabled, importance)` in migration `040` (placeholder), plus quiet hours on the settings JSON.
- **API and events:** `PATCH /api/settings/notifications`, native channel registration, event `notification.scheduled`.
- **UI:** per-channel switches with a sample notification preview, quiet hours range picker.
- **Repo placement:** core `packages/core/src/notification-center/` (existing, verify), native registration in `apps/native` (new), page `apps/web/app/settings/notifications/page.tsx` (existing or new).
- **Dependencies:** MOB-007, area 13.
- **Acceptance:**
  - [ ] Four channels exist with stable ids.
  - [ ] Quiet hours suppress non-exempt channels.
  - [ ] A time zone change moves the window.
  - [ ] Lock screen privacy hides content.
- **Test plan:** unit on the schedule resolver, device test with a 2-minute quiet window, manual.
- **Sources:** our design; notification mechanics overlap with `../research/gap6-notifications-reminders-calendar.md` (see area 13 for that lane's use).
- **Baseline:** `[~]` `packages/core/src/notification-center` exists; per-channel settings are `[ ]`.
- **Arabic and RTL:** notification text is localized at schedule time in the user's language, and Arabic text renders right to left in the system tray.

### MOB-012 Background work limits and deferred sync

- **Parent / sub-features:** MOB-000, area 12 sync.
- **What it does:** The app does the minimum work in the background: it flushes pending changes, refreshes the widget snapshot and schedules reminders, then stops. Heavy work waits for the app to be foregrounded or charging.
- **Rules and edge cases:**
  1. Background work is capped at 30 seconds per wake (proposal) and stops cleanly at the cap with the queue intact.
  2. A pending upload larger than 5 MB waits for a charging and unmetered state by default; the user can override per item.
  3. A failed background sync schedules one retry with backoff and then waits for foreground.
  4. Work is skipped when the battery saver is on, except a manual refresh.
  5. The app reports its last successful background run time in settings, so a user can see the truth.
- **Data:** `sync_queue` (existing, verify) plus `background_runs(id, started_at, ended_at, result)` in migration `040` (placeholder).
- **API and events:** native scheduler registration (new), event `sync.background.completed`.
- **UI:** settings row "Last background sync" with a time and a manual refresh.
- **Repo placement:** native `apps/native/src-tauri/src/background.rs` (new), core `packages/db/src/sync.ts` (existing), tests `apps/web/tests/background-limits.test.ts` (new).
- **Dependencies:** area 12 offline and sync.
- **Acceptance:**
  - [ ] Background work stops at the cap with the queue intact.
  - [ ] Large uploads wait for charging and unmetered by default.
  - [ ] Battery saver blocks background work except manual refresh.
  - [ ] The last run time is visible.
- **Test plan:** device test with the app backgrounded, unit on the policy resolver.
- **Sources:** our design; the platform time limits are `[unverified]` and must be read per OS before implementation.
- **Baseline:** `[ ]` no background scheduler exists.
- **Arabic and RTL:** the last-run time uses locale time format and numerals from 13.
