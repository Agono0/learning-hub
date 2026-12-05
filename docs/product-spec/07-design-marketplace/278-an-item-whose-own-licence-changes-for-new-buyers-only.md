# 07.278 Design marketplace: an item whose own licence changes for new buyers only

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose licence line changed is MKT-18600, what a licence line means is MKT-9100, and purchases live in `packages/db/src/repos/canvas.ts`.

### MKT-27800 An item whose own licence changes for new buyers only

- **Parent / sub-features:** child of MKT-18600, children MKT-27800.1 (the change), MKT-27800.2 (the user), MKT-27800.3 (limits)
- **What it does:** Applies a changed licence to new buyers only, and never changes the licence of a reader who already paid.
- **Rules and edge cases:**
  - 1. A changed licence applies to buyers after the change, on the rule in MKT-18600.
  - 2. The app never changes a past buyer's own licence, on the rule in MKT-27804.
  - 3. A reader who buys after the change sees the new licence before paying, on the rule in MKT-16200.
  - 4. The app never shows a past buyer the new licence as theirs, on the rule in MKT-27800.
  - 5. A reader who bought before the change sees their own licence as they accepted it, on the rule in MKT-27802.
  - 6. The app never counts a licence change as a new version of the item, on the rule in MKT-27804.
  - 7. A publisher who changes the licence sees which buyers it will apply to, on the rule in MKT-27800.
- **Data:** the item's own licence and past purchases.
- **API and events:** none.
- **UI:** the item page; states: licence changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence.
- **Dependencies:** MKT-18600.
- **Acceptance:**
  - [ ] New buyers get the new line.
  - [ ] Past buyers keep theirs.
  - [ ] Shown before paying.
  - [ ] Publisher sees the scope.
  - [ ] Not a new version.
