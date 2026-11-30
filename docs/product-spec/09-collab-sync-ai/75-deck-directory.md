# 09.75 Deck directory in a workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks) and COL-121 (permission filtering in results). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member browses the decks of a workspace they can read.

### COL-780 The list

- **Parent / sub-features:** parent COL-140, children COL-780.1 to COL-780.2
- **What it does:** A browsable list of decks the member can read.
- **Rules and edge cases:**
  1. Only decks the member can read are listed (COL-121).
  2. Each row shows name, card count, owner as text and last change date.
  3. Default order is last change, newest first.
  4. The list pages at 50 rows (proposal).
  5. An empty workspace shows an empty state with the create action for editors.
  6. A test asserts permission filtering.
- **Data:** none.
- **API and events:** `GET /api/workspaces/:id/decks`.
- **UI:** a directory tab.
- **Repo placement:** `packages/core/src/directory/list.ts` (new).
- **Dependencies:** COL-140, COL-121
- **Acceptance:**
  - [ ] Only readable decks.
  - [ ] Paged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No directory exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-781 Sorting and filtering

- **Parent / sub-features:** parent COL-780, children COL-781.1 to COL-781.2
- **What it does:** States the controls.
- **Rules and edge cases:**
  1. Sorts are last change, name and card count.
  2. Filters are tag (COL-550), owner and language (COL-350).
  3. A filter combination with no results shows a clear empty state.
  4. The choice is remembered per device.
  5. Name sort uses locale rules.
  6. A test asserts the Arabic name sort.
- **Data:** device preference.
- **API and events:** none.
- **UI:** sort and filter bars.
- **Repo placement:** `packages/core/src/directory/filter.ts` (new).
- **Dependencies:** COL-780, COL-550, COL-350
- **Acceptance:**
  - [ ] Three sorts.
  - [ ] Three filters.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No filters exist.
- **Arabic and RTL:** Sort uses Arabic collation and ignores diacritics.

### COL-782 Hiding a deck

- **Parent / sub-features:** parent COL-780, children COL-782.1 to COL-782.2
- **What it does:** States owner control of visibility in the list.
- **Rules and edge cases:**
  1. An owner can hide a deck from the directory without removing access.
  2. Members with the link still open it.
  3. Hidden decks show to owners with a hidden mark.
  4. Hiding is recorded in the settings record (HIS-220).
  5. Search follows the same hide rule for non-owners.
  6. A test asserts that hidden decks stay reachable by link.
- **Data:** a `hidden` flag.
- **API and events:** none.
- **UI:** a hide toggle.
- **Repo placement:** `packages/core/src/directory/hide.ts` (new).
- **Dependencies:** COL-780, HIS-220
- **Acceptance:**
  - [ ] Hidden decks not listed.
  - [ ] Link still works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No hide flag exists.
- **Arabic and RTL:** None.

### COL-783 Previews

- **Parent / sub-features:** parent COL-780, children COL-783.1 to COL-783.2
- **What it does:** States what a row can preview.
- **Rules and edge cases:**
  1. A preview shows up to 3 cards (proposal) with text only.
  2. Previews respect read access and snapshots.
  3. A deck with sensitive-flag content shows no preview.
  4. A preview never starts study state.
  5. Previews are not cached beyond the session.
  6. A test asserts no study state change.
- **Data:** none.
- **API and events:** none.
- **UI:** a preview drawer.
- **Repo placement:** `packages/core/src/directory/preview.ts` (new).
- **Dependencies:** COL-780
- **Acceptance:**
  - [ ] Max 3 cards.
  - [ ] No study state.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No previews exist.
- **Arabic and RTL:** Preview text keeps its direction.

### COL-784 Counts and privacy

- **Parent / sub-features:** parent COL-780, children COL-784.1 to COL-784.2
- **What it does:** States numbers shown.
- **Rules and edge cases:**
  1. Member study counts are not shown in the directory.
  2. Ratings show per COL-611 rules.
  3. Card count excludes trash.
  4. A deck with zero cards shows as empty.
  5. Counts are computed at read time and may lag by one sync.
  6. A test asserts that trash is excluded.
- **Data:** none.
- **API and events:** none.
- **UI:** count labels.
- **Repo placement:** `packages/core/src/directory/counts.ts` (new).
- **Dependencies:** COL-780, COL-611
- **Acceptance:**
  - [ ] No study counts.
  - [ ] Trash excluded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No directory counts exist.
- **Arabic and RTL:** Counts use Western digits.

### COL-785 Offline directory

- **Parent / sub-features:** parent COL-780, children COL-785.1 to COL-785.2
- **What it does:** States offline behavior.
- **Rules and edge cases:**
  1. The last loaded list is cached for offline reading.
  2. A stale mark shows its age.
  3. Create and hide actions are online only.
  4. A deck removed meanwhile disappears on sync with no notice.
  5. Cache clears on sign out.
  6. A test asserts that the cache clears on sign out.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a stale mark.
- **Repo placement:** `packages/core/src/directory/offline.ts` (new).
- **Dependencies:** COL-780, HIS-034
- **Acceptance:**
  - [ ] Cached read works.
  - [ ] Clears on sign out.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No directory cache exists.
- **Arabic and RTL:** The mark is Arabic-ready.
