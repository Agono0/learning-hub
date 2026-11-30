# 04.67 Error and state detail for result grouping, jump mode, create from palette and breadcrumbs

Per state and per error detail that deepens PGS-062, PGS-063, PGS-064 and PGS-080. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-02-blocks.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-062, 063, 064 and 080 give the main rules; empty, cap and failure states are not written out.

### PGS-810 [ ] Grouping and order rules

- **Parent / sub-features:** deepens PGS-062. Children .1 rules, .2 states, .3 errors.
- **What it does:** Kind priority is pages and notes, cards, tasks, lessons and courses, then others alphabetically, from one constant module, per PGS-062 rule 1.
- **Rules and edge cases:**
  1. Kind priority is pages and notes, cards, tasks, lessons and courses, then others alphabetically, from one constant module, per PGS-062 rule 1.
  2. Within a kind exact title beats prefix, then substring, then body, then recency, per rule 2.
  3. A group never mixes kinds even if scores interleave, per rule 6.
  4. The first result is selected so Enter acts at once.
  5. Done tasks never outrank open tasks with the same score, per rule 4.
  6. A tie on every key orders by id so order is stable.
  7. A result list changing under the cursor keeps the selected id if still present.
  8. Order is the same in the palette and on the search page.
- **Data:** none new.
- **API and events:** `GET /api/search`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/order.ts` (new).
- **Dependencies:** PGS-062
- **Acceptance:**
  - [ ] One constant module.
  - [ ] Done task never outranks open.
  - [ ] Stable ties.
- **Test plan:** order tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-811 [ ] Group display states

- **Parent / sub-features:** deepens PGS-062. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each header shows the total count while five rows render, and show all N expands in place, per PGS-062 rule 3.
- **Rules and edge cases:**
  1. Each header shows the total count while five rows render, and show all N expands in place, per PGS-062 rule 3.
  2. A zero hit kind is omitted in the palette and dimmed with zero on the search page, per rule 5.
  3. Reordering kind priority is a setting with a reset affecting both surfaces, per rule 7.
  4. Expanding keeps the selection.
  5. A group with an error from the API shows a retry row and other groups still render.
  6. Collapsed state is not stored.
  7. Counts above 999 show 999 plus.
  8. Headers are read as headings by screen readers.
- **Data:** none new.
- **API and events:** none beyond search.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/SearchGroups.tsx` (new).
- **Dependencies:** PGS-062
- **Acceptance:**
  - [ ] Show all expands in place.
  - [ ] Zero kind dimmed on page.
  - [ ] Group error isolated.
- **Test plan:** group tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-812 [ ] Jump matching rules

- **Parent / sub-features:** deepens PGS-063. Children .1 rules, .2 states, .3 errors.
- **What it does:** Fuzzy tolerates one transposition and one dropped character per term of four or more characters, and exact prefix wins, per PGS-063 rule 1.
- **Rules and edge cases:**
  1. Fuzzy tolerates one transposition and one dropped character per term of four or more characters, and exact prefix wins, per PGS-063 rule 1.
  2. An alias hit shows the title with the alias as a second line, per rule 2.
  3. Recency bonus decays over seven days and never beats an exact title, per rule 3.
  4. Trashed pages are excluded, per rule 4.
  5. Other workspace titles are never suggested, per rule 5.
  6. Matching is case and diacritic insensitive, and Arabic letter variants match.
  7. Terms under four characters match exactly.
  8. Fuzzy never matches on blank terms.
- **Data:** none new.
- **API and events:** `GET /api/search/pages`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/jump.ts` (new).
- **Dependencies:** PGS-063
- **Acceptance:**
  - [ ] One typo tolerated.
  - [ ] Exact title beats recency.
  - [ ] Other workspace hidden.
- **Test plan:** jump tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-813 [ ] Jump list states

- **Parent / sub-features:** deepens PGS-063. Children .1 rules, .2 states, .3 errors.
- **What it does:** The mode caps at 50 results and the footer states the cap, per PGS-063 rule 6.
- **Rules and edge cases:**
  1. The mode caps at 50 results and the footer states the cap, per PGS-063 rule 6.
  2. An empty query lists the ten most recent pages, per rule 7.
  3. Recents are per device with timestamps in local storage.
  4. A recent page since deleted is dropped from the list.
  5. A server failure falls back to local recents with a notice.
  6. A no result query shows the create row at the end.
  7. Arrow keys wrap at the ends.
  8. Enter on a result opens it in the current tab and a modifier opens a new tab.
- **Data:** none new.
- **API and events:** same endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/JumpList.tsx` (new).
- **Dependencies:** PGS-063
- **Acceptance:**
  - [ ] Footer states cap.
  - [ ] Deleted recent dropped.
  - [ ] Failure shows recents.
