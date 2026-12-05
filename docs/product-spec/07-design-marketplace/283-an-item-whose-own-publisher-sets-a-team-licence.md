# 07.283 Design marketplace: an item whose own publisher sets a team licence

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item whose publisher sets a minimum number of seats is MKT-23600, a licence is MKT-16200, and item records live in `packages/db/src/repos/canvas.ts`.

### MKT-28300 An item whose own publisher sets a team licence

- **Parent / sub-features:** child of MKT-16200, children MKT-28300.1 (the team licence), MKT-28300.2 (the reader), MKT-28300.3 (limits)
- **What it does:** Sells an item to a team under one licence with named people on it, and never lets the team grow past the seats the publisher set.
- **Rules and edge cases:**
  - 1. A team licence names the people who may use the item, on the rule in MKT-16200.
  - 2. The app never lets a person outside the named list use a team licence, on the rule in MKT-28304.
  - 3. A reader who buys a team licence sees how many seats it holds, on the rule in MKT-28300.
  - 4. The app never adds a seat beyond what the publisher set, on the rule in MKT-23600.
  - 5. A reader who fills the last seat sees the item stop opening for anyone new, on the rule in MKT-28300.
  - 6. The app never counts each named person as a separate buyer, on the rule in MKT-28304.
  - 7. A reader who removes a person from the list frees the seat at once, on the rule in MKT-28301.
- **Data:** the team licence and the named people.
- **API and events:** none.
- **UI:** the item page; states: team licence.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-16200.
- **Acceptance:**
  - [ ] People named.
  - [ ] Outsiders refused.
  - [ ] Seat count shown.
  - [ ] No seat beyond the limit.
  - [ ] Seat freed on removal.
- **Test plan:** unit (team licence path), manual script (buy a three seat licence and open it on a fourth account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own licence records at commit 37105ab and no rule covers a team licence.
- **Arabic and RTL:** Each named person's own name reads in its own direction, whatever the page's own direction is.

### MKT-28301 A person the team licence holder removes

- **Parent / sub-features:** child of MKT-28300, children MKT-28301.1 (the removal), MKT-28301.2 (the reader), MKT-28301.3 (limits)
- **What it does:** Takes a person off a team licence when the holder removes them, and never leaves their own work with the team.
- **Rules and edge cases:**
  - 1. A removed person loses the item's own use at once, on the rule in MKT-28300.
  - 2. The app never leaves a removed person's own work inside the team's own space, on the rule in MKT-28304.
  - 3. A removed person sees the item close with a plain line about the licence, on the rule in MKT-28301.
  - 4. The app never deletes the removed person's own work without the holder's word, on the rule in MKT-28301.
  - 5. A holder who removes someone sees the seat free at once, on the rule in MKT-28300.
  - 6. The app never tells the removed person who else holds the licence, on the rule in MKT-28304.
  - 7. A person added back sees the item open with the team's own settings, on the rule in MKT-28300.
- **Data:** the team licence and the named people.
- **API and events:** none.
- **UI:** the item page; states: removed from the team.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28300.
- **Acceptance:**
  - [ ] Use stops at once.
  - [ ] Work handled by the holder's word.
  - [ ] Plain line shown.
  - [ ] Seat freed.
  - [ ] No list of others shown.
- **Test plan:** unit (removal path), manual script (remove a person from a team licence).
- **Sources:** our design.
- **Baseline:** no rule covers a person the team licence holder removes at commit 37105ab.
- **Arabic and RTL:** The plain line reads in the removed person's own direction.

### MKT-28302 A team licence the publisher withdraws

- **Parent / sub-features:** child of MKT-28300, children MKT-28302.1 (the withdrawal), MKT-28302.2 (the reader), MKT-28302.3 (limits)
- **What it does:** Keeps a team's own use of an item the publisher withdrew, and never sells another seat on it.
- **Rules and edge cases:**
  - 1. A team keeps using an item the publisher withdrew until its licence ends, on the rule in MKT-28300.
  - 2. The app never sells a new seat on a withdrawn item, on the rule in MKT-28304.
  - 3. A holder who adds a person to a full licence after a withdrawal sees the refusal in one line, on the rule in MKT-28302.
  - 4. The app never shortens a team licence through a withdrawal, on the rule in MKT-28302.
  - 5. A team member sees the item still open after the withdrawal, on the rule in MKT-28300.
  - 6. The app never counts a withdrawal as a refund, on the rule in MKT-28304.
  - 7. A holder whose licence ends after a withdrawal sees the item close as any other, on the rule in MKT-28300.
- **Data:** the team licence and the item's own state.
- **API and events:** none.
- **UI:** the item page; states: item withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28300.
- **Acceptance:**
  - [ ] Use until the end.
  - [ ] No new seat sold.
  - [ ] Refusal in one line.
  - [ ] No shortening.
  - [ ] Not a refund.
- **Test plan:** unit (withdrawal path), manual script (withdraw an item a team holds).
- **Sources:** our design.
- **Baseline:** no rule covers a team licence the publisher withdraws at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28303 A team licence whose holder leaves

- **Parent / sub-features:** child of MKT-28300, children MKT-28303.1 (the holder gone), MKT-28303.2 (the reader), MKT-28303.3 (limits)
- **What it does:** Keeps a team licence working when the person who bought it leaves, and never closes it without the team's own word.
- **Rules and edge cases:**
  - 1. A team licence keeps working when its holder's account closes, on the rule in MKT-28300.
  - 2. The app never closes a team licence because the holder left, on the rule in MKT-28304.
  - 3. A team whose holder left sees who can manage the licence next, on the rule in MKT-28303.
  - 4. The app never moves the licence to a person the team did not choose, on the rule in MKT-28303.
  - 5. A team member sees the item open as before, on the rule in MKT-28300.
  - 6. The app never counts a holder leaving as a new purchase, on the rule in MKT-28304.
  - 7. A team that names a new holder sees the seats as they were, on the rule in MKT-28300.
- **Data:** the team licence and its holder.
- **API and events:** none.
- **UI:** the item page; states: holder gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28300.
- **Acceptance:**
  - [ ] Licence keeps working.
  - [ ] Not closed.
  - [ ] Next manager named.
  - [ ] No forced move.
  - [ ] Seats kept.
- **Test plan:** unit (holder gone path), manual script (close a holder's account and open the item as a member).
- **Sources:** our design.
- **Baseline:** no rule covers a team licence whose holder leaves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28304 What a team licence never changes

- **Parent / sub-features:** child of MKT-28300, children MKT-28304.1 (the limits), MKT-28304.2 (the reader), MKT-28304.3 (limits)
- **What it does:** Keeps a team licence a way for several people to use one item, and never a change to the item or to a person's own account.
- **Rules and edge cases:**
  - 1. A team licence never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A team licence never changes the item's own price for single buyers, on the rule in MKT-6000.
  - 3. A team licence never changes a member's own account or settings, on the rule in MKT-28304.
  - 4. A team licence never changes the item's own install count by the number of seats, on the rule in MKT-13200.
  - 5. A team licence never changes another team's own licence, on the rule in MKT-16200.
  - 6. A team licence never changes the publisher's own word about the item, on the rule in MKT-28304.
  - 7. A team licence never changes what a search finds for the item, on the rule in MKT-28304.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any team licence.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence records.
- **Dependencies:** MKT-28300.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Member accounts kept.
  - [ ] Counts kept.
  - [ ] Other teams kept.
- **Test plan:** unit (no stored change beyond the licence), manual script (buy a team licence and compare the item and a member's account).
- **Sources:** our design.
- **Baseline:** no rule covers what a team licence never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
