# 07.162 Design marketplace: a licence the reader accepts before installing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a licence line means is MKT-9100 and licensing and attribution are MKT-2500. Items are read through `packages/db/src/repos/online.ts`.

### MKT-16200 A licence the reader accepts before installing

- **Parent / sub-features:** child of MKT-9100, children MKT-16200.1 (the licence), MKT-16200.2 (the install), MKT-16200.3 (limits)
- **What it does:** Shows the item's licence before an install and keeps the reader's acceptance with it.
- **Rules and edge cases:**
  - 1. An item with a licence shows it before the install and the app never installs it without the reader's acceptance.
  - 2. The app keeps the acceptance on the reader's account and the app never asks again for the same item, on the rule in MKT-2500.
  - 3. The app never installs an item whose licence the reader refused.
  - 4. The app shows the licence's own words and the app never rewrites or summarises them.
  - 5. The app never shows a licence the item does not carry.
  - 6. The app never counts an acceptance as an install, on the rule in MKT-13201.
  - 7. The app keeps the reader's place on the item page when the licence opens and the app never sends them to the front page.
- **Data:** licence_accepts per reader and item, migration 040.
- **API and events:** POST `/api/marketplace/items/:id/accept`.
- **UI:** the item page; states: licence shown, accepted, refused.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9100, MKT-2500, MKT-9300.
- **Acceptance:**
  - [ ] Licence shown first.
  - [ ] No install without acceptance.
  - [ ] Acceptance kept.
  - [ ] Words not rewritten.
  - [ ] Not counted as an install.
- **Test plan:** unit (licence gate), manual script (install an item with a licence).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no licence field at commit 37105ab.
- **Arabic and RTL:** The licence's text follows its own direction and the app never flips it to the page's.

### MKT-16201 A licence that changed after the reader accepted

- **Parent / sub-features:** child of MKT-16200, children MKT-16201.1 (the change), MKT-16201.2 (the reader), MKT-16201.3 (limits)
- **What it does:** Keeps a reader's acceptance tied to the licence they read, not to a later one.
- **Rules and edge cases:**
  - 1. A licence changed after an acceptance shows the new one at the next install and the app never treats the old acceptance as current.
  - 2. The app keeps the item installed on the device and the app never removes it for a licence change.
  - 3. The app never installs the item again without the reader's acceptance of the new licence.
  - 4. The app shows which words changed and the app never rewrites the licence to say so.
  - 5. The app never shows a line about a licence change on the item page.
  - 6. The app never counts a licence change as a new listing.
  - 7. The app keeps the reader's saved item and their note through a licence change, on the rule in MKT-9500.
- **Data:** licence_accepts with the licence's own version.
- **API and events:** the accept endpoint stores the licence version.
- **UI:** the item page; states: accepted, changed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16200, MKT-9500, MKT-7400.
- **Acceptance:**
  - [ ] New licence shown.
  - [ ] Installed copy kept.
  - [ ] Acceptance asked again.
  - [ ] Changes shown in the publisher's words.
  - [ ] Not a new listing.
- **Test plan:** unit (licence change), manual script (accept a licence, change it, install again).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a changed licence at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16202 A licence the reader cannot read in their language

- **Parent / sub-features:** child of MKT-16200, children MKT-16202.1 (the language), MKT-16202.2 (the acceptance), MKT-16202.3 (limits)
- **What it does:** Keeps an untranslated licence honest instead of offering the reader a version it does not have.
- **Rules and edge cases:**
  - 1. A licence in another language is shown as its publisher wrote it and the app never machine translates it.
  - 2. The app shows the licence's own language beside it and the app never guesses the reader's, on the rule in MKT-9200.
  - 3. The app never marks the item as unavailable for the reader's language.
  - 4. The app never accepts a licence on the reader's behalf.
  - 5. The app never shows a line telling the reader to find a translation elsewhere.
  - 6. The app keeps the acceptance's own wording and never shows a translated acceptance.
  - 7. The app never counts a licence's language as a reason a reader left.
- **Data:** the licence's own language as the publisher set it.
- **API and events:** none.
- **UI:** the item page; states: licence in another language.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16200, MKT-9200.
- **Acceptance:**
  - [ ] Licence shown as written.
  - [ ] Language named.
  - [ ] Item still available.
  - [ ] No acceptance on the reader's behalf.
  - [ ] No line shown.
- **Test plan:** copy review, manual script (open an item with a licence in another language).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a licence's language at commit 37105ab.
- **Arabic and RTL:** A licence written right to left keeps its direction inside a left to right page.

### MKT-16203 A licence on an item installed into a page someone else owns

- **Parent / sub-features:** child of MKT-16200, children MKT-16203.1 (the page), MKT-16203.2 (the acceptance), MKT-16203.3 (limits)
- **What it does:** Keeps a licence acceptance attached to the reader who accepted, not to the page they install into.
- **Rules and edge cases:**
  - 1. An item installed into a page the reader does not own still needs their own acceptance and the app never uses the page owner's.
  - 2. The app never installs the item for the page's owner without their acceptance, on the rule in MKT-14300.
  - 3. The app never shows the licence to a reader who only reads the page.
  - 4. The app keeps each person's acceptance apart and the app never shares one.
  - 5. The app never tells the page's owner that the reader accepted a licence.
  - 6. The app never counts one acceptance twice for two pages.
  - 7. The app keeps the item installed for the reader after the page's owner removes it, on the rule in MKT-11100.
- **Data:** licence_accepts keyed by reader.
- **API and events:** the install endpoint checks the reader's own acceptance.
- **UI:** the item page; states: accepted here, page owned elsewhere.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16200, MKT-14300, MKT-11100.
- **Acceptance:**
  - [ ] Own acceptance needed.
  - [ ] Owner's not reused.
  - [ ] Not shown to a reader of the page.
  - [ ] Acceptances kept apart.
  - [ ] Counted once.
- **Test plan:** unit (acceptance per reader), manual script (install into another person's page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an acceptance for another's page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16204 What a licence never does

- **Parent / sub-features:** child of MKT-16200, children MKT-16204.1 (no legal claim), MKT-16204.2 (no report), MKT-16204.3 (limits)
- **What it does:** Keeps a licence from reading as the app's own promise, a price or a report about readers.
- **Rules and edge cases:**
  - 1. A licence never reads as the app's own terms and the app never shows it as something the app guarantees, on the rule in MKT-3400.
  - 2. The app never charges for an item because of its licence.
  - 3. The app never reports a licence acceptance and never counts readers by licence.
  - 4. The app never tells a publisher which readers accepted.
  - 5. The app never keeps an acceptance after the reader deletes their account, on the rule in MKT-6700.
  - 6. The app never shows a line asking the reader to accept faster or skip reading.
  - 7. The help states in one sentence that a licence is written by the item's publisher.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16200, MKT-3400, MKT-6700.
- **Acceptance:**
  - [ ] Not shown as the app's terms.
  - [ ] No charge.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an item with a licence and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a licence may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
