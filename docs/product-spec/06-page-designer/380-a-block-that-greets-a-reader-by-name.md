# 06.380 Page designer: a block that greets a reader by name

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user writes in two languages is DSG-37700, a block the user marks so a reader notices is DSG-34500, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38000 A block that greets a reader by name

- **Parent / sub-features:** child of DSG-34500, children DSG-38000.1 (the greeting), DSG-38000.2 (the user), DSG-38000.3 (limits)
- **What it does:** Greets a reader with the name they gave, and never uses a name the reader did not give.
- **Rules and edge cases:**
  - 1. A block greets a reader with the name they gave, on the rule in DSG-34500.
  - 2. The app never uses a name a reader did not give, on the rule in DSG-38004.
  - 3. A user who sets it sees where the name goes, on the rule in DSG-38000.
  - 4. The app never changes the block's own words for the greeting, on the rule in DSG-38000.
  - 5. A reader who looks sees their own name, on the rule in DSG-38002.
  - 6. The app never counts the greeting as a separate page, on the rule in DSG-38004.
  - 7. A reader who gave no name sees a plain greeting without one, on the rule in DSG-38001.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: greeted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34500.
- **Acceptance:**
  - [ ] Name used.
  - [ ] Nothing invented.
  - [ ] Place shown.
  - [ ] Words kept.
  - [ ] No name handled.
- **Test plan:** unit (greeting path), manual script (open a greeting page with and without a name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a greeting by name.
- **Arabic and RTL:** The name reads in the reader's own direction.

### DSG-38001 A name a reader wants changed

- **Parent / sub-features:** child of DSG-38000, children DSG-38001.1 (the change), DSG-38001.2 (the reader), DSG-38001.3 (limits)
- **What it does:** Lets a reader change the name a greeting uses, and never shows the old one again after they do.
- **Rules and edge cases:**
  - 1. A reader changes the name a greeting uses, on the rule in DSG-34500.
  - 2. The app never shows an old name after the change, on the rule in DSG-38004.
  - 3. A reader who changes it sees the new name at once, on the rule in DSG-38001.
  - 4. The app never changes the page's own words for the change, on the rule in DSG-38001.
  - 5. A reader who reads on sees the same page, on the rule in DSG-38000.
  - 6. The app never counts the change as a new reader, on the rule in DSG-38004.
  - 7. A reader who clears it sees the plain greeting, on the rule in DSG-38001.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: name changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38000.
- **Acceptance:**
  - [ ] Change works.
  - [ ] Old name gone.
  - [ ] New name shown.
  - [ ] Words kept.
  - [ ] Clearing works.
- **Test plan:** unit (change path), manual script (change a greeting name and reload).
- **Sources:** our design.
- **Baseline:** no rule covers a name a reader wants changed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38002 A greeting a reader hears with a screen reader

- **Parent / sub-features:** child of DSG-38000, children DSG-38002.1 (the reader), DSG-38002.2 (the reader), DSG-38002.3 (limits)
- **What it does:** Reads a greeting in one smooth line, and never spells the name out letter by letter.
- **Rules and edge cases:**
  - 1. A greeting reads in one smooth line, on the rule in DSG-35800.
  - 2. The app never spells a name out letter by letter, on the rule in DSG-38004.
  - 3. A reader who hears it gets the whole sentence, on the rule in DSG-38002.
  - 4. The app never changes the block's own words for the reader, on the rule in DSG-38002.
  - 5. A reader who moves on hears the next block, on the rule in DSG-38000.
  - 6. The app never counts the name as a separate heading, on the rule in DSG-38004.
  - 7. A reader with a name the reader cannot say sees a plain greeting, on the rule in DSG-38002.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: greeting read aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-38000.
- **Acceptance:**
  - [ ] One line.
  - [ ] Nothing spelled out.
  - [ ] Whole sentence.
  - [ ] Words kept.
  - [ ] Plain greeting offered.
- **Test plan:** unit (reader path), manual script (read a greeting page with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` covers reader state at commit 37105ab and no rule covers a greeting read aloud.
- **Arabic and RTL:** The greeting is spoken in the reader's own language.

### DSG-38003 A greeting a reader sees in print

- **Parent / sub-features:** child of DSG-38000, children DSG-38003.1 (the print), DSG-38003.2 (the user), DSG-38003.3 (limits)
- **What it does:** Prints a greeting without a name, and never prints one reader's own name on a sheet others read.
- **Rules and edge cases:**
  - 1. A printed greeting carries no name, on the rule in DSG-32700.
  - 2. The app never prints one reader's own name on a shared sheet, on the rule in DSG-38004.
  - 3. A user who prints sees the plain greeting, on the rule in DSG-38003.
  - 4. The app never changes the block's own words for the sheet, on the rule in DSG-38003.
  - 5. A reader who reads the sheet sees a greeting that fits anyone, on the rule in DSG-38000.
  - 6. The app never counts the plain greeting as a missing block, on the rule in DSG-38004.
  - 7. A user who prints from their own account sees their own name, on the rule in DSG-38003.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the print preview; states: no name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38000.
- **Acceptance:**
  - [ ] No name in print.
  - [ ] Nothing personal on a sheet.
  - [ ] Plain greeting.
  - [ ] Words kept.
  - [ ] Own print has the name.
- **Test plan:** unit (print path), manual script (print a greeting page from two accounts).
- **Sources:** our design.
- **Baseline:** no rule covers a greeting on a printed sheet at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38004 What a greeting never changes

- **Parent / sub-features:** child of DSG-38000, children DSG-38004.1 (the limits), DSG-38004.2 (the reader), DSG-38004.3 (limits)
- **What it does:** Keeps a greeting the page's own first line, and never a change to the reader's own account or the page.
- **Rules and edge cases:**
  - 1. A greeting never changes a reader's own account name, on the rule in DSG-38004.
  - 2. A greeting never changes the page's own words, on the rule in DSG-38004.
  - 3. A greeting never changes the page's own block order, on the rule in DSG-38004.
  - 4. A greeting never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A greeting never changes what a reader's own search finds, on the rule in DSG-38004.
  - 6. A greeting never changes another reader's own view, on the rule in DSG-38004.
  - 7. A greeting never changes the page's own name, on the rule in DSG-38004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any greeting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38000.
- **Acceptance:**
  - [ ] Account kept.
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Search kept.
  - [ ] Other readers kept.
- **Test plan:** unit (no stored change), manual script (open a greeting page and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a greeting never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
