# 07.167 Design marketplace: following a category

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Following a publisher is MKT-14000 and the categories a reader browses are MKT-8300. Follows are stored through `packages/db/src/repos/online.ts`.

### MKT-16700 Following a category

- **Parent / sub-features:** child of MKT-8300, children MKT-16700.1 (the follow), MKT-16700.2 (the list), MKT-16700.3 (limits)
- **What it does:** Lets a reader follow a category and see it without hunting for it in the list.
- **Rules and edge cases:**
  - 1. A followed category moves to the reader's own place at the top of their list and the app never reorders the list for everyone, on the rule in MKT-5400.
  - 2. The app keeps the category's own items and its count unchanged, on the rule in MKT-15900.
  - 3. The app never follows a category on the reader's behalf.
  - 4. The app keeps the follow on the reader's account and the app never resets it on a new device, on the rule in MKT-12400.
  - 5. The app never shows a line about a follow.
  - 6. The app never counts follows as installs or as saved items.
  - 7. The app unfollows at the reader's own tap and the app never asks for a reason.
- **Data:** category_follows per reader, migration 040.
- **API and events:** POST `/api/marketplace/categories/:id/follow`.
- **UI:** the category list; states: followed, not followed.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-8300, MKT-5400, MKT-15900.
- **Acceptance:**
  - [ ] Followed category at the top.
  - [ ] Other readers' lists unchanged.
  - [ ] Follow kept on the account.
  - [ ] Nothing counted.
  - [ ] Unfollow at one tap.
- **Test plan:** unit (follow a category), manual script (follow a category and open the list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds categories at commit 37105ab and no follow table.
- **Arabic and RTL:** The followed category sits at the list's own start in the page's direction and the app never puts it on the other side.

### MKT-16701 A followed category that gets nothing new

- **Parent / sub-features:** child of MKT-16700, children MKT-16701.1 (the wait), MKT-16701.2 (the words), MKT-16701.3 (limits)
- **What it does:** Keeps a followed category from nagging the reader when nothing has changed.
- **Rules and edge cases:**
  - 1. A followed category with no new items shows nothing to the reader and the app never sends a notice about it.
  - 2. The app never shows a mark beside a followed category without new items.
  - 3. The app keeps the category at the reader's own place in the list.
  - 4. The app never counts how long a category has had nothing new.
  - 5. The app never tells a publisher that their category has followers, on the rule in MKT-4700.
  - 6. The app never shows a line about a quiet category.
  - 7. The app shows a new item in a followed category on the reader's next visit and the app never pushes a message for it.
- **Data:** none.
- **API and events:** none.
- **UI:** the category list; states: quiet, new item.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16700, MKT-4700.
- **Acceptance:**
  - [ ] No notice sent.
  - [ ] No mark shown.
  - [ ] Place kept.
  - [ ] Nothing counted.
  - [ ] New item shown on the next visit.
- **Test plan:** unit (quiet followed category), manual script (follow a category and wait).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a quiet followed category at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16702 A followed category that is removed

- **Parent / sub-features:** child of MKT-16700, children MKT-16702.1 (the removal), MKT-16702.2 (the reader), MKT-16702.3 (limits)
- **What it does:** Keeps a reader's list right when a category they follow goes away.
- **Rules and edge cases:**
  - 1. A followed category that is removed leaves the reader's list and the app never shows an empty row.
  - 2. The app keeps the reader's other follows and their places.
  - 3. The app keeps the items that were in the removed category listed, on the rule in MKT-14901.
  - 4. The app never moves the reader's follows into another category.
  - 5. The app never tells the reader that a category was removed.
  - 6. The app never shows a line about a removed category in the list.
  - 7. The app keeps the reader's saved items from that category, on the rule in MKT-9500.
- **Data:** category_follows rows removed with the category.
- **API and events:** none.
- **UI:** the category list; states: followed, gone.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16700, MKT-14901, MKT-9500.
- **Acceptance:**
  - [ ] Row gone.
  - [ ] Other follows kept.
  - [ ] Items still listed.
  - [ ] Saved items kept.
  - [ ] No line shown.
- **Test plan:** unit (remove a followed category), manual script (follow a category, then remove it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removed followed category at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16703 A reader who follows many categories

- **Parent / sub-features:** child of MKT-16700, children MKT-16703.1 (the list), MKT-16703.2 (the reader), MKT-16703.3 (limits)
- **What it does:** Keeps the category list usable when a reader follows more categories than fit on one screen.
- **Rules and edge cases:**
  - 1. A list with more follows than fit shows the reader's own order and the app never cuts the list short.
  - 2. The app keeps the rest of the categories below the followed ones and the app never hides them.
  - 3. The app never moves a followed category out of the reader's order for space.
  - 4. The app keeps the list's own scroll place and the app never resets it.
  - 5. The app never shows a count of follows.
  - 6. The app never shows a line about a long list.
  - 7. The app keeps every followed category's own items reachable.
- **Data:** category_follows per reader.
- **API and events:** none.
- **UI:** the category list; states: few follows, many.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16700, MKT-13800.
- **Acceptance:**
  - [ ] Full list shown.
  - [ ] Others kept below.
  - [ ] Order kept.
  - [ ] Scroll kept.
  - [ ] No count shown.
- **Test plan:** unit (many follows), manual script (follow many categories and open the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers many follows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16704 What a follow never does

- **Parent / sub-features:** child of MKT-16700, children MKT-16704.1 (no install), MKT-16704.2 (no report), MKT-16704.3 (limits)
- **What it does:** Keeps a follow from installing items, reaching a publisher or reporting the reader.
- **Rules and edge cases:**
  - 1. A follow never installs an item from the category and the app never adds one to a page.
  - 2. The app never counts a follow as an install or as a saved item, on the rule in MKT-13201.
  - 3. The app never reports follows and never counts readers per category.
  - 4. The app never tells a publisher how many readers follow their category, on the rule in MKT-4700.
  - 5. The app never follows a category for a reader who never opened it.
  - 6. The app never shows a line asking the reader to follow more categories.
  - 7. The help states in one sentence that following a category only keeps it at the top of the reader's list.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16700, MKT-13201, MKT-4700.
- **Acceptance:**
  - [ ] Nothing installed.
  - [ ] Nothing counted as an install.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (follow a category and read an item's count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a follow may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
