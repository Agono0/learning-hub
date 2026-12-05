# 07.41 Design marketplace: release notes and what changed

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and `packages/core/src/plugin.ts`. Everything below is our design unless a Sources line says otherwise. Pack updates from the ambient side are AMB-3800; this covers the change notes a reader sees in the marketplace.

### MKT-4000 A change note for every version

- **Parent / sub-features:** child of MKT-200, children MKT-4000.1 (note), MKT-4000.2 (review), MKT-4000.3 (limits)
- **What it does:** Requires a short change note with every published version, so a reader can see what an update does before taking it.
- **Rules and edge cases:**
  - 1. A version is refused without a change note of 10 to 300 characters.
  - 2. The note says what changed for the user, not what changed in the code, and the submission form says so in one line.
  - 3. The note is reviewed with the version and a note that contradicts the change is refused with the reason.
  - 4. A note cannot claim a fix that the version does not contain, and the reviewer checks against the declared changes.
  - 5. A note is required for a first publication too, where it describes what the item does rather than what changed.
  - 6. A note is never edited after publication, and a correction appears as the next version's note.
  - 7. A test asserts a version without a note cannot be published.
- **Data:** change note per version.
- **API and events:** none.
- **UI:** a note field in the submission form and on the item page.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] Note required, 10 to 300 characters.
  - [ ] Written for the user, not the code.
  - [ ] Contradicting notes refused.
  - [ ] Never edited after publication.
- **Test plan:** unit (length and presence), integration (publish with and without a note).
- **Sources:** our design.
- **Baseline:** `[ ]` no change notes.
- **Arabic and RTL:** Notes are written per language; a missing translation shows the marker (MKT-3700 rule 3).

### MKT-4001 Reading an item's change history

- **Parent / sub-features:** child of MKT-4000, children MKT-4001.1 (list), MKT-4001.2 (detail), MKT-4001.3 (limits)
- **What it does:** Shows every version of an item with its note and date, in one place a reader can scan.
- **Rules and edge cases:**
  - 1. The list shows version, date and note, newest first, and at most 20 versions with an explicit next page.
  - 2. Each entry states the size of that version, so a reader can see whether an update is large.
  - 3. The installed version is marked in the list.
  - 4. A version withdrawn for a safety reason is shown as withdrawn with the rule number and no note text.
  - 5. The list never shows download counts, install counts or ratings per version.
  - 6. Versions older than the 20th are not shown, and the page says the list is partial rather than implying it is complete.
  - 7. A test asserts the list order matches version dates.
- **Data:** version list per item.
- **API and events:** none.
- **UI:** a change history section on item details.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-4000.
- **Acceptance:**
  - [ ] Version, date, note per row.
  - [ ] Size per version.
  - [ ] Installed version marked.
  - [ ] Partial list stated.
- **Test plan:** unit (order and paging), visual check of the section.
- **Sources:** our design.
- **Baseline:** `[ ]` no version history for readers.
- **Arabic and RTL:** The list mirrors; version numbers stay ASCII.

### MKT-4002 Being told about a new version

- **Parent / sub-features:** child of MKT-4000, children MKT-4002.1 (notice), MKT-4002.2 (content), MKT-4002.3 (limits)
- **What it does:** Tells a user that an installed item has a new version, without a notification campaign.
- **Rules and edge cases:**
  - 1. A new version of an installed item is shown as an update row in the marketplace's installed section, with the note in one line.
  - 2. No push notification, email or badge is sent for a new version.
  - 3. The update row states the new version and the installed one.
  - 4. A user can dismiss an update row for that version, and it returns only for the next version.
  - 5. A dismissed update never hides the version from the item's change history.
  - 6. An update for an item that has not been opened in 90 days appears in the same row, with no different treatment.
  - 7. A test asserts no notification is created for a new version.
- **Data:** update rows.
- **API and events:** none.
- **UI:** an update row in the installed section.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-4001.
- **Acceptance:**
  - [ ] Update row with the note.
  - [ ] No push, email or badge.
  - [ ] Dismissible per version.
  - [ ] Dismissal keeps history intact.