- **Test plan:** list tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-814 [ ] Create row rules

- **Parent / sub-features:** deepens PGS-064. Children .1 rules, .2 states, .3 errors.
- **What it does:** The create row is never selected by default, per PGS-064 rule 1.
- **Rules and edge cases:**
  1. The create row is never selected by default, per PGS-064 rule 1.
  2. It states the parent such as Create in Inbox, per rule 2.
  3. A title that matches an alias offers open the aliased page first, per rule 3.
  4. A title over 200 characters is refused and the input keeps its text, per rule 4.
  5. In search mode it shows only when there are no results, per the description.
  6. A whitespace only title is not offered.
  7. Matching existing title exactly hides the create row.
  8. The row text is read as a button.
- **Data:** none new.
- **API and events:** `POST /api/pages`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/CreateRow.tsx` (new).
- **Dependencies:** PGS-064
- **Acceptance:**
  - [ ] Never default selected.
  - [ ] Alias offers open.
  - [ ] Over 200 refused.
- **Test plan:** create row tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-815 [ ] Create outcome states

- **Parent / sub-features:** deepens PGS-064. Children .1 rules, .2 states, .3 errors.
- **What it does:** Creation is one write with a toast carrying undo for ten seconds, per PGS-064 rule 5.
- **Rules and edge cases:**
  1. Creation is one write with a toast carrying undo for ten seconds, per PGS-064 rule 5.
  2. Offline the row is disabled with an explanation, per rule 6.
  3. A created page enters recents at once, per rule 7.
  4. A server rejection keeps the palette open with the reason.
  5. Undo trashes the page and removes it from recents.
  6. A double Enter creates one page.
  7. The new page opens with the title focused for edit.
  8. Emits page.created once.
- **Data:** none new.
- **API and events:** `POST /api/pages` with title and parent_id.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-from-palette.ts` (new).
- **Dependencies:** PGS-064
- **Acceptance:**
  - [ ] Undo for 10 seconds.
  - [ ] Double Enter one page.
  - [ ] Offline disabled.
- **Test plan:** outcome tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-816 [ ] Breadcrumb collapse rules

- **Parent / sub-features:** deepens PGS-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** The chain follows the parent chain and a move updates it at once, per PGS-080 rule 1.
- **Rules and edge cases:**
  1. The chain follows the parent chain and a move updates it at once, per PGS-080 rule 1.
  2. Above four levels it shows the root, overflow, parent and current, and overflow lists skipped ancestors in order, per rule 2.
  3. Crumbs truncate at 24 characters with full title on hover and focus, per rule 3.
  4. The last crumb is not a link.
  5. A database row shows its database as parent.
  6. An untitled crumb shows Untitled.
  7. Crumb titles are bidi isolated.
  8. The overflow control is keyboard operable and closes on Escape.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/Breadcrumbs.tsx` (new).
- **Dependencies:** PGS-080
- **Acceptance:**
  - [ ] Overflow in order.
  - [ ] Truncate at 24.
  - [ ] Move updates at once.
- **Test plan:** crumb tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-817 [ ] Breadcrumb special cases

- **Parent / sub-features:** deepens PGS-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** A trashed ancestor is struck and not clickable while the current page renders normally, per PGS-080 rule 4.
- **Rules and edge cases:**
  1. A trashed ancestor is struck and not clickable while the current page renders normally, per PGS-080 rule 4.
  2. A shared page not in the tree shows one crumb with the shared indicator, per rule 6.
  3. The breadcrumb is hidden on the phone shell, per rule 5.
  4. Clicking uses client navigation and keeps sidebar scroll, per rule 7.
  5. An ancestor the viewer cannot read shows as a locked crumb with no title.
  6. A cycle in the parent chain is cut at the first repeat and logged.
  7. Depth is read from the page payload ancestors list.
  8. A missing ancestor shows a gap marker and the rest of the chain.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/ancestors.ts` (new).
- **Dependencies:** PGS-080
- **Acceptance:**
  - [ ] Shared shows one crumb.
  - [ ] Locked crumb has no title.
  - [ ] Cycle cut.
- **Test plan:** special case tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
