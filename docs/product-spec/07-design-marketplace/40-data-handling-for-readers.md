# 07.40 Design marketplace: data handling a reader can check

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and `apps/web/src/lib/signed-request.ts`. Everything below is our design unless a Sources line says otherwise. The install sheet that declares data kinds is MKT-3000; this covers what happens to a reader's data around it.

### MKT-3900 What the marketplace itself records about a reader

- **Parent / sub-features:** child of MKT-200, children MKT-3900.1 (records), MKT-3900.2 (retention), MKT-3900.3 (limits)
- **What it does:** States exactly what the marketplace keeps about a reader's use of it, in a list short enough to read.
- **Rules and edge cases:**
  - 1. The marketplace records: installed items, items removed, and reports the reader filed.
  - 2. It does not record browsing, searches, views or time spent (MKT-3605 rule 3).
  - 3. Records are kept while the item is installed and for 90 days after removal, then deleted.
  - 4. Reports are kept for 90 days after the decision and then deleted (MKT-3503 rule 5 for screenshots).
  - 5. The list is shown on the marketplace's own page in the app, not only in a help article.
  - 6. The list is written as a plain table of what, why and how long.
  - 7. A test asserts no browsing, search or view record exists in the marketplace store.
- **Data:** reader records.
- **API and events:** none.
- **UI:** a data list on the marketplace page.
- **Repo placement:** marketplace pages, storage.
- **Dependencies:** MKT-200, MKT-3000.
- **Acceptance:**
  - [ ] Three record kinds only.
  - [ ] No browsing or search records.
  - [ ] 90 day retention after removal.
  - [ ] Plain table with what, why, how long.
- **Test plan:** unit (store schema), integration (removal retention job).
- **Sources:** our design.
- **Baseline:** `[ ]` no stated records.
- **Arabic and RTL:** The table mirrors; durations use locale digits.

### MKT-3901 Checking what an installed item can read

- **Parent / sub-features:** child of MKT-3900, children MKT-3901.1 (view), MKT-3901.2 (change), MKT-3901.3 (limits)
- **What it does:** Lets a reader see, after installing, whether an item is reading what it declared and nothing more.
- **Rules and edge cases:**
  - 1. The item's details page shows the declared data kinds and, for each, whether it has been read since install.
  - 2. A read of a kind that was not declared is a rule break and disables the item at the next app start (MKT-3102 rule 5).
  - 3. The view shows counts of reads per kind, not a log of each read, so it stays readable.
  - 4. The counts are kept per item and reset when the item is reinstalled.
  - 5. A reader can see which of their sources were read, by name, and nothing about their contents.
  - 6. Removing the item deletes its counts.
  - 7. A test asserts a read of an undeclared kind disables the item.
- **Data:** per item read counts.
- **API and events:** none.
- **UI:** a reads section on item details.
- **Repo placement:** plugin loader, marketplace pages.
- **Dependencies:** MKT-3900, MKT-3000.
- **Acceptance:**
  - [ ] Declared kinds with read state.
  - [ ] Undeclared read disables the item.
  - [ ] Counts, not a log.
  - [ ] Counts deleted on removal.
- **Test plan:** integration (simulate an undeclared read), unit (count reset).
- **Sources:** our design.
- **Baseline:** `[ ]` no post install read view.
- **Arabic and RTL:** Source names translated where ours; counts use locale digits.

### MKT-3902 What an item never gets from the marketplace

- **Parent / sub-features:** child of MKT-3900, children MKT-3902.1 (not shared), MKT-3902.2 (not passed), MKT-3902.3 (limits)
- **What it does:** States the data an item cannot obtain through the marketplace, so a reader knows the boundary even when they trust an author.
- **Rules and edge cases:**
  - 1. An item never receives the reader's account email, phone number, name or location from the marketplace.
  - 2. An item never receives the reader's list of other installed items.
  - 3. An item never receives the reader's search or browsing history, since none is kept (MKT-3605 rule 3).
  - 4. An item never receives a report the reader filed, including a report about that item.
  - 5. The boundary is stated on the item details page in one line, next to the data kinds.
  - 6. No exception exists for an author who asks, and no setting can widen it.
  - 7. A test asserts the item's runtime context contains none of the listed fields.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line beside the data kinds.
