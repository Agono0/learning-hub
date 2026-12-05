# 07.378 Design marketplace: a listing a publisher gives free to students

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a publisher lets a reader price is MKT-34100, a buyer's own library is MKT-31000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37800 A listing a publisher gives free to students

- **Parent / sub-features:** child of MKT-34100, children MKT-37800.1 (the free copy), MKT-37800.2 (the publisher), MKT-37800.3 (limits)
- **What it does:** Gives a listing free to a reader who shows they are a student, and never asks for more than one plain proof.
- **Rules and edge cases:**
  - 1. A publisher gives a listing free to a student, on the rule in MKT-34100.
  - 2. The app never asks for more than one plain proof, on the rule in MKT-37804.
  - 3. A publisher who sets it sees what proof is asked, on the rule in MKT-37800.
  - 4. The app never changes the listing's own price for the free copy, on the rule in MKT-25600.
  - 5. A student who looks sees the proof named before sending it, on the rule in MKT-37802.
  - 6. The app never counts a free copy as a sale, on the rule in MKT-37804.
  - 7. A publisher who ends the offer sees new readers pay again, on the rule in MKT-37801.
- **Data:** the listing's own offer.
- **API and events:** none.
- **UI:** the listing; states: free for students.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34100.
- **Acceptance:**
  - [ ] Free copy works.
  - [ ] One proof only.
  - [ ] Proof named.
  - [ ] Price kept.
  - [ ] Ending the offer works.
- **Test plan:** unit (student path), manual script (take a free copy with a student proof).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a free copy for students.
- **Arabic and RTL:** Direction independent.

### MKT-37801 A proof the publisher cannot check

- **Parent / sub-features:** child of MKT-37800, children MKT-37801.1 (the proof), MKT-37801.2 (the reader), MKT-37801.3 (limits)
- **What it does:** Says plainly when a proof cannot be checked, and never leaves a reader's free copy hanging.
- **Rules and edge cases:**
  - 1. A proof that cannot be checked says so plainly, on the rule in MKT-34100.
  - 2. The app never leaves a reader's free copy hanging, on the rule in MKT-37804.
  - 3. A reader who sees it gets one plain way to try again, on the rule in MKT-37801.
  - 4. The app never changes the proof the reader sent, on the rule in MKT-37801.
  - 5. A reader who looks sees the copy still offered, on the rule in MKT-37800.
  - 6. The app never counts the miss as a refusal, on the rule in MKT-37804.
  - 7. A reader whose proof is checked sees the copy at once, on the rule in MKT-37801.
- **Data:** the listing's own offer.
- **API and events:** none.
- **UI:** the listing; states: proof unchecked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing left hanging.
  - [ ] Try again offered.
  - [ ] Proof kept.
  - [ ] Copy still offered.
- **Test plan:** unit (proof path), manual script (send a proof that cannot be read).
- **Sources:** our design.
- **Baseline:** no rule covers a proof the publisher cannot check at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-37802 A student who stops being one

- **Parent / sub-features:** child of MKT-37800, children MKT-37802.1 (the end), MKT-37802.2 (the reader), MKT-37802.3 (limits)
- **What it does:** Keeps a free copy a reader already took after they stop being a student, and never takes it back.
- **Rules and edge cases:**
  - 1. A free copy already taken stays, on the rule in MKT-34100.
  - 2. The app never takes back a copy a reader already has, on the rule in MKT-37804.
  - 3. A reader who looks sees the copy in their library, on the rule in MKT-31000.
  - 4. The app never changes the copy's own files after the offer ends, on the rule in MKT-37802.
  - 5. A reader who buys later sees the price as any other reader, on the rule in MKT-37800.
  - 6. The app never counts the copy as a licence to share, on the rule in MKT-37804.
  - 7. A reader who asks sees the licence's own words, on the rule in MKT-37802.
- **Data:** the listing's own offer.
- **API and events:** none.
- **UI:** the library; states: free copy kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37800.
- **Acceptance:**
  - [ ] Copy kept.
  - [ ] Nothing taken back.
  - [ ] Library shows it.
  - [ ] Files kept.
  - [ ] Licence shown.
- **Test plan:** unit (end path), manual script (open a free copy after the student offer ends).
- **Sources:** our design.
- **Baseline:** no rule covers a student who stops being one at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37803 A free copy a reader passes to a classmate

- **Parent / sub-features:** child of MKT-37800, children MKT-37803.1 (the pass on), MKT-37803.2 (the reader), MKT-37803.3 (limits)
- **What it does:** Says plainly that a free copy is for one reader, and never lets it be passed to a whole class.
- **Rules and edge cases:**
  - 1. A free copy is for one reader, and says so, on the rule in MKT-34100.
  - 2. The app never lets a free copy be passed to a whole class, on the rule in MKT-37804.
  - 3. A reader who looks sees the limit in plain words, on the rule in MKT-37803.
  - 4. The app never changes the copy's own files for the note, on the rule in MKT-37803.
  - 5. A reader who reads on sees a plain way to tell a classmate about the offer, on the rule in MKT-37800.
  - 6. The app never counts the note as a refusal to share, on the rule in MKT-37804.
  - 7. A publisher who widens the offer sees the note change, on the rule in MKT-37803.
- **Data:** the listing's own offer.
- **API and events:** none.
- **UI:** the library; states: one reader.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37800.
- **Acceptance:**
  - [ ] Limit stated.
  - [ ] Nothing passed on.
  - [ ] Plain words.
  - [ ] Files kept.
  - [ ] Telling a classmate offered.
- **Test plan:** unit (pass on path), manual script (open a free copy and look for sharing).
- **Sources:** our design.
- **Baseline:** no rule covers a free copy passed to a classmate at commit 37105ab.
- **Arabic and RTL:** The note reads in the reader's own direction.

### MKT-37804 What a free copy never changes

- **Parent / sub-features:** child of MKT-37800, children MKT-37804.1 (the limits), MKT-37804.2 (the reader), MKT-37804.3 (limits)
- **What it does:** Keeps a free copy the same item at no cost, and never a change to the listing's own price or a paying buyer's record.
- **Rules and edge cases:**
  - 1. A free copy never changes the listing's own price, on the rule in MKT-25600.
  - 2. A free copy never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A free copy never changes what a paying buyer paid, on the rule in MKT-37804.
  - 4. A free copy never changes the files a paying buyer gets, on the rule in MKT-37804.
  - 5. A free copy never changes the publisher's own earnings record, on the rule in MKT-37804.
  - 6. A free copy never changes the support period, on the rule in MKT-33300.
  - 7. A free copy never changes another reader's own library, on the rule in MKT-37804.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any free copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37800.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] Earnings kept.
  - [ ] Other libraries kept.
- **Test plan:** unit (no stored change), manual script (take a free copy and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a free copy never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
