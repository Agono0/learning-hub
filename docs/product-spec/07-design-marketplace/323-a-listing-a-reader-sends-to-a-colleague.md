# 07.323 Design marketplace: a listing a reader sends to a colleague

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a reader saves for later is MKT-13700, a reader who compares two listings is MKT-31800, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32300 A listing a reader sends to a colleague

- **Parent / sub-features:** child of MKT-13700, children MKT-32300.1 (the send), MKT-32300.2 (the reader), MKT-32300.3 (limits)
- **What it does:** Sends a link to one listing to a colleague, and never sends a publisher anything about who got it.
- **Rules and edge cases:**
  - 1. A reader sends a link to one listing to a colleague, on the rule in MKT-13700.
  - 2. The app never tells a publisher who got a link, on the rule in MKT-32304.
  - 3. A reader who sends sees the link's own address before it goes, on the rule in MKT-32300.
  - 4. The app never adds a reader's own notes to a link, on the rule in MKT-32300.
  - 5. A colleague who opens it sees the listing as any reader, on the rule in MKT-32302.
  - 6. The app never counts a sent link as a purchase, on the rule in MKT-32304.
  - 7. A reader who sends a withdrawn listing sees one plain line that it is gone, on the rule in MKT-32301.
- **Data:** the listing's own link.
- **API and events:** none.
- **UI:** the listing; states: sent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-13700.
- **Acceptance:**
  - [ ] Link sent.
  - [ ] Publisher sees nothing.
  - [ ] Address shown.
  - [ ] No notes attached.
  - [ ] Withdrawal stated.
- **Test plan:** unit (send path), manual script (send a listing link and open it as another reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers sending a listing to a colleague.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-32301 A link to a listing that was withdrawn

- **Parent / sub-features:** child of MKT-32300, children MKT-32301.1 (the gone listing), MKT-32301.2 (the reader), MKT-32301.3 (limits)
- **What it does:** Says plainly to a colleague that the listing is gone, and never shows them a cached copy of it.
- **Rules and edge cases:**
  - 1. A colleague who opens a link to a withdrawn listing sees one plain line, on the rule in MKT-13700.
  - 2. The app never shows a cached copy of a withdrawn listing, on the rule in MKT-32304.
  - 3. A colleague who sees the line sees nothing of the listing's own words, on the rule in MKT-32301.
  - 4. The app never sends the colleague to another listing instead, on the rule in MKT-32301.
  - 5. A reader who already bought it keeps their own copy, on the rule in MKT-32300.
  - 6. The app never counts a gone link as a broken one, on the rule in MKT-32304.
  - 7. A colleague who opens the link after the listing returns sees it, on the rule in MKT-32301.
- **Data:** the listing's own link.
- **API and events:** none.
- **UI:** the listing; states: gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No cached copy.
  - [ ] No listing words.
  - [ ] Nothing substituted.
  - [ ] Works after a return.
- **Test plan:** unit (gone path), manual script (open a link to a withdrawn listing).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a listing that was withdrawn at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32302 A colleague who opens a link from a reader

- **Parent / sub-features:** child of MKT-32300, children MKT-32302.1 (the open), MKT-32302.2 (the reader), MKT-32302.3 (limits)
- **What it does:** Shows a colleague the listing as any reader sees it, and never shows them the sender's own saved notes.
- **Rules and edge cases:**
  - 1. A colleague opens a link and sees the listing as any reader, on the rule in MKT-13700.
  - 2. The app never shows a colleague the sender's own saved notes, on the rule in MKT-32304.
  - 3. A colleague who opens it sees the price their own region uses, on the rule in MKT-32302.
  - 4. The app never shows a colleague the sender's own purchase, on the rule in MKT-32302.
  - 5. A reader who sent it sees nothing of the colleague's own view, on the rule in MKT-32300.
  - 6. The app never counts an open as the sender's own, on the rule in MKT-32304.
  - 7. A colleague who buys it sees it in their own library, on the rule in MKT-32302.
- **Data:** the listing's own link.
- **API and events:** none.
- **UI:** the listing; states: opened from a link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32300.
- **Acceptance:**
  - [ ] Listing as any reader.
  - [ ] No sender notes.
  - [ ] Own region price.
  - [ ] No sender purchase shown.
  - [ ] Own library.
- **Test plan:** unit (open path), manual script (open a shared link from a second account).
- **Sources:** our design.
- **Baseline:** no rule covers a colleague who opens a link from a reader at commit 37105ab.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-32303 A link a reader sends to a group

- **Parent / sub-features:** child of MKT-32300, children MKT-32303.1 (the group), MKT-32303.2 (the reader), MKT-32303.3 (limits)
- **What it does:** Sends a listing link into a group of colleagues, and never shows anyone in the group what the others did with it.
- **Rules and edge cases:**
  - 1. A reader sends a listing link into a group, on the rule in MKT-13700.
  - 2. The app never shows one person in a group what another did with the link, on the rule in MKT-32304.
  - 3. A reader who sends sees the link's own address once, on the rule in MKT-32303.
  - 4. The app never adds the group's own name to the listing, on the rule in MKT-32303.
  - 5. A colleague in the group who opens it sees the listing as any reader, on the rule in MKT-32300.
  - 6. The app never counts a group send as many purchases, on the rule in MKT-32304.
  - 7. A reader who sends to a second group sees one link for both, on the rule in MKT-32303.
- **Data:** the listing's own link.
- **API and events:** none.
- **UI:** the listing; states: sent to a group.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32300.
- **Acceptance:**
  - [ ] Link to a group.
  - [ ] Nothing shown across people.
  - [ ] One address.
  - [ ] No group name on the listing.
  - [ ] One link for two groups.
- **Test plan:** unit (group path), manual script (send a listing link into a group).
- **Sources:** our design.
- **Baseline:** no rule covers a link a reader sends to a group at commit 37105ab.
- **Arabic and RTL:** Direction follows the listing's own text.

### MKT-32304 What a shared listing link never changes

- **Parent / sub-features:** child of MKT-32300, children MKT-32304.1 (the limits), MKT-32304.2 (the reader), MKT-32304.3 (limits)
- **What it does:** Keeps a link a way to show a listing, and never a change to the listing, a publisher's own record or a reader's own library.
- **Rules and edge cases:**
  - 1. A link never changes a listing's own price, on the rule in MKT-25600.
  - 2. A link never changes a listing's own licence, on the rule in MKT-27800.
  - 3. A link never changes a publisher's own record of who bought, on the rule in MKT-32304.
  - 4. A link never changes the sender's own saved notes, on the rule in MKT-32304.
  - 5. A link never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A link never changes another reader's own library, on the rule in MKT-32304.
  - 7. A link never changes what the marketplace stores about a reader, on the rule in MKT-32304.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32300.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Publisher records kept.
  - [ ] Notes kept.
  - [ ] Libraries kept.
- **Test plan:** unit (no stored change), manual script (send a link and compare both readers' views).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared listing link never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
