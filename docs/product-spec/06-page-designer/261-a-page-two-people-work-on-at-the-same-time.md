# 06.261 Page designer: a page two people work on at the same time

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page opened in two windows is DSG-17500, comments are DSG-18000, and pages are stored through `packages/db/src/repos/canvas.ts`.

### DSG-26100 A page two people work on at the same time

- **Parent / sub-features:** child of DSG-17500, children DSG-26100.1 (the pair), DSG-26100.2 (the user), DSG-26100.3 (limits)
- **What it does:** Lets two people edit one page at once and never lets one of them lose the other's work.
- **Rules and edge cases:**
  - 1. Two people editing one page each see the other's own changes, on the rule in DSG-17500.
  - 2. The app never discards one person's own change for another's, on the rule in DSG-26104.
  - 3. A user who edits a block while the other edits another keeps both, on the rule in DSG-26101.
  - 4. The app never shows a block as edited by the user when the other person edited it, on the rule in DSG-4300.
  - 5. A user who sees the other person's own change can read it in the page's own history, on the rule in DSG-4300.
  - 6. The app never counts one page as two pages because two people have it open, on the rule in DSG-26100.
  - 7. A user who leaves the page finds the other person's own later changes, on the rule in DSG-26102.
- **Data:** the page's own blocks and their changes.
- **API and events:** none.
- **UI:** the page; states: two editors.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-17500.
- **Acceptance:**
  - [ ] Changes seen both ways.
  - [ ] Nothing discarded.
  - [ ] Two blocks both kept.
  - [ ] Authors right.
  - [ ] One page.
- **Test plan:** unit (two editors), manual script (edit one page from two accounts).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own blocks at commit 37105ab and no rule covers two editors.
- **Arabic and RTL:** Direction independent.

### DSG-26101 Two people editing one block

- **Parent / sub-features:** child of DSG-26100, children DSG-26101.1 (the clash), DSG-26101.2 (the user), DSG-26101.3 (limits)
- **What it does:** Keeps both people's own words when they edit the same block, and never picks a winner for them.
- **Rules and edge cases:**
  - 1. Two people editing one block each see the other's own words, on the rule in DSG-26100.
  - 2. The app never overwrites one person's own words with the other's, on the rule in DSG-26104.
  - 3. A user who sees two versions of a block can keep either, on the rule in DSG-26101.
  - 4. The app never merges two people's own words into one sentence, on the rule in DSG-26104.
  - 5. A user who keeps one version finds the other still in the page's own history, on the rule in DSG-4300.
  - 6. The app never counts a clash as a lost change, on the rule in DSG-26101.
  - 7. A user who leaves a clash alone finds it waiting when they come back, on the rule in DSG-26102.
- **Data:** the page's own blocks and their changes.
- **API and events:** none.
- **UI:** the page; states: block clash.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26100.
- **Acceptance:**
  - [ ] Both versions shown.
  - [ ] Nothing overwritten.
  - [ ] Either can be kept.
  - [ ] Nothing merged.
  - [ ] Clash waits.
- **Test plan:** unit (clash path), manual script (edit one block from two accounts).
- **Sources:** our design.
- **Baseline:** no rule covers two people editing one block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26102 A change that lands while the user is away

- **Parent / sub-features:** child of DSG-26100, children DSG-26102.1 (the return), DSG-26102.2 (the user), DSG-26102.3 (limits)
- **What it does:** Shows a user what changed while they were away and never applies a change under their hands.
- **Rules and edge cases:**
  - 1. A user who comes back sees what changed while they were away, on the rule in DSG-4300.
  - 2. The app never applies another person's own change to the block the user is editing, on the rule in DSG-26104.
  - 3. A user who comes back to a page with new blocks sees them in the page's own order, on the rule in DSG-21101.
  - 4. The app never moves the user's own place in the page when a change lands, on the rule in DSG-26102.
  - 5. A user who comes back to a deleted block sees it gone with the page's own history saying who, on the rule in DSG-4300.
  - 6. The app never hides a change because the user was away.
  - 7. A user who comes back after a long time sees every change since they left, on the rule in DSG-26100.
- **Data:** the page's own blocks and their changes.
- **API and events:** none.
- **UI:** the page; states: changes while away.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26100.
- **Acceptance:**
  - [ ] Changes shown.
  - [ ] Nothing applied under the hand.
  - [ ] New blocks in order.
  - [ ] Place kept.
  - [ ] Deletions named.
- **Test plan:** unit (return path), manual script (edit a page from one account while another is away).
- **Sources:** our design.
- **Baseline:** no rule covers a change that lands while the user is away at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26103 Two people working on a page a guest reads

- **Parent / sub-features:** child of DSG-26100, children DSG-26103.1 (the guest), DSG-26103.2 (the user), DSG-26103.3 (limits)
- **What it does:** Shows a guest one page through two people's edits and never a half applied change.
- **Rules and edge cases:**
  - 1. A guest sees the page as its two editors left it, on the rule in DSG-21503.
  - 2. The app never shows a guest a page with only one person's own half of a change, on the rule in DSG-26104.
  - 3. A user who shares a page while the other person edits sees the page as it stands, on the rule in DSG-21304.
  - 4. The app never lets a guest's own open page keep a change that was undone, on the rule in DSG-26102.
  - 5. A guest who prints a page during two people's edits prints the page as it stands, on the rule in DSG-20104.
  - 6. The app never tells a guest which of the two people wrote which block.
  - 7. A guest link that expired shows nothing even while two people edit, on the rule in DSG-18100.
- **Data:** the page's own blocks and their changes.
- **API and events:** none.
- **UI:** the page; states: guest during edits.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26100.
- **Acceptance:**
  - [ ] Whole page shown.
  - [ ] Nothing half applied.
  - [ ] Share takes the current page.
  - [ ] Undone change gone.
  - [ ] No authors named.
- **Test plan:** unit (guest path), manual script (open a guest link while two people edit).
- **Sources:** our design.
- **Baseline:** no rule covers two people working on a page a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26104 What two editors never change

- **Parent / sub-features:** child of DSG-26100, children DSG-26104.1 (the limits), DSG-26104.2 (the user), DSG-26104.3 (limits)
- **What it does:** Keeps two people's own work two people's own work, and never a change to who may edit, what the page says, or what a guest reads.
- **Rules and edge cases:**
  - 1. Two editors never change who may edit the page, on the rule in DSG-4500.
  - 2. Two editors never change the page's own share settings, on the rule in DSG-18100.
  - 3. Two editors never change the page's own count of blocks, on the rule in DSG-16104.
  - 4. Two editors never change a block's own comments, on the rule in DSG-18000.
  - 5. Two editors never change what a guest reads beyond their own changes, on the rule in DSG-26103.
  - 6. Two editors never change the page's own history beyond their own entries, on the rule in DSG-4300.
  - 7. Two editors never change another page of the user's, on the rule in DSG-26100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any two editors.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26100.
- **Acceptance:**
  - [ ] Who may edit kept.
  - [ ] Share settings kept.
  - [ ] Count honest.
  - [ ] Comments untouched.
  - [ ] Other pages untouched.
- **Test plan:** unit (no stored change beyond the edits), manual script (edit a page from two accounts and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what two editors never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
