# 06.268 Page designer: a page whose own guest link the user copies again

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A guest link that has expired is DSG-18100, who can see and change a page is DSG-6600, and the check before sharing or exporting is DSG-4500.

### DSG-26800 A page whose own guest link the user copies again

- **Parent / sub-features:** child of DSG-6600, children DSG-26800.1 (the copy), DSG-26800.2 (the user), DSG-26800.3 (limits)
- **What it does:** Lets a user copy a page's guest link a second time and gives them the same link while it lasts, and never mints a new one behind their back.
- **Rules and edge cases:**
  - 1. Copying a guest link again while it lasts gives the same link, on the rule in DSG-6600.
  - 2. The app never mints a new guest link because the user copied twice, on the rule in DSG-26804.
  - 3. A user who copies a link that has expired gets a fresh one and sees that plainly, on the rule in DSG-18100.
  - 4. The app never shows a copied link in the page's own text, on the rule in DSG-26800.
  - 5. A user who copies the link on a phone gets text they can paste, on the rule in DSG-26800.
  - 6. The app never counts a copy as a share, on the rule in DSG-26804.
  - 7. A user who copies the link after changing who may see the page gets the new reach at once, on the rule in DSG-6600.
- **Data:** the page's own guest link and its reach.
- **API and events:** none.
- **UI:** the share panel; states: link copied again.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own link record.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Same link while it lasts.
  - [ ] Nothing minted alone.
  - [ ] Expired link replaced plainly.
  - [ ] Phone copy pastes.
  - [ ] Reach current.
- **Test plan:** unit (copy path), manual script (copy a guest link twice and compare).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own sharing record at commit 37105ab and no rule covers copying a guest link again.
- **Arabic and RTL:** The link is the same text in both directions and is never reversed on screen.

### DSG-26801 A copied link opened after the page changed

- **Parent / sub-features:** child of DSG-26800, children DSG-26801.1 (the later open), DSG-26801.2 (the user), DSG-26801.3 (limits)
- **What it does:** Shows a guest the page as it is now when they open a link the user copied earlier, and never a version saved at the copy.
- **Rules and edge cases:**
  - 1. A guest who opens a copied link sees the page as it is now, on the rule in DSG-26800.
  - 2. The app never serves the version the page had when the link was copied, on the rule in DSG-26804.
  - 3. A user who changes the page after copying the link sees the guest's view update, on the rule in DSG-26801.
  - 4. The app never shows a guest a block the user hid after the copy, on the rule in DSG-6600.
  - 5. A guest who opens a link after the page was deleted sees the plain page gone line, on the rule in DSG-26801.
  - 6. The app never counts an old link as a new share when it is opened, on the rule in DSG-26800.
  - 7. A user who copies a link from a page with comments sees guests get the page without them, on the rule in DSG-26801.
- **Data:** the page as it is now.
- **API and events:** none.
- **UI:** the guest view; states: link opened later.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-26800.
- **Acceptance:**
  - [ ] Current page shown.
  - [ ] Nothing stale.
  - [ ] Hidden blocks hidden.
  - [ ] Deleted page says so.
  - [ ] No new share counted.
- **Test plan:** unit (later open path), manual script (copy a link, change the page, open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a copied link opened after the page changed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26802 A link the user copies for a page they can no longer share

- **Parent / sub-features:** child of DSG-26800, children DSG-26802.1 (the lost reach), DSG-26802.2 (the user), DSG-26802.3 (limits)
- **What it does:** Refuses a copy when the user's own reach on the page has gone, and never hands out a link that would not open.
- **Rules and edge cases:**
  - 1. A user whose own reach on the page has gone cannot copy its link, on the rule in DSG-6600.
  - 2. The app never gives out a link the user could not open themselves, on the rule in DSG-26804.
  - 3. A user who loses reach sees the share panel close with a plain line, on the rule in DSG-26802.
  - 4. The app never keeps a copied link alive after the user loses reach, on the rule in DSG-26802.
  - 5. A user who regains reach copies the link again and gets one that works, on the rule in DSG-26800.
  - 6. The app never tells the user who else still has reach, on the rule in DSG-26802.
  - 7. A page the user owns never loses reach through another person's change, on the rule in DSG-6600.
- **Data:** the user's own reach on the page.
- **API and events:** none.
- **UI:** the share panel; states: reach gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own sharing record.
- **Dependencies:** DSG-26800.
- **Acceptance:**
  - [ ] Copy refused.
  - [ ] No dead link handed out.
  - [ ] Plain line.
  - [ ] Old link stops.
  - [ ] Regained reach works.
- **Test plan:** unit (lost reach path), manual script (lose reach on a shared page and try to copy its link).
- **Sources:** our design.
- **Baseline:** no rule covers a link the user copies for a page they can no longer share at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26803 A link copied from a page with comments

- **Parent / sub-features:** child of DSG-26800, children DSG-26803.1 (the comments), DSG-26803.2 (the user), DSG-26803.3 (limits)
- **What it does:** Keeps comments out of what a guest link opens and never shows a guest the words of a resolved comment.
- **Rules and edge cases:**
  - 1. A guest link opens the page without its comments, on the rule in DSG-26800.
  - 2. The app never shows a guest a resolved comment's own words, on the rule in DSG-26804.
  - 3. A user who copies a link from a page with open comments sees the guest view without them, on the rule in DSG-26803.
  - 4. The app never counts a comment as part of the page's own text for a guest, on the rule in DSG-26803.
  - 5. A user who turns comments on for guests does so with a separate choice, on the rule in DSG-6600.
  - 6. The app never changes the page's own comments through a copy, on the rule in DSG-26803.
  - 7. A guest who opens a link after a comment was resolved sees the same page as before, on the rule in DSG-26801.
- **Data:** the page and its comments.
- **API and events:** none.
- **UI:** the guest view; states: page with comments.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its comments.
- **Dependencies:** DSG-26800.
- **Acceptance:**
  - [ ] No comments for guests.
  - [ ] Resolved words hidden.
  - [ ] Separate choice for comments.
  - [ ] Comments untouched.
  - [ ] Same page after a resolve.
- **Test plan:** unit (comment path), manual script (copy a link from a page with two comments and open it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a link copied from a page with comments at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26804 What copying a guest link never changes

- **Parent / sub-features:** child of DSG-26800, children DSG-26804.1 (the limits), DSG-26804.2 (the user), DSG-26804.3 (limits)
- **What it does:** Keeps a copy a read of the link, and never a change to the page, its reach, or the people who already have the link.
- **Rules and edge cases:**
  - 1. Copying a link never changes who may open the page, on the rule in DSG-6600.
  - 2. Copying a link never changes the page's own blocks or their order, on the rule in DSG-26800.
  - 3. Copying a link never changes a link other people already hold, on the rule in DSG-26801.
  - 4. Copying a link never changes the page's own history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. Copying a link never changes the user's own clipboard beyond the link, on the rule in DSG-26804.
  - 6. Copying a link never changes what the check before sharing reports, on the rule in DSG-4500.
  - 7. Copying a link never changes another person's own reach on the page, on the rule in DSG-26802.
- **Data:** none.
- **API and events:** none.
- **UI:** the share panel; states: any copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own sharing record.
- **Dependencies:** DSG-26800.
- **Acceptance:**
  - [ ] Reach kept.
  - [ ] Blocks kept.
  - [ ] Old links kept.
  - [ ] History kept.
  - [ ] Others' reach kept.
- **Test plan:** unit (no stored change), manual script (copy a link twice and compare the share panel).
- **Sources:** our design.
- **Baseline:** no rule covers what copying a guest link never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
