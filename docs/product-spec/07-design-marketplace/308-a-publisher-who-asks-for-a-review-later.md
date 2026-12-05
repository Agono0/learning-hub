# 07.308 Design marketplace: a publisher who asks for a review later

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item whose reviews the publisher cannot answer is MKT-25800, a reader who leaves a review before installing is MKT-26900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30800 A publisher who asks for a review later

- **Parent / sub-features:** child of MKT-26900, children MKT-30800.1 (the ask), MKT-30800.2 (the publisher), MKT-30800.3 (limits)
- **What it does:** Lets a publisher ask a buyer for a review some days after the sale, and never asks twice for one purchase.
- **Rules and edge cases:**
  - 1. A publisher can ask a buyer for a review some days after the sale, on the rule in MKT-26900.
  - 2. The app never asks twice for one purchase, on the rule in MKT-30804.
  - 3. A publisher who sets the days sees them in plain words on their own page, on the rule in MKT-30800.
  - 4. The app never asks a reader who already left a review, on the rule in MKT-30800.
  - 5. A reader who gets the ask can ignore it, on the rule in MKT-30802.
  - 6. The app never counts the ask as a review, on the rule in MKT-30804.
  - 7. A publisher who turns the ask off sees no more sent, on the rule in MKT-30801.
- **Data:** the item's own ask setting.
- **API and events:** none.
- **UI:** the publisher's own page; states: ask set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26900.
- **Acceptance:**
  - [ ] Ask settable.
  - [ ] Asked once.
  - [ ] Days in words.
  - [ ] Ignored without a reply.
  - [ ] Turning off stops it.
- **Test plan:** unit (ask path), manual script (set an ask and check one buyer gets it once).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers asking for a review later.
- **Arabic and RTL:** The days read in the publisher's own direction.

### MKT-30801 A publisher who sets how many days pass before asking

- **Parent / sub-features:** child of MKT-30800, children MKT-30801.1 (the days), MKT-30801.2 (the publisher), MKT-30801.3 (limits)
- **What it does:** Lets a publisher pick the days before an ask, and never applies a new number to asks already sent.
- **Rules and edge cases:**
  - 1. A publisher picks the number of days before an ask, on the rule in MKT-30800.
  - 2. The app never applies a new number to asks already sent, on the rule in MKT-30804.
  - 3. A publisher who picks seven days sees the ask go out after seven, on the rule in MKT-30801.
  - 4. The app never picks a number of days for the publisher, on the rule in MKT-30801.
  - 5. A reader who bought before the change sees the old number, on the rule in MKT-30800.
  - 6. The app never counts a changed number as a new item version, on the rule in MKT-30804.
  - 7. A publisher who turns the ask off and on again sees the last number kept, on the rule in MKT-30801.
- **Data:** the item's own ask setting.
- **API and events:** none.
- **UI:** the publisher's own page; states: days set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30800.
- **Acceptance:**
  - [ ] Days pickable.
  - [ ] Old asks unchanged.
  - [ ] Ask goes out on time.
  - [ ] Nothing picked for them.
  - [ ] Number kept across a switch.
- **Test plan:** unit (days path), manual script (set seven days and check one buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who sets the days before asking at commit 37105ab.
- **Arabic and RTL:** Direction follows the number's own text.

### MKT-30802 A reader who gets the ask at a bad time

- **Parent / sub-features:** child of MKT-30800, children MKT-30802.1 (the timing), MKT-30802.2 (the publisher), MKT-30802.3 (limits)
- **What it does:** Sends an ask only in the reader's own waking hours, and never sends one at night.
- **Rules and edge cases:**
  - 1. An ask reaches a reader in their own waking hours, on the rule in MKT-30800.
  - 2. The app never sends an ask in the reader's own night hours, on the rule in MKT-30804.
  - 3. A reader who gets the ask sees the item's own name with it, on the rule in MKT-30802.
  - 4. The app never sends an ask in place of a receipt, on the rule in MKT-30802.
  - 5. A publisher who sets a day count sees the ask wait for the reader's own hours, on the rule in MKT-30800.
  - 6. The app never counts a held ask as a missed one, on the rule in MKT-30804.
  - 7. A reader who ignores the ask sees no reminder, on the rule in MKT-30802.
- **Data:** the reader's own ask.
- **API and events:** none.
- **UI:** the reader's own notices; states: ask received.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30800.
- **Acceptance:**
  - [ ] Waking hours only.
  - [ ] Nothing at night.
  - [ ] Item name shown.
  - [ ] No reminder.
  - [ ] Held asks counted once.
- **Test plan:** unit (timing path), manual script (set an ask for a reader in another time zone).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who gets the ask at a bad time at commit 37105ab.
- **Arabic and RTL:** The ask reads in the reader's own direction.

### MKT-30803 An ask the reader turns off for one publisher

- **Parent / sub-features:** child of MKT-30800, children MKT-30803.1 (the switch), MKT-30803.2 (the publisher), MKT-30803.3 (limits)
- **What it does:** Lets a reader stop one publisher's own asks, and never stops another publisher's.
- **Rules and edge cases:**
  - 1. A reader can stop one publisher's own asks in one step, on the rule in MKT-30800.
  - 2. The app never stops another publisher's own asks for it, on the rule in MKT-30804.
  - 3. A reader who stops sees no more asks from that publisher, on the rule in MKT-30803.
  - 4. The app never tells the publisher who stopped, on the rule in MKT-30803.
  - 5. A publisher who sees a lower count sees no names, on the rule in MKT-30800.
  - 6. The app never counts a stop as a bad review, on the rule in MKT-30804.
  - 7. A reader who turns it back on sees the next ask, on the rule in MKT-30803.
- **Data:** the reader's own settings.
- **API and events:** none.
- **UI:** the reader's own notices; states: asks stopped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30800.
- **Acceptance:**
  - [ ] One step to stop.
  - [ ] Other publishers unaffected.
  - [ ] Publisher not told.
  - [ ] Count without names.
  - [ ] Back on works.
- **Test plan:** unit (stop path), manual script (stop one publisher's asks and check another).
- **Sources:** our design.
- **Baseline:** no rule covers an ask the reader turns off for one publisher at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-30804 What an ask for a review never changes

- **Parent / sub-features:** child of MKT-30800, children MKT-30804.1 (the limits), MKT-30804.2 (the publisher), MKT-30804.3 (limits)
- **What it does:** Keeps an ask a request to a buyer, and never a change to the item's own reviews, its price or a reader's own record.
- **Rules and edge cases:**
  - 1. An ask never changes an item's own reviews, on the rule in MKT-30804.
  - 2. An ask never changes an item's own price, on the rule in MKT-25600.
  - 3. An ask never changes a reader's own purchase, on the rule in MKT-30804.
  - 4. An ask never changes the item's own rating, on the rule in MKT-30804.
  - 5. An ask never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An ask never changes another reader's own notices, on the rule in MKT-30804.
  - 7. An ask never changes what the marketplace stores about a reader beyond the ask, on the rule in MKT-30804.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any ask.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30800.
- **Acceptance:**
  - [ ] Reviews kept.
  - [ ] Price kept.
  - [ ] Purchases kept.
  - [ ] Rating kept.
  - [ ] Other readers kept.
- **Test plan:** unit (no stored change), manual script (send an ask and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what an ask for a review never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
