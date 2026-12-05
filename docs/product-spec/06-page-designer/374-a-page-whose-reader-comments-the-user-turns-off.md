# 06.374 Page designer: a page whose reader comments the user turns off

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user marks so a reader notices is DSG-34500, a table a reader adds rows to is DSG-37100, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37400 A page whose reader comments the user turns off

- **Parent / sub-features:** child of DSG-37100, children DSG-37400.1 (the comments), DSG-37400.2 (the user), DSG-37400.3 (limits)
- **What it does:** Turns reader comments off on a page, and never deletes the comments already there.
- **Rules and edge cases:**
  - 1. A user turns reader comments off, on the rule in DSG-37100.
  - 2. The app never deletes a comment already made, on the rule in DSG-37404.
  - 3. A user who turns them off sees what happens to the old ones, on the rule in DSG-37400.
  - 4. The app never changes the page's own words for the setting, on the rule in DSG-37400.
  - 5. A reader who looks sees no box to write in, on the rule in DSG-37402.
  - 6. The app never counts the setting as a hidden page, on the rule in DSG-37404.
  - 7. A user who turns them back on sees the box return, on the rule in DSG-37401.
- **Data:** the page's own comment setting.
- **API and events:** none.
- **UI:** the page; states: comments off.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37100.
- **Acceptance:**
  - [ ] Comments off.
  - [ ] Nothing deleted.
  - [ ] Effect named.
  - [ ] Words kept.
  - [ ] Turning back on works.
- **Test plan:** unit (setting path), manual script (turn comments off on a page with three).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers turning reader comments off.
- **Arabic and RTL:** The setting reads in the user's own direction.

### DSG-37401 A comment a reader wrote before the setting changed

- **Parent / sub-features:** child of DSG-37400, children DSG-37401.1 (the old comment), DSG-37401.2 (the reader), DSG-37401.3 (limits)
- **What it does:** Keeps a reader's earlier comment readable after comments are turned off, and never lets a new one join it.
- **Rules and edge cases:**
  - 1. An earlier comment stays readable, on the rule in DSG-37100.
  - 2. The app never lets a new comment join an old thread after the setting, on the rule in DSG-37404.
  - 3. A reader who looks sees the old comments with their days, on the rule in DSG-37401.
  - 4. The app never changes the old comments' own words, on the rule in DSG-37401.
  - 5. A reader who reads on sees no reply box, on the rule in DSG-37400.
  - 6. The app never counts the old comments as deleted, on the rule in DSG-37404.
  - 7. A reader who wants to reply sees a plain way to reach the user, on the rule in DSG-37401.
- **Data:** the page's own comment setting.
- **API and events:** none.
- **UI:** the page; states: old comments, no box.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37400.
- **Acceptance:**
  - [ ] Old ones readable.
  - [ ] No new replies.
  - [ ] Days shown.
  - [ ] Words kept.
  - [ ] Way to reach the user.
- **Test plan:** unit (old comment path), manual script (turn comments off and read the old thread).
- **Sources:** our design.
- **Baseline:** no rule covers a comment written before the setting changed at commit 37105ab.
- **Arabic and RTL:** The thread reads in the reader's own direction.

### DSG-37402 A reader who writes a comment on a page with comments off

- **Parent / sub-features:** child of DSG-37400, children DSG-37402.1 (the attempt), DSG-37402.2 (the reader), DSG-37402.3 (limits)
- **What it does:** Says plainly that comments are off, and never loses words a reader typed before finding out.
- **Rules and edge cases:**
  - 1. A reader on a page with comments off sees a plain line, on the rule in DSG-37100.
  - 2. The app never loses words a reader typed before the line, on the rule in DSG-37404.
  - 3. A reader who typed can copy them or send them to the user, on the rule in DSG-37402.
  - 4. The app never changes the page's own words for the line, on the rule in DSG-37402.
  - 5. A reader who reads on sees the page as before, on the rule in DSG-37400.
  - 6. The app never counts the attempt as a fault in the reader, on the rule in DSG-37404.
  - 7. A reader who comes back after comments return sees a box, on the rule in DSG-37402.
- **Data:** the page's own comment setting.
- **API and events:** none.
- **UI:** the page; states: comments off line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Typed words kept.
  - [ ] Sending offered.
  - [ ] Page kept.
  - [ ] Box returns later.
- **Test plan:** unit (attempt path), manual script (type a comment on a page with comments off).
- **Sources:** our design.
- **Baseline:** no rule covers a comment written on a page with comments off at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-37403 A page whose comments the user turns off for a while

- **Parent / sub-features:** child of DSG-37400, children DSG-37403.1 (the while), DSG-37403.2 (the user), DSG-37403.3 (limits)
- **What it does:** Turns comments off until a day the user picks, and never leaves them off after that day.
- **Rules and edge cases:**
  - 1. A user turns comments off until a day, on the rule in DSG-37100.
  - 2. The app never leaves them off after that day, on the rule in DSG-37404.
  - 3. A user who sets a day sees it written out, on the rule in DSG-37403.
  - 4. The app never changes the page's own words for the day, on the rule in DSG-37403.
  - 5. A reader who looks on the day sees the box again, on the rule in DSG-37400.
  - 6. The app never counts the day as a new page, on the rule in DSG-37404.
  - 7. A user who ends it early sees the box back at once, on the rule in DSG-37403.
- **Data:** the page's own comment setting.
- **API and events:** none.
- **UI:** the page; states: comments off until a day.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37400.
- **Acceptance:**
  - [ ] Day kept.
  - [ ] Nothing left off.
  - [ ] Day shown.
  - [ ] Box returns.
  - [ ] Early end works.
- **Test plan:** unit (day path), manual script (turn comments off for a day and open the page after).
- **Sources:** our design.
- **Baseline:** no rule covers comments turned off for a while at commit 37105ab.
- **Arabic and RTL:** The day reads in the user's own direction.

### DSG-37404 What turning comments off never changes

- **Parent / sub-features:** child of DSG-37400, children DSG-37404.1 (the limits), DSG-37404.2 (the reader), DSG-37404.3 (limits)
- **What it does:** Keeps the setting a rule about new comments, and never a change to the page, its sharing or the comments already there.
- **Rules and edge cases:**
  - 1. The setting never changes the page's own words, on the rule in DSG-37404.
  - 2. The setting never changes the comments already there, on the rule in DSG-37404.
  - 3. The setting never changes who can open the page, on the rule in DSG-37404.
  - 4. The setting never changes the page's own tokens, on the rule in DSG-28200.
  - 5. The setting never changes what a reader's own search finds, on the rule in DSG-37404.
  - 6. The setting never changes another page's own comments, on the rule in DSG-37404.
  - 7. The setting never changes the printed sheet's own blocks, on the rule in DSG-32700.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any setting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37400.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Old comments kept.
  - [ ] Access kept.
  - [ ] Other pages kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (turn comments off and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what turning comments off never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