- **Test plan:** unit (no notification), integration (dismiss then next version).
- **Sources:** our design.
- **Baseline:** `[ ]` no update notice.
- **Arabic and RTL:** The row mirrors; the note follows its own language.

### MKT-4003 A change note that affects the user's data

- **Parent / sub-features:** child of MKT-4000, children MKT-4003.1 (flag), MKT-4003.2 (reading), MKT-4003.3 (limits)
- **What it does:** Makes a version that changes what an item reads stand out, since that is the change a reader most needs to see.
- **Rules and edge cases:**
  - 1. A version that adds a declared data kind carries a marker in the change history and in the update row.
  - 2. The marker says which kind was added, in the same words as the install sheet (MKT-3000).
  - 3. A version that removes a declared kind carries a marker too, since it changes what the item can do.
  - 4. A version that adds a kind cannot be published without the marker, and the submission form sets it from the declared kinds rather than asking.
  - 5. The update row for such a version is not dismissible until it has been seen once, unlike an ordinary update (MKT-4002 rule 4).
  - 6. No copy describes such a version as safer or improved.
  - 7. A test asserts a kind change sets the marker automatically.
- **Data:** kind change flag per version.
- **API and events:** none.
- **UI:** a marker in the history and update row.
- **Repo placement:** publisher console, marketplace pages.
- **Dependencies:** MKT-4000, MKT-3000.
- **Acceptance:**
  - [ ] Marker on kind additions and removals.
  - [ ] Kind named in the install sheet's words.
  - [ ] Set automatically from declarations.
  - [ ] Not dismissible until seen once.
- **Test plan:** unit (flag derivation), integration (update row behaviour).
- **Sources:** our design.
- **Baseline:** `[ ]` no kind change marker.
- **Arabic and RTL:** The marker is translated; kind names match the install sheet's translation.

### MKT-4004 Change notes for the marketplace itself

- **Parent / sub-features:** child of MKT-4000, children MKT-4004.1 (page), MKT-4004.2 (content), MKT-4004.3 (limits)
- **What it does:** Keeps a short public log of changes to the marketplace's own rules and pages, so a reader can see when something moved.
- **Rules and edge cases:**
  - 1. The log records: rule additions and changes with their dates, page additions and the removal of any feature.
  - 2. Each entry is one line with a date, and entries are newest first.
  - 3. The log is not a product changelog and never describes app features outside the marketplace.
  - 4. A rule change appears here on the same day it takes effect for new submissions (MKT-3803 rule 1).
  - 5. The log keeps 12 months of entries and drops older ones.
  - 6. No entry is edited after publication, and a correction is a new entry naming the correction.
  - 7. A test asserts every rule change date appears in the log.
- **Data:** marketplace change log.
- **API and events:** none.
- **UI:** a change log page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-4000, MKT-3803.
- **Acceptance:**
  - [ ] Rules, pages and removals recorded.
  - [ ] One line per entry with a date.
  - [ ] 12 month window.
  - [ ] Never edited, corrections as new entries.
- **Test plan:** unit (rule date parity), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace change log.
- **Arabic and RTL:** Entries are written per language; dates use locale formats.

### MKT-4005 What release notes do not promise

- **Parent / sub-features:** child of MKT-4000, children MKT-4005.1 (no guarantee), MKT-4005.2 (wording), MKT-4005.3 (limits)
- **What it does:** Keeps change notes from reading as a promise that the change works or that the item is now better.
- **Rules and edge cases:**
  - 1. No copy says an update fixes everything, is stable, or is recommended.
  - 2. No copy calls a version final, complete or production ready.
  - 3. The item page states that a note describes what the author changed, in one line.
  - 4. No copy promises that an update preserves the user's settings, though the product does keep them where it can.
  - 5. No copy promises a schedule of updates or a support period.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no change note string in our own copy uses the words stable, final or recommended.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line above the change history.
- **Repo placement:** strings.
- **Dependencies:** MKT-4000.
- **Acceptance:**
  - [ ] No stability or recommendation claim.
  - [ ] Author's change described, stated.
  - [ ] No settings preservation promise.
  - [ ] No update schedule promise.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
