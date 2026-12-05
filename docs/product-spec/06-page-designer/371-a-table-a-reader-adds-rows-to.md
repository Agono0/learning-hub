# 06.371 Page designer: a table a reader adds rows to

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table the user filters down is DSG-35600, a page whose blocks the user orders by a value is DSG-35200, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37100 A table a reader adds rows to

- **Parent / sub-features:** child of DSG-35600, children DSG-37100.1 (the row), DSG-37100.2 (the reader), DSG-37100.3 (limits)
- **What it does:** Lets a reader add a row to a table the user opened for it, and never lets them change the rows already there.
- **Rules and edge cases:**
  - 1. A reader adds a row to a table the user opened, on the rule in DSG-35600.
  - 2. The app never lets a reader change a row already there, on the rule in DSG-37104.
  - 3. A reader who adds one sees the row in its place, on the rule in DSG-37100.
  - 4. The app never changes the table's own heading for the row, on the rule in DSG-37100.
  - 5. A reader who looks sees their own row marked, on the rule in DSG-37102.
  - 6. The app never counts the row as a new table, on the rule in DSG-37104.
  - 7. A reader who adds a second sees both in order, on the rule in DSG-37101.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: row added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35600.
- **Acceptance:**
  - [ ] Row added.
  - [ ] Others locked.
  - [ ] Placed right.
  - [ ] Heading kept.
  - [ ] Second row works.
- **Test plan:** unit (row path), manual script (add two rows to an open table).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a reader adding rows.
- **Arabic and RTL:** Rows follow the reader's own reading direction.

### DSG-37101 A row a reader wants to take back

- **Parent / sub-features:** child of DSG-37100, children DSG-37101.1 (the take back), DSG-37101.2 (the reader), DSG-37101.3 (limits)
- **What it does:** Lets a reader take back their own row, and never lets them take back another reader's.
- **Rules and edge cases:**
  - 1. A reader takes back their own row, on the rule in DSG-35600.
  - 2. The app never lets a reader take back another reader's row, on the rule in DSG-37104.
  - 3. A reader who takes one back sees it gone in plain words, on the rule in DSG-37101.
  - 4. The app never changes the other rows' own order, on the rule in DSG-37101.
  - 5. A reader who looks sees the table as it was, on the rule in DSG-37100.
  - 6. The app never counts the take back as an edit by the user, on the rule in DSG-37104.
  - 7. A reader who adds a row again sees a fresh one, on the rule in DSG-37101.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: row taken back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37100.
- **Acceptance:**
  - [ ] Own row goes.
  - [ ] Other rows stay.
  - [ ] Stated plainly.
  - [ ] Order kept.
  - [ ] Fresh row works.
- **Test plan:** unit (take back path), manual script (add a row then take it back).
- **Sources:** our design.
- **Baseline:** no rule covers a row a reader wants to take back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37102 A row a reader fills in the wrong column

- **Parent / sub-features:** child of DSG-37100, children DSG-37102.1 (the column), DSG-37102.2 (the reader), DSG-37102.3 (limits)
- **What it does:** Says plainly when a row's own value sits in the wrong column, and never moves it for the reader without asking.
- **Rules and edge cases:**
  - 1. A value in the wrong column says so plainly, on the rule in DSG-35600.
  - 2. The app never moves a reader's own value without asking, on the rule in DSG-37104.
  - 3. A reader who sees it can fix it in one step, on the rule in DSG-37102.
  - 4. The app never changes the reader's own other values, on the rule in DSG-37102.
  - 5. A reader who fixes it sees the row right, on the rule in DSG-37100.
  - 6. The app never counts the fix as a new row, on the rule in DSG-37104.
  - 7. A reader who leaves it sees the row marked, on the rule in DSG-37102.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: value in the wrong column.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37100.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Nothing moved silently.
  - [ ] Fix in one step.
  - [ ] Other values kept.
  - [ ] Row right after.
- **Test plan:** unit (column path), manual script (put a date in the name column).
- **Sources:** our design.
- **Baseline:** no rule covers a row filled in the wrong column at commit 37105ab.
- **Arabic and RTL:** The mark reads in the reader's own direction.

### DSG-37103 A table that collects more rows than the user expected

- **Parent / sub-features:** child of DSG-37100, children DSG-37103.1 (the crowd), DSG-37103.2 (the user), DSG-37103.3 (limits)
- **What it does:** Says plainly when a table fills up, and never drops a reader's row to make room.
- **Rules and edge cases:**
  - 1. A table that fills up says so plainly, on the rule in DSG-35600.
  - 2. The app never drops a reader's own row to make room, on the rule in DSG-37104.
  - 3. A user who looks sees how many rows came in, on the rule in DSG-37103.
  - 4. The app never changes the rows already there for the crowd, on the rule in DSG-37103.
  - 5. A reader who adds to a full table sees one plain line, on the rule in DSG-37100.
  - 6. The app never counts the full table as a closed page, on the rule in DSG-37104.
  - 7. A user who raises the limit sees the next rows come in, on the rule in DSG-37103.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: table full.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37100.
- **Acceptance:**
  - [ ] Full state named.
  - [ ] No row dropped.
  - [ ] Count shown.
  - [ ] Existing rows kept.
  - [ ] Raising works.
- **Test plan:** unit (full path), manual script (fill a table to its limit and add one more).
- **Sources:** our design.
- **Baseline:** no rule covers a table that fills up at commit 37105ab.
- **Arabic and RTL:** The count reads in the user's own number format.

### DSG-37104 What a reader's row never changes

- **Parent / sub-features:** child of DSG-37100, children DSG-37104.1 (the limits), DSG-37104.2 (the reader), DSG-37104.3 (limits)
- **What it does:** Keeps a reader's row their own line in a table, and never a change to the table's heading, the page or another reader's row.
- **Rules and edge cases:**
  - 1. A reader's row never changes the table's own heading, on the rule in DSG-37104.
  - 2. A reader's row never changes another reader's own row, on the rule in DSG-37104.
  - 3. A reader's row never changes the page's own words, on the rule in DSG-37104.
  - 4. A reader's row never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A reader's row never changes the page's own name, on the rule in DSG-37104.
  - 6. A reader's row never changes what the page shows on a printed sheet, on the rule in DSG-32700.
  - 7. A reader's row never changes the table's own filter, on the rule in DSG-35600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any reader row.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37100.
- **Acceptance:**
  - [ ] Heading kept.
  - [ ] Other rows kept.
  - [ ] Page words kept.
  - [ ] Filter kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (add a row and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a reader's row never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