- **Repo placement:** plugin loader, strings.
- **Dependencies:** MKT-3901.
- **Acceptance:**
  - [ ] Four boundaries stated.
  - [ ] No widening setting.
  - [ ] No exception path.
  - [ ] Runtime context checked by a test.
- **Test plan:** unit (context field check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no stated boundary.
- **Arabic and RTL:** The line is translated with the same limits.

### MKT-3903 Removing an item and what happens to its data

- **Parent / sub-features:** child of MKT-3900, children MKT-3903.1 (removal), MKT-3903.2 (leftovers), MKT-3903.3 (limits)
- **What it does:** Tells a reader exactly what is deleted and what stays when they remove an item.
- **Rules and edge cases:**
  - 1. Removing an item deletes its stored settings and its read counts.
  - 2. It does not delete data the item created in the user's own records, such as a page or a session, and the removal screen names any such items.
  - 3. The removal screen lists what will be deleted and what will stay, before the confirmation.
  - 4. Removal never deletes the user's own content without a second, separate confirmation that names it.
  - 5. Reinstalling an item starts with default settings, since the old ones are gone.
  - 6. A removed item's marketplace record is kept for 90 days (MKT-3900 rule 3) and then deleted.
  - 7. A test asserts removal never deletes a user created page or session.
- **Data:** removal report.
- **API and events:** none.
- **UI:** a removal screen with two lists.
- **Repo placement:** plugin loader, marketplace pages.
- **Dependencies:** MKT-3900.
- **Acceptance:**
  - [ ] Settings and counts deleted.
  - [ ] User content named and kept.
  - [ ] Two lists before confirmation.
  - [ ] Separate confirmation to delete user content.
- **Test plan:** integration (remove an item that made a page), unit (settings cleared).
- **Sources:** our design.
- **Baseline:** `[ ]` no removal data statement.
- **Arabic and RTL:** The lists mirror; item names keep their script.

### MKT-3904 Reporting a data problem

- **Parent / sub-features:** child of MKT-3900, children MKT-3904.1 (route), MKT-3904.2 (handling), MKT-3904.3 (limits)
- **What it does:** Gives a reader a specific route for a data problem, since it is more serious than an item looking wrong.
- **Rules and edge cases:**
  - 1. The item help form has a subject for a data problem: it read something it did not declare.
  - 2. A data problem report disables the item immediately, before a human reads it, and the item page says it is disabled pending review.
  - 3. The report is handled as a safety case, so it goes to the front of the queue (MKT-3405 rule 6).
  - 4. The reader is told their report disabled the item, so the effect is visible.
  - 5. The report never asks the reader to share their own data as evidence.
  - 6. If the report is wrong, the item is re-enabled with a recorded reason, and the reader is not told the outcome.
  - 7. A test asserts a data problem report disables the item without human review.
- **Data:** data problem reports.
- **API and events:** report events.
- **UI:** a subject on the item help form.
- **Repo placement:** support, moderation.
- **Dependencies:** MKT-3901, MKT-3503.
- **Acceptance:**
  - [ ] Specific subject.
  - [ ] Immediate disable.
  - [ ] Treated as safety.
  - [ ] No request for the reader's data.
- **Test plan:** integration (file a data problem), unit (disable path).
- **Sources:** our design.
- **Baseline:** `[ ]` no data problem route.
- **Arabic and RTL:** The subject and notice are translated.

### MKT-3905 What this page does not claim

- **Parent / sub-features:** child of MKT-3900, children MKT-3905.1 (no audit), MKT-3905.2 (wording), MKT-3905.3 (limits)
- **What it does:** Keeps the data handling page from claiming an audit, a certification or a guarantee that no item misbehaves.
- **Rules and edge cases:**
  - 1. No copy says the marketplace audits what items do at runtime, because it checks declarations and reads, not code behaviour in general.
  - 2. No copy claims a certification, a standard or an independent review.
  - 3. The page states that declared kinds are checked against reads and that an undeclared read disables the item, and stops there.
  - 4. No copy says an item cannot harm the user's data.
  - 5. No copy describes the marketplace as private or secure by design.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string on the page contains audit, certified or secure.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the data page.
- **Repo placement:** strings.
- **Dependencies:** MKT-3900.
- **Acceptance:**
  - [ ] No audit claim.
  - [ ] No certification claim.
  - [ ] Read checking only, stated.
  - [ ] No secure or private claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
