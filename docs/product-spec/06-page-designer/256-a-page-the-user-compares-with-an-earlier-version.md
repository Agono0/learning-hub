# 06.256 Page designer: a page the user compares with an earlier version

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page's own history is DSG-4300, a page opened in two windows is DSG-17500, and versions are read through `packages/db/src/repos/canvas.ts`.

### DSG-25600 A page the user compares with an earlier version

- **Parent / sub-features:** child of DSG-4300, children DSG-25600.1 (the compare), DSG-25600.2 (the user), DSG-25600.3 (limits)
- **What it does:** Shows a user what changed between the page they have and an earlier one, and never changes either version.
- **Rules and edge cases:**
  - 1. A compare shows the blocks that changed beside the ones that did not, on the rule in DSG-4300.
  - 2. The app never changes either version through a compare, on the rule in DSG-25604.
  - 3. A user who compares picks the earlier version from the page's own history, on the rule in DSG-4300.
  - 4. The app never compares a page with another page, on the rule in DSG-25601.
  - 5. A compare of a page with itself shows no change, on the rule in DSG-25600.
  - 6. The app never counts a compare as a change to the page, on the rule in DSG-4300.
  - 7. A user who closes a compare finds the page as it was, on the rule in DSG-25603.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the page; states: comparing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own versions.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] Changed blocks shown.
  - [ ] Both versions kept.
  - [ ] Same page only.
  - [ ] No change recorded.
  - [ ] Close restores.
- **Test plan:** unit (compare data), manual script (compare a page with an earlier version).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's versions at commit 37105ab and no rule covers a compare.
- **Arabic and RTL:** Direction independent.

### DSG-25601 A block that changed between two versions

- **Parent / sub-features:** child of DSG-25600, children DSG-25601.1 (the block), DSG-25601.2 (the user), DSG-25601.3 (limits)
- **What it does:** Shows a changed block's own words on both sides and never merges the two into one.
- **Rules and edge cases:**
  - 1. A changed block shows its own words from both versions, on the rule in DSG-25600.
  - 2. The app never writes the two versions into one block, on the rule in DSG-25604.
  - 3. A user who compares a block that only moved sees it as moved and not as rewritten, on the rule in DSG-21101.
  - 4. The app never counts a moved block as a changed one.
  - 5. A block that was added shows as added, on the rule in DSG-25600.
  - 6. The app never hides a removed block from the compare, on the rule in DSG-25601.
  - 7. A user who compares two versions of a page with many blocks sees them in the page's own order, on the rule in DSG-21101.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the page; states: block changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own versions.
- **Dependencies:** DSG-25600.
- **Acceptance:**
  - [ ] Both sides shown.
  - [ ] Nothing merged.
  - [ ] Moved is not rewritten.
  - [ ] Added shown.
  - [ ] Removed shown.
- **Test plan:** unit (block diff), manual script (compare a page with one block edited).
- **Sources:** our design.
- **Baseline:** no rule covers a block that changed between versions at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25602 A comparison of a page a guest read

- **Parent / sub-features:** child of DSG-25600, children DSG-25602.1 (the guest), DSG-25602.2 (the user), DSG-25602.3 (limits)
- **What it does:** Shows the user what a guest would see now against what they saw before, and never changes the guest's own view.
- **Rules and edge cases:**
  - 1. A compare shows the page as a guest sees it, on the rule in DSG-21503.
  - 2. The app never changes the guest's own view through a compare, on the rule in DSG-25604.
  - 3. A user who compares a guest view sees a hidden block left out on both sides, on the rule in DSG-14100.
  - 4. The app never shows the user a block a guest cannot see as unchanged, on the rule in DSG-21503.
  - 5. A compare of a page whose own link expired shows the page as the user has it, on the rule in DSG-18100.
  - 6. The app never counts a guest compare as a new share, on the rule in DSG-21304.
  - 7. A user who closes a guest compare finds the page as it was, on the rule in DSG-25603.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the page; states: guest compare.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own versions.
- **Dependencies:** DSG-25600.
- **Acceptance:**
  - [ ] Guest view shown.
  - [ ] Guest view unchanged.
  - [ ] Hidden left out.
  - [ ] Not a new share.
  - [ ] Close restores.
- **Test plan:** unit (guest compare), manual script (compare a page as a guest sees it).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison of a page a guest read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25603 A comparison the user closes

- **Parent / sub-features:** child of DSG-25600, children DSG-25603.1 (the close), DSG-25603.2 (the user), DSG-25603.3 (limits)
- **What it does:** Returns the page to the version the user had when they opened a compare, and never leaves the earlier one on screen.
- **Rules and edge cases:**
  - 1. Closing a compare shows the page the user had, on the rule in DSG-25600.
  - 2. The app never leaves the earlier version on screen after a close, on the rule in DSG-25604.
  - 3. A user who closes a compare keeps their own place in the page, on the rule in DSG-25603.
  - 4. The app never asks the user to save anything on a close.
  - 5. A user who closes a compare after editing nothing finds no change, on the rule in DSG-4300.
  - 6. The app never counts a close as a discarded change, on the rule in DSG-4300.
  - 7. A user who closes a compare on a phone keeps the page's own place there, on the rule in DSG-21900.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the page; states: compare closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own versions.
- **Dependencies:** DSG-25600.
- **Acceptance:**
  - [ ] Current page shown.
  - [ ] Nothing stale.
  - [ ] Place kept.
  - [ ] No save asked.
  - [ ] No change recorded.
- **Test plan:** unit (close path), manual script (open and close a compare).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison the user closes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25604 What a comparison never changes

- **Parent / sub-features:** child of DSG-25600, children DSG-25604.1 (the limits), DSG-25604.2 (the user), DSG-25604.3 (limits)
- **What it does:** Keeps a compare a look at two versions, and never a change to either one or to the page's own record.
- **Rules and edge cases:**
  - 1. A compare never changes the page the user has, on the rule in DSG-4300.
  - 2. A compare never changes the earlier version, on the rule in DSG-4300.
  - 3. A compare never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A compare never changes what a guest sees, on the rule in DSG-25602.
  - 5. A compare never changes a block's own comments, on the rule in DSG-18000.
  - 6. A compare never changes another window's own view of the page, on the rule in DSG-17500.
  - 7. A compare never changes what a printout holds, on the rule in DSG-20104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any compare.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own versions.
- **Dependencies:** DSG-25600.
- **Acceptance:**
  - [ ] Current version untouched.
  - [ ] Earlier untouched.
  - [ ] Count unchanged.
  - [ ] Guest view unchanged.
  - [ ] Other window untouched.
- **Test plan:** unit (no stored change), manual script (compare and read both versions after).
- **Sources:** our design.
- **Baseline:** no rule covers what a comparison never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
