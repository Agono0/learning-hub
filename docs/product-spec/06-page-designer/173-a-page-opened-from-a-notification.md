# 06.173 Page designer: a page opened from a notification

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page opened from a widget is DSG-12000 and comments are DSG-2100. Pages are read through `packages/db/src/repos/canvas.ts`.

### DSG-17300 A page opened from a notification

- **Parent / sub-features:** child of DSG-12000, children DSG-17300.1 (the tap), DSG-17300.2 (the page), DSG-17300.3 (limits)
- **What it does:** Opens the right page at the right block when the user taps a notification about it.
- **Rules and edge cases:**
  - 1. A tap on a notification opens the page it is about and the app never opens the app's own home screen.
  - 2. The app opens the page at the block the notification mentions and the app never sends the user to the top.
  - 3. The app never opens a page the user cannot edit for a notification about an edit.
  - 4. The app keeps the page's own state and the app never reloads it twice for one tap.
  - 5. The app never shows a line about a notification on the page.
  - 6. The app never counts a notification tap as a page view for the page's owner.
  - 7. A page deleted before the tap opens one notice that it is gone and the app never shows an error, on the rule in DSG-12700.
- **Data:** none.
- **API and events:** the notification carries a page id and a block id.
- **UI:** the page; states: opened at a block, page gone.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, app shell (path unknown at 37105ab).
- **Dependencies:** DSG-12000, DSG-2100, DSG-12700.
- **Acceptance:**
  - [ ] Right page opened.
  - [ ] Opened at the block.
  - [ ] Only pages the user can edit.
  - [ ] No double reload.
  - [ ] One notice for a deleted page.
- **Test plan:** unit (notification target), manual script (tap a comment notification).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds pages at commit 37105ab and no rule covers opening one from a notification.
- **Arabic and RTL:** Direction independent.

### DSG-17301 A notification about a block that was deleted

- **Parent / sub-features:** child of DSG-17300, children DSG-17301.1 (the block), DSG-17301.2 (the page), DSG-17301.3 (limits)
- **What it does:** Opens the page whole when the block a notification names is no longer there.
- **Rules and edge cases:**
  - 1. A notification about a deleted block opens the page at its top and the app never shows a missing block or an error.
  - 2. The app never opens the page at another block to cover for the missing one.
  - 3. The app keeps the page's own blocks and their order.
  - 4. The app never shows a line about a block that is gone.
  - 5. The app keeps the page editable and the app never blocks a save for the missing block.
  - 6. The app never counts the open as a notification that failed.
  - 7. The app keeps the notification's own text unchanged in the user's notification list.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: block present, block gone.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17300, DSG-7500.
- **Acceptance:**
  - [ ] Page opens at the top.
  - [ ] No error shown.
  - [ ] Blocks kept.
  - [ ] Page editable.
  - [ ] Nothing counted.
- **Test plan:** unit (deleted block target), manual script (delete a commented block, then tap its notification).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a notification about a deleted block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17302 A notification the user opens twice

- **Parent / sub-features:** child of DSG-17300, children DSG-17302.1 (the second tap), DSG-17302.2 (the page), DSG-17302.3 (limits)
- **What it does:** Keeps a second tap on the same notification from opening a second copy of the page.
- **Rules and edge cases:**
  - 1. A second tap on one notification opens the page the user already has and the app never opens a second copy.
  - 2. The app keeps the user's place on the page and the app never scrolls it back to the block.
  - 3. The app never reloads the page for a second tap.
  - 4. The app never counts a second tap.
  - 5. The app keeps the page's unsaved changes and the app never discards them for a tap.
  - 6. The app never shows a line about a second tap.
  - 7. The app keeps the notification in the list until the user clears it, on the rule in DSG-2100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: first tap, second tap.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17300, DSG-2100.
- **Acceptance:**
  - [ ] No second copy.
  - [ ] Place kept.
  - [ ] No reload.
  - [ ] Unsaved changes kept.
  - [ ] Notification kept.
- **Test plan:** unit (double tap), manual script (tap one notification twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a second tap at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17303 A notification on a device with the app closed

- **Parent / sub-features:** child of DSG-17300, children DSG-17303.1 (the start), DSG-17303.2 (the page), DSG-17303.3 (limits)
- **What it does:** Starts the app on the right page when a tap comes with the app closed.
- **Rules and edge cases:**
  - 1. A tap with the app closed starts the app and opens the page and the app never shows the home screen first.
  - 2. The app keeps the page's own loading and shows its blocks as they arrive.
  - 3. The app never opens a page the user is not signed in for and shows the sign-in screen instead, on the rule in DSG-4200.
  - 4. The app never loses the notification's target through the start.
  - 5. The app never counts the start as a new page for the user.
  - 6. The app never shows a line about the app being closed.
  - 7. The app keeps the page's own people and the user's access as they were.
- **Data:** none.
- **API and events:** the start reads the notification's target.
- **UI:** the page; states: app closed, app open.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, app shell (path unknown).
- **Dependencies:** DSG-17300, DSG-4200.
- **Acceptance:**
  - [ ] Right page on start.
  - [ ] No home screen first.
  - [ ] Sign-in when needed.
  - [ ] Target kept.
  - [ ] Access kept.
- **Test plan:** unit (cold start from a notification), manual script (close the app and tap a notification).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a cold start from a notification at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17304 What a notification never does

- **Parent / sub-features:** child of DSG-17300, children DSG-17304.1 (no text), DSG-17304.2 (no report), DSG-17304.3 (limits)
- **What it does:** Keeps a notification from showing a page's text, editing it or reporting the user.
- **Rules and edge cases:**
  - 1. A notification never shows a page's block text and the app never puts a block's words in the notification, on the rule in DSG-4200.
  - 2. The app never edits a page from a notification and never offers a button that does.
  - 3. The app never reports a tap and never counts notification opens per page.
  - 4. The app never tells a page's owner that someone opened their page from a notification.
  - 5. The app never keeps a notification after its page was deleted, on the rule in DSG-7500.
  - 6. The app never shows a notification for a page the user cannot open.
  - 7. The help states in one sentence that a notification opens the page it is about.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17300, DSG-4200, DSG-7500.
- **Acceptance:**
  - [ ] No block text shown.
  - [ ] No edit offered.
  - [ ] Nothing reported.
  - [ ] Owner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (read a notification's text on the lock screen).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a notification may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
