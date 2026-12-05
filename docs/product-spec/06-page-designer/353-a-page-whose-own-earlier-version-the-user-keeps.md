# 06.353 Page designer: a page whose own earlier version the user keeps

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page saved as a template is DSG-32300, a block duplicated and edited on its own is DSG-31900, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35300 A page whose own earlier version the user keeps

- **Parent / sub-features:** child of DSG-31900, children DSG-35300.1 (the kept version), DSG-35300.2 (the user), DSG-35300.3 (limits)
- **What it does:** Keeps a copy of a page as it stood on a day, and never changes it when the page changes later.
- **Rules and edge cases:**
  - 1. A user keeps a copy of a page as it stood, on the rule in DSG-31900.
  - 2. The app never changes a kept copy when the page changes, on the rule in DSG-35304.
  - 3. A user who keeps one sees the day it was kept, on the rule in DSG-35300.
  - 4. The app never changes the page's own words for a kept copy, on the rule in DSG-35300.
  - 5. A user who opens the kept copy sees it as it stood, on the rule in DSG-35302.
  - 6. The app never counts a kept copy as a new page, on the rule in DSG-35304.
  - 7. A user who keeps a second copy sees both with their own days, on the rule in DSG-35301.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the page; states: version kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-31900.
- **Acceptance:**
  - [ ] Copy kept.
  - [ ] Nothing changes it later.
  - [ ] Day shown.
  - [ ] Words kept.
  - [ ] Two copies kept.
- **Test plan:** unit (keep path), manual script (keep a copy and then edit the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores pages at commit 37105ab and no rule covers keeping an earlier version.
- **Arabic and RTL:** The date reads in the user's own direction.

### DSG-35301 A kept version the user compares with the page

- **Parent / sub-features:** child of DSG-35300, children DSG-35301.1 (the comparison), DSG-35301.2 (the user), DSG-35301.3 (limits)
- **What it does:** Shows what changed between a kept version and the page now, and never shows a change that is not there.
- **Rules and edge cases:**
  - 1. A user compares a kept version with the page now, on the rule in DSG-31900.
  - 2. The app never shows a change that is not there, on the rule in DSG-35304.
  - 3. A user who compares sees each changed block named, on the rule in DSG-35301.
  - 4. The app never changes either version for the comparison, on the rule in DSG-35301.
  - 5. A user who looks at an unchanged block sees it left out of the list, on the rule in DSG-35300.
  - 6. The app never counts a comparison as an edit, on the rule in DSG-35304.
  - 7. A user who compares after a big change sees the blocks added and taken out, on the rule in DSG-35301.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the comparison; states: differences listed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35300.
- **Acceptance:**
  - [ ] Changes listed.
  - [ ] Nothing invented.
  - [ ] Blocks named.
  - [ ] Both versions kept.
  - [ ] Additions and removals shown.
- **Test plan:** unit (compare path), manual script (compare a kept version with an edited page).
- **Sources:** our design.
- **Baseline:** no rule covers comparing a kept version with the page at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own reading direction.

### DSG-35302 A kept version the user goes back to

- **Parent / sub-features:** child of DSG-35300, children DSG-35302.1 (the return), DSG-35302.2 (the user), DSG-35302.3 (limits)
- **What it does:** Puts a kept version back as the page, and never loses the version it replaced.
- **Rules and edge cases:**
  - 1. A user puts a kept version back as the page, on the rule in DSG-31900.
  - 2. The app never loses the version it replaced, on the rule in DSG-35304.
  - 3. A user who goes back sees one plain line about what replaced what, on the rule in DSG-35302.
  - 4. The app never changes the kept version's own words on the way back, on the rule in DSG-35302.
  - 5. A reader who opens the page sees the version put back, on the rule in DSG-35300.
  - 6. The app never counts the return as a new page, on the rule in DSG-35304.
  - 7. A user who changes their mind sees the replaced version still kept, on the rule in DSG-35302.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the page; states: put back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35300.
- **Acceptance:**
  - [ ] Version back.
  - [ ] Replaced one kept.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Change of mind works.
- **Test plan:** unit (return path), manual script (put a kept version back).
- **Sources:** our design.
- **Baseline:** no rule covers going back to a kept version at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35303 A kept version of a shared page

- **Parent / sub-features:** child of DSG-35300, children DSG-35303.1 (the share), DSG-35303.2 (the user), DSG-35303.3 (limits)
- **What it does:** Keeps a version of a page the user shared, and never shows the kept version to the people it was shared with.
- **Rules and edge cases:**
  - 1. A user keeps a version of a shared page, on the rule in DSG-31300.
  - 2. The app never shows a kept version to the people it was shared with, on the rule in DSG-35304.
  - 3. A user who keeps one sees one plain line that it stays private, on the rule in DSG-35303.
  - 4. The app never changes what the shared people see for a kept version, on the rule in DSG-35303.
  - 5. A reader with the link sees the page as it stands, on the rule in DSG-35300.
  - 6. The app never counts the kept version as a second share, on the rule in DSG-35304.
  - 7. A user who shares a kept version on purpose sees a plain line that they did, on the rule in DSG-35303.
- **Data:** the page's own versions.
- **API and events:** none.
- **UI:** the share screen; states: version kept privately.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35300.
- **Acceptance:**
  - [ ] Kept version private.
  - [ ] Nothing shown to readers.
  - [ ] Line shown.
  - [ ] Shared page unchanged.
  - [ ] Deliberate share stated.
- **Test plan:** unit (share path), manual script (keep a version of a shared page).
- **Sources:** our design.
- **Baseline:** no rule covers a kept version of a shared page at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own reading direction.

### DSG-35304 What a kept version never changes

- **Parent / sub-features:** child of DSG-35300, children DSG-35304.1 (the limits), DSG-35304.2 (the user), DSG-35304.3 (limits)
- **What it does:** Keeps a version a copy that stands still, and never a change to the page it came from or to a reader's own view.
- **Rules and edge cases:**
  - 1. A kept version never changes the page it came from, on the rule in DSG-35304.
  - 2. A kept version never changes the page's own address, on the rule in DSG-35304.
  - 3. A kept version never changes what a reader with the link sees, on the rule in DSG-35304.
  - 4. A kept version never changes another page's own blocks, on the rule in DSG-35304.
  - 5. A kept version never changes what a reader's own search finds, on the rule in DSG-35304.
  - 6. A kept version never changes the page's own tokens, on the rule in DSG-28200.
  - 7. A kept version never changes the words of any other kept version, on the rule in DSG-35304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any kept version.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-35300.
- **Acceptance:**
  - [ ] Page unchanged.
  - [ ] Address kept.
  - [ ] Readers unchanged.
  - [ ] Other pages kept.
  - [ ] Other versions kept.
- **Test plan:** unit (no stored change), manual script (keep a version and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a kept version never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
