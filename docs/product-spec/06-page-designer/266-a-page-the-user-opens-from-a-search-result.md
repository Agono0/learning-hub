# 06.266 Page designer: a page the user opens from a search result

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search results and filters are DSG-3300, a page opened in two windows is DSG-17500, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-26600 A page the user opens from a search result

- **Parent / sub-features:** child of DSG-3300, children DSG-26600.1 (the open), DSG-26600.2 (the user), DSG-26600.3 (limits)
- **What it does:** Opens the page a search result names and puts the user where the match is, and never opens a page the result only mentioned.
- **Rules and edge cases:**
  - 1. A result opens the page it names, on the rule in DSG-3300.
  - 2. The app never opens a page that a result only mentions in its own words, on the rule in DSG-26604.
  - 3. A user who opens a result sees the block the match sits in, on the rule in DSG-26600.
  - 4. The app never scrolls the user past the match to the top of the page, on the rule in DSG-26600.
  - 5. A result whose page was deleted says so and stays in the list, on the rule in `packages/db/src/repos/canvas.ts`.
  - 6. The app never opens a result the user's own permissions hide, on the rule in DSG-26604.
  - 7. A user who opens a result and edits the block keeps the search list behind them, on the rule in DSG-26600.
- **Data:** the page and the block the match sits in.
- **API and events:** none.
- **UI:** the page; states: opened at a match.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-3300.
- **Acceptance:**
  - [ ] Named page opens.
  - [ ] Match in view.
  - [ ] No scroll to the top.
  - [ ] Deleted page says so.
  - [ ] List kept behind.
- **Test plan:** unit (open path), manual script (open a page from a search result and check the match is in view).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds pages and their blocks at commit 37105ab and no rule covers opening one from a search result.
- **Arabic and RTL:** The match is brought into view the same way in both directions.

### DSG-26601 An edit made before the page finished loading

- **Parent / sub-features:** child of DSG-26600, children DSG-26601.1 (the early edit), DSG-26601.2 (the user), DSG-26601.3 (limits)
- **What it does:** Holds an edit the user makes before the page has loaded and applies it once, and never loses it or applies it twice.
- **Rules and edge cases:**
  - 1. An edit made before the page loads is applied once when it does, on the rule in DSG-26600.
  - 2. The app never applies such an edit twice, on the rule in DSG-26604.
  - 3. A user who types into a block before it loads sees their own words once it does, on the rule in DSG-26601.
  - 4. The app never replaces a block's own text with the stored version after an early edit, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. A user whose early edit cannot be applied sees a plain line and keeps the words on screen, on the rule in DSG-26601.
  - 6. The app never counts an unapplied early edit as a change to the page, on the rule in DSG-26600.
  - 7. A user who closes the page before it loads keeps the early edit in the local draft, on the rule in DSG-26601.
- **Data:** the block's own text and the early edit.
- **API and events:** none.
- **UI:** the page; states: loading with an edit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-26600.
- **Acceptance:**
  - [ ] Applied once.
  - [ ] Never twice.
  - [ ] Words kept.
  - [ ] Plain line on failure.
  - [ ] Draft keeps it.
- **Test plan:** unit (early edit path), manual script (type into a block while the page loads).
- **Sources:** our design.
- **Baseline:** no rule covers an edit made before the page finished loading at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26602 A result the user opens in a second window

- **Parent / sub-features:** child of DSG-26600, children DSG-26602.1 (the second window), DSG-26602.2 (the user), DSG-26602.3 (limits)
- **What it does:** Opens a result in a second window while the search list stays in the first, and never shows two different versions of the same page.
- **Rules and edge cases:**
  - 1. A result opened in a second window shows the same page as the first, on the rule in DSG-17500.
  - 2. The app never shows two versions of one page's blocks across the windows, on the rule in DSG-26604.
  - 3. A user who edits in the second window sees the change in the first, on the rule in DSG-26602.
  - 4. The app never opens a second copy of a page the user already has open, on the rule in DSG-17500.
  - 5. A user who closes the second window keeps the search list in the first, on the rule in DSG-26600.
  - 6. The app never loses a block the user moved in the second window when the first reloads, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who opens a result in a second window on a phone gets one window, on the rule in DSG-26602.
- **Data:** the page and its blocks.
- **API and events:** none.
- **UI:** the page; states: second window.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-26600.
- **Acceptance:**
  - [ ] One version.
  - [ ] Change seen in both.
  - [ ] No second copy.
  - [ ] List kept.
  - [ ] One window on a phone.
- **Test plan:** unit (window path), manual script (open a result in a second window and edit there).
- **Sources:** our design.
- **Baseline:** no rule covers a result the user opens in a second window at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26603 A result for a page whose own title changed

- **Parent / sub-features:** child of DSG-26600, children DSG-26603.1 (the old title), DSG-26603.2 (the user), DSG-26603.3 (limits)
- **What it does:** Opens the right page from a result that still shows the page's old title, and never opens a page whose title now belongs to something else.
- **Rules and edge cases:**
  - 1. A result that shows an old title opens the page it belongs to, on the rule in DSG-26600.
  - 2. The app never opens a different page because a title moved to it, on the rule in DSG-26604.
  - 3. A user who opens such a result sees the page's own current title at the top, on the rule in DSG-26603.
  - 4. The app never keeps showing the old title in the result after the user opens it, on the rule in DSG-26603.
  - 5. A user who searches again finds the page by its current title, on the rule in DSG-3300.
  - 6. The app never counts a renamed page as a new result, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who opens an old result after the page was renamed twice still lands on it, on the rule in DSG-26600.
- **Data:** the page and its current title.
- **API and events:** none.
- **UI:** the page; states: old title in the result.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its title.
- **Dependencies:** DSG-26600.
- **Acceptance:**
  - [ ] Right page opens.
  - [ ] Current title shown.
  - [ ] Result refreshes.
  - [ ] Search finds it.
  - [ ] Twice renamed works.
- **Test plan:** unit (rename path), manual script (rename a page and open its old result).
- **Sources:** our design.
- **Baseline:** no rule covers a result for a page whose own title changed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26604 What opening from a search result never changes

- **Parent / sub-features:** child of DSG-26600, children DSG-26604.1 (the limits), DSG-26604.2 (the user), DSG-26604.3 (limits)
- **What it does:** Keeps opening a result a read, and never a change to the page, the search list, or what the user can see.
- **Rules and edge cases:**
  - 1. Opening a result never changes the page's own blocks or their order, on the rule in DSG-26600.
  - 2. Opening a result never changes the search list or its own filters, on the rule in DSG-3300.
  - 3. Opening a result never changes who can see the page, on the rule in DSG-26604.
  - 4. Opening a result never changes the page's own history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. Opening a result never changes the block the match sits in, on the rule in DSG-26600.
  - 6. Opening a result never changes another person's own view of the page, on the rule in DSG-26602.
  - 7. Opening a result never changes what the user's own next search finds, on the rule in DSG-3300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any open from a result.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-26600.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] List kept.
  - [ ] Permissions kept.
  - [ ] History kept.
  - [ ] Next search normal.
- **Test plan:** unit (no stored change), manual script (open several results and compare the page and the list).
- **Sources:** our design.
- **Baseline:** no rule covers what opening from a search result never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
