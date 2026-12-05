# 06.250 Page designer: a page whose own background the user sets

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Design tokens live in `packages/core/src/design-tokens/index.ts`, contrast is DSG-19102, and a page's blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25000 A page whose own background the user sets

- **Parent / sub-features:** child of DSG-19102, children DSG-25000.1 (the background), DSG-25000.2 (the user), DSG-25000.3 (limits)
- **What it does:** Lets a user set the colour a page's own blocks sit on, and never changes the colour of a block that sets its own.
- **Rules and edge cases:**
  - 1. A page's own background comes from the design tokens, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 2. The app never overrides a block's own colour through the page's background, on the rule in DSG-19102.
  - 3. A user who sets a background sees it behind every block that sets none, on the rule in DSG-25004.
  - 4. The app never applies a background to another page, on the rule in DSG-6600.
  - 5. A background that leaves text below the readable contrast is refused, on the rule in DSG-25001.
  - 6. The app never changes the page's own text colour when the background changes, on the rule in DSG-25004.
  - 7. A user who picks the default again gets the token colour back, on the rule in DSG-25003.
- **Data:** the page's own background.
- **API and events:** none.
- **UI:** the page; states: own background, default.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own background.
- **Dependencies:** DSG-19102.
- **Acceptance:**
  - [ ] Background behind plain blocks.
  - [ ] Block colours kept.
  - [ ] Other pages untouched.
  - [ ] Unreadable refused.
  - [ ] Default restorable.
- **Test plan:** unit (background stored), manual script (set a background on a page with three blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own record at commit 37105ab and no rule covers a page background.
- **Arabic and RTL:** Direction independent.

### DSG-25001 A background that changes the page's own contrast

- **Parent / sub-features:** child of DSG-25000, children DSG-25001.1 (the check), DSG-25001.2 (the user), DSG-25001.3 (limits)
- **What it does:** Checks a chosen background against the page's own text before it is applied, and never lets a user ship a page they cannot read.
- **Rules and edge cases:**
  - 1. A background is checked against the page's own text colour before it applies, on the rule in DSG-19102.
  - 2. The app never applies a background whose own contrast falls below the readable line, on the rule in DSG-25000.
  - 3. A user whose choice fails sees which blocks would become unreadable, on the rule in DSG-25001.
  - 4. The app never changes a block's own text colour to make a background pass, on the rule in DSG-25004.
  - 5. A background that passes for plain text but fails for a heading is refused too, on the rule in DSG-19102.
  - 6. The app never asks the user to confirm a failing background.
  - 7. A page whose own blocks set their own colours is checked against those colours, on the rule in DSG-25000.
- **Data:** the page's own background.
- **API and events:** none.
- **UI:** the page; states: refused background.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own background.
- **Dependencies:** DSG-25000.
- **Acceptance:**
  - [ ] Check before apply.
  - [ ] Failing refused.
  - [ ] Blocks named.
  - [ ] Text colours kept.
  - [ ] Headings checked.
- **Test plan:** unit (contrast check), manual script (pick a background that fails).
- **Sources:** our design.
- **Baseline:** no rule covers a background checked for contrast at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25002 A background in a page a guest reads

- **Parent / sub-features:** child of DSG-25000, children DSG-25002.1 (the guest), DSG-25002.2 (the user), DSG-25002.3 (limits)
- **What it does:** Shows a guest the page's own background and never the page's own editor colours around it.
- **Rules and edge cases:**
  - 1. A guest sees the page's own background, on the rule in DSG-25000.
  - 2. The app never shows a guest the editor's own canvas colour around the page, on the rule in DSG-21503.
  - 3. A user who shares a page with a background sees the same background in the preview, on the rule in DSG-21304.
  - 4. The app never falls back to a default background for a guest, on the rule in DSG-25000.
  - 5. A guest who prints a page with a background prints the background only when the page asks, on the rule in DSG-20104.
  - 6. The app never sends a guest a background from another page.
  - 7. A guest link that expired shows no background at all, on the rule in DSG-18100.
- **Data:** the page's own background.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own background.
- **Dependencies:** DSG-25000.
- **Acceptance:**
  - [ ] Background shown.
  - [ ] Editor colour hidden.
  - [ ] Preview matches.
  - [ ] No fallback.
  - [ ] Expired shows nothing.
- **Test plan:** unit (guest path), manual script (open a shared page with a background).
- **Sources:** our design.
- **Baseline:** no rule covers a background a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25003 A background the user removes

- **Parent / sub-features:** child of DSG-25000, children DSG-25003.1 (the removal), DSG-25003.2 (the user), DSG-25003.3 (limits)
- **What it does:** Puts the token colour back when a user removes a background, and never leaves a half removed colour on the page.
- **Rules and edge cases:**
  - 1. A removed background returns the page to the token colour, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 2. The app never keeps a shade of the removed background on any block, on the rule in DSG-25000.
  - 3. A user who removes a background after a while finds the page as it was before, on the rule in DSG-25004.
  - 4. The app never counts a removal as a new page, on the rule in DSG-4300.
  - 5. A page whose own blocks set their own colours keeps them through a removal, on the rule in DSG-25000.
  - 6. The app never asks the user to confirm a removal they already asked for.
  - 7. A removed background leaves the page's own history with one entry, on the rule in DSG-4300.
- **Data:** the page's own background.
- **API and events:** none.
- **UI:** the page; states: removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own background.
- **Dependencies:** DSG-25000.
- **Acceptance:**
  - [ ] Token colour back.
  - [ ] No shade left.
  - [ ] Page as before.
  - [ ] Not a new page.
  - [ ] One history entry.
- **Test plan:** unit (removal path), manual script (set and remove a background).
- **Sources:** our design.
- **Baseline:** no rule covers a background the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25004 What a background never changes

- **Parent / sub-features:** child of DSG-25000, children DSG-25004.1 (the limits), DSG-25004.2 (the user), DSG-25004.3 (limits)
- **What it does:** Keeps a background a colour behind the page, and never a change to the page's own words, its blocks, or the user's own theme.
- **Rules and edge cases:**
  - 1. A background never changes a block's own text, on the rule in DSG-9200.
  - 2. A background never changes the page's own count of words, on the rule in DSG-16104.
  - 3. A background never changes the user's own theme choice in the app, on the rule in DSG-4400.
  - 4. A background never changes another page's own colours, on the rule in DSG-6600.
  - 5. A background never changes the page's own outline, on the rule in DSG-14500.
  - 6. A background never changes what a search inside the page finds, on the rule in DSG-21101.
  - 7. A background never changes a block's own mark as reviewed, on the rule in DSG-24100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any background.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own background.
- **Dependencies:** DSG-25000.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Count unchanged.
  - [ ] Theme untouched.
  - [ ] Other pages untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the colour), manual script (set a background and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a background never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
