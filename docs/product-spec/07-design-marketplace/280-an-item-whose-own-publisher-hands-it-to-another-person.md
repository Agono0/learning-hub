# 07.280 Design marketplace: an item whose own publisher hands it to another person

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item with a co-publisher is MKT-20800, who published an item is MKT-9000, and publisher records live in `packages/db/src/repos/canvas.ts`.

### MKT-28000 An item whose own publisher hands it to another person

- **Parent / sub-features:** child of MKT-20800, children MKT-28000.1 (the handover), MKT-28000.2 (the user), MKT-28000.3 (limits)
- **What it does:** Moves an item to another publisher's own account when the first hands it over, and never changes what readers already bought.
- **Rules and edge cases:**
  - 1. A handover names the person who takes the item, on the rule in MKT-20800.
  - 2. The app never changes a reader's own licence through a handover, on the rule in MKT-28004.
  - 3. A reader who opens a handed over item sees the new publisher's own name, on the rule in MKT-9000.
  - 4. The app never leaves the item under the first publisher's own name after a handover, on the rule in MKT-28000.
  - 5. A reader who bought before the handover keeps their own receipt, on the rule in MKT-28002.
  - 6. The app never counts a handover as a new listing, on the rule in MKT-28004.
  - 7. A reader who follows the first publisher stops getting this item's own notices, on the rule in MKT-28001.
- **Data:** the item's own publisher and its receipts.
- **API and events:** none.
- **UI:** the item page; states: handed over.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own publisher.
- **Dependencies:** MKT-20800.
- **Acceptance:**
  - [ ] New publisher named.
  - [ ] Licences kept.
  - [ ] Name changed on the page.
  - [ ] Receipts kept.
  - [ ] Not a new listing.
- **Test plan:** unit (handover path), manual script (hand an item over and open it as a past buyer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own publisher at commit 37105ab and no rule covers handing it to another person.
- **Arabic and RTL:** The new publisher's own name reads in its own direction, whatever the item's own name does.

### MKT-28001 A reader who follows the publisher who handed the item over

- **Parent / sub-features:** child of MKT-28000, children MKT-28001.1 (the follow), MKT-28001.2 (the user), MKT-28001.3 (limits)
- **What it does:** Keeps a reader's own follow on the first publisher for their other items, and never keeps sending them this one.
- **Rules and edge cases:**
  - 1. A follow on the first publisher stays for their other items, on the rule in MKT-28000.
  - 2. The app never sends a handed over item's own updates to the first publisher's followers, on the rule in MKT-28004.
  - 3. A reader who follows the first publisher sees only their remaining items, on the rule in MKT-28001.
  - 4. The app never moves a reader's own follow to the new publisher on its own, on the rule in MKT-28001.
  - 5. A reader who follows the new publisher sees the handed over item's updates, on the rule in MKT-28000.
  - 6. The app never counts a handover as a new follow, on the rule in MKT-28001.
  - 7. A reader who follows neither sees the item only when they search for it, on the rule in MKT-28000.
- **Data:** the item's own publisher and follows.
- **API and events:** none.
- **UI:** the item page; states: following the first publisher.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own publisher.
- **Dependencies:** MKT-28000.
- **Acceptance:**
  - [ ] Follow kept for other items.
  - [ ] No updates for this one.
  - [ ] Follow not moved.
  - [ ] New follow gets updates.
  - [ ] Search still finds it.
- **Test plan:** unit (follow path), manual script (follow the first publisher, then hand the item over).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who follows the publisher who handed the item over at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28002 A handover with an open dispute

- **Parent / sub-features:** child of MKT-28000, children MKT-28002.1 (the dispute), MKT-28002.2 (the user), MKT-28002.3 (limits)
- **What it does:** Holds a handover while a reader's own dispute about the item is open, and never passes the dispute to the new publisher.
- **Rules and edge cases:**
  - 1. A handover waits while a dispute about the item is open, on the rule in MKT-28000.
  - 2. The app never passes an open dispute to the new publisher, on the rule in MKT-28004.
  - 3. A reader with a dispute sees it stay with the publisher they raised it with, on the rule in MKT-28002.
  - 4. The app never closes a dispute through a handover, on the rule in MKT-28002.
  - 5. A reader whose dispute closes sees the handover go through, on the rule in MKT-28000.
  - 6. The app never counts a held handover as a refused one, on the rule in MKT-28002.
  - 7. A reader who raises a dispute after the handover raises it with the new publisher, on the rule in MKT-28000.
- **Data:** the item's own publisher and its disputes.
- **API and events:** none.
- **UI:** the item page; states: handover held.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own publisher.
- **Dependencies:** MKT-28000.
- **Acceptance:**
  - [ ] Handover waits.
  - [ ] Dispute not passed on.
  - [ ] Nothing closed.
  - [ ] Handover after the close.
  - [ ] New disputes with the new publisher.
- **Test plan:** unit (dispute path), manual script (raise a dispute and hand the item over).
- **Sources:** our design.
- **Baseline:** no rule covers a handover with an open dispute at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28003 A handover the publisher takes back

- **Parent / sub-features:** child of MKT-28000, children MKT-28003.1 (the take back), MKT-28003.2 (the user), MKT-28003.3 (limits)
- **What it does:** Puts a handed over item back with its first publisher when both agree, and never changes what readers bought in between.
- **Rules and edge cases:**
  - 1. A take back needs both publishers' own word, on the rule in MKT-28000.
  - 2. The app never takes an item back on one publisher's word alone, on the rule in MKT-28004.
  - 3. A reader who bought in between keeps their own receipt under the publisher they bought from, on the rule in MKT-28002.
  - 4. The app never counts a take back as a removal of the item, on the rule in MKT-28003.
  - 5. A reader who opens the item after a take back sees the first publisher's own name, on the rule in MKT-9000.
  - 6. The app never changes the item's own version through a take back, on the rule in MKT-28004.
  - 7. A reader who bought twice, before and during, sees two receipts with their own publishers, on the rule in MKT-28003.
- **Data:** the item's own publisher and its receipts.
- **API and events:** none.
- **UI:** the item page; states: taken back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own publisher.
- **Dependencies:** MKT-28000.
- **Acceptance:**
  - [ ] Both agreed.
  - [ ] Nothing taken back alone.
  - [ ] Receipts kept.
  - [ ] Not a removal.
  - [ ] Two receipts for two buys.
- **Test plan:** unit (take back path), manual script (hand an item over and take it back).
- **Sources:** our design.
- **Baseline:** no rule covers a handover the publisher takes back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28004 What a handover never changes

- **Parent / sub-features:** child of MKT-28000, children MKT-28004.1 (the limits), MKT-28004.2 (the user), MKT-28004.3 (limits)
- **What it does:** Keeps a handover a change of who publishes an item, and never a change to its files, its price, or a reader's own rights.
- **Rules and edge cases:**
  - 1. A handover never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A handover never changes the item's own price, on the rule in MKT-6000.
  - 3. A handover never changes a reader's own licence, on the rule in MKT-16200.
  - 4. A handover never changes the item's own install count, on the rule in MKT-13200.
  - 5. A handover never changes the item's own reviews, on the rule in MKT-28004.
  - 6. A handover never changes a reader's own saved items, on the rule in MKT-28001.
  - 7. A handover never changes what a search finds for the item, on the rule in MKT-28004.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any handover.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own publisher.
- **Dependencies:** MKT-28000.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Licences kept.
  - [ ] Counts kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the publisher), manual script (hand an item over and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a handover never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