- **Test plan:** unit (licence path), manual script (change a licence and read the item as a past buyer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own licence at commit 37105ab and no rule covers a change that reaches new buyers only.
- **Arabic and RTL:** A licence line reads in the direction it is written, and the reader's own view keeps that direction.

### MKT-27801 A licence change the reader is told about

- **Parent / sub-features:** child of MKT-27800, children MKT-27801.1 (the notice), MKT-27801.2 (the user), MKT-27801.3 (limits)
- **What it does:** Tells a past buyer when the item's licence changes for others, and never asks them to accept anything new.
- **Rules and edge cases:**
  - 1. A past buyer sees that the licence changed for new buyers, on the rule in MKT-27800.
  - 2. The app never asks a past buyer to accept the new licence, on the rule in MKT-27804.
  - 3. A reader who reads the notice sees which parts changed, on the rule in MKT-27801.
  - 4. The app never hides a change to the item's own licence from past buyers, on the rule in MKT-27801.
  - 5. A reader who ignores the notice keeps their own licence, on the rule in MKT-27800.
  - 6. The app never counts the notice as a re-acceptance, on the rule in MKT-27801.
  - 7. A reader who bought twice sees one notice, on the rule in MKT-27800.
- **Data:** the item's own licence and past purchases.
- **API and events:** none.
- **UI:** the item page; states: licence notice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence.
- **Dependencies:** MKT-27800.
- **Acceptance:**
  - [ ] Notice shown.
  - [ ] Nothing to accept.
  - [ ] Changed parts named.
  - [ ] Own licence kept.
  - [ ] One notice for two buys.
- **Test plan:** unit (notice path), manual script (change a licence and read the item as a past buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a licence change the reader is told about at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27802 A past buyer's own licence line

- **Parent / sub-features:** child of MKT-27800, children MKT-27802.1 (the old line), MKT-27802.2 (the user), MKT-27802.3 (limits)
- **What it does:** Shows a past buyer the licence line they accepted, and never the item's current one in its place.
- **Rules and edge cases:**
  - 1. A past buyer sees the licence they accepted, on the rule in MKT-9100.
  - 2. The app never shows the item's current licence as the past buyer's own, on the rule in MKT-27804.
  - 3. A reader who opens their own receipt sees the licence line it was bought under, on the rule in MKT-27802.
  - 4. The app never changes a receipt's own licence line, on the rule in MKT-27802.
  - 5. A reader who buys the item again accepts the current line for the new copy, on the rule in MKT-27800.
  - 6. The app never mixes two licence lines in one receipt, on the rule in MKT-27804.
  - 7. A reader who reads the old line sees what it allows in plain words, on the rule in MKT-9100.
- **Data:** the licence each purchase was made under.
- **API and events:** none.
- **UI:** the item page; states: own licence line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence.
- **Dependencies:** MKT-27800.
- **Acceptance:**
  - [ ] Own line shown.
  - [ ] Current line not substituted.
  - [ ] Receipt keeps its line.
  - [ ] Plain meaning.
  - [ ] Second buy takes the new line.
- **Test plan:** unit (old line path), manual script (read a receipt from before a licence change).
- **Sources:** our design.
- **Baseline:** no rule covers a past buyer's own licence line at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27803 A licence change the publisher reverses

- **Parent / sub-features:** child of MKT-27800, children MKT-27803.1 (the reversal), MKT-27803.2 (the user), MKT-27803.3 (limits)
- **What it does:** Puts a reversed licence change back for new buyers and leaves every past buyer as they were.
- **Rules and edge cases:**
  - 1. A reversed change applies the earlier line to buyers after the reversal, on the rule in MKT-27800.
  - 2. The app never changes a past buyer's own line through a reversal, on the rule in MKT-27804.
  - 3. A reader who bought during the change keeps the line they accepted, on the rule in MKT-27802.
  - 4. The app never counts a reversal as a second change for past buyers, on the rule in MKT-27803.
  - 5. A reader who buys after the reversal sees the earlier line, on the rule in MKT-16200.
  - 6. The app never removes a licence line a past buyer accepted, on the rule in MKT-27803.
  - 7. A publisher who reverses twice sees the line they last set, on the rule in MKT-27800.
- **Data:** the item's own licence and past purchases.
- **API and events:** none.
- **UI:** the item page; states: licence reversed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence.
- **Dependencies:** MKT-27800.
- **Acceptance:**
  - [ ] Earlier line for new buyers.
  - [ ] Past buyers untouched.
  - [ ] Line kept from during the change.
  - [ ] No second change counted.
  - [ ] Last line wins.
- **Test plan:** unit (reversal path), manual script (change a licence, reverse it, and read two receipts).
- **Sources:** our design.
- **Baseline:** no rule covers a licence change the publisher reverses at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27804 What a licence change never changes

- **Parent / sub-features:** child of MKT-27800, children MKT-27804.1 (the limits), MKT-27804.2 (the user), MKT-27804.3 (limits)
- **What it does:** Keeps a licence a term of a purchase, and never a change to the item's own files, a past buyer's rights, or the price.
- **Rules and edge cases:**
  - 1. A licence change never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A licence change never changes a past buyer's own rights, on the rule in MKT-27802.
  - 3. A licence change never changes the item's own price, on the rule in MKT-6000.
  - 4. A licence change never changes the item's own install count, on the rule in MKT-13200.
  - 5. A licence change never changes another listing's own licence, on the rule in MKT-27800.
  - 6. A licence change never changes a past buyer's own receipt, on the rule in MKT-27804.
  - 7. A licence change never changes what a search finds for the item, on the rule in MKT-27804.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any licence change.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own licence.
- **Dependencies:** MKT-27800.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Past rights kept.
  - [ ] Price kept.
  - [ ] Counts kept.
  - [ ] Receipts kept.
- **Test plan:** unit (no stored change beyond the licence), manual script (change a licence and compare the item and a receipt).
- **Sources:** our design.
- **Baseline:** no rule covers what a licence change never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
