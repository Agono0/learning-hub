# 07.64 Design marketplace: an item's last update and version

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page code. Everything below is our design unless a Sources line says otherwise. Applying an update is MKT-3600s and the item lifecycle is MKT-4400s; this covers what a reader is told about an item's version.

### MKT-6400 What the item page states about its version

- **Parent / sub-features:** child of MKT-4400, children MKT-6400.1 (fields), MKT-6400.2 (dates), MKT-6400.3 (limits)
- **What it does:** Tells a reader how old an item is and what version they would install, since a stale item behaves differently.
- **Rules and edge cases:**
  - 1. The page states the version number and the date that version was published.
  - 2. The version is the publisher's own number, shown as typed, with no interpretation of what a higher number means.
  - 3. The page states the date the item first became available and the date of the last published version, labelled so the two cannot be confused.
  - 4. A date is shown as a full date, never as a relative time like three weeks ago.
  - 5. The page never shows a change log summary, a list of fixes or a what's new section.
  - 6. A test asserts both dates are labelled and that a full date is shown.
  - 7. A test asserts no change log text is rendered.
- **Data:** version, dates.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-4400.
- **Acceptance:**
  - [ ] Version and published date.
  - [ ] First available and last update labelled.
  - [ ] Full dates only.
  - [ ] No change log.
- **Test plan:** unit (field labels), integration (item page).
- **Sources:** our design.
- **Baseline:** `[ ]` no version display rule.
- **Arabic and RTL:** Dates use locale digits and the reader's format.

### MKT-6401 When the version on the page is newer than the installed one

- **Parent / sub-features:** child of MKT-6400, children MKT-6401.1 (state), MKT-6401.2 (choice), MKT-6401.3 (limits)
- **What it does:** Keeps a reader from installing something different from what they were reading about without knowing.
- **Rules and edge cases:**
  - 1. Where the page shows a newer version than the one installed, the page states both versions.
  - 2. Installing from that page installs the newer version, and the page states that before the install, not after.
  - 3. The reader can keep the installed version and the page offers no automatic update from here (MKT-3600 covers updates).
  - 4. The page never says an item was updated for the reader, since the reader may not have updated it.
  - 5. A test asserts both versions are shown before an install and that nothing updates automatically.
  - 6. A test asserts no personal update claim.
  - 7. A test asserts the page installs the version it states.
- **Data:** installed version, listed version.
- **API and events:** none.
- **UI:** the version line and the install control.
- **Repo placement:** item page.
- **Dependencies:** MKT-6400.
- **Acceptance:**
  - [ ] Both versions shown.
  - [ ] Newer version stated before install.
  - [ ] No automatic update.
  - [ ] Installed version kept if chosen.
- **Test plan:** unit (version compare), integration (install from a newer page).
- **Sources:** our design.
- **Baseline:** `[ ]` no version mismatch rule.
- **Arabic and RTL:** Version numbers stay left to right.

### MKT-6402 A version number the app cannot compare

- **Parent / sub-features:** child of MKT-6400, children MKT-6402.1 (unparsed), MKT-6402.2 (order), MKT-6402.3 (limits)
- **What it does:** Handles a publisher's version string that does not sort, since a version is free text here.
- **Rules and edge cases:**
  - 1. Where a version cannot be compared with another, the app treats the newest published version as the current one by publish date, not by the string.
  - 2. The page states the version as typed and never rewrites it into a form the app prefers.
  - 3. The app never claims which of two items has the higher version.
  - 4. A version string longer than the field's limit is refused at publish with the limit stated (MKT-4501 covers size limits).
  - 5. The app never compares a version against the app's own version except for the minimum app version field (MKT-5903).
  - 6. A test asserts the newest by date is treated as current.
  - 7. A test asserts the string is shown as typed.
- **Data:** version string, publish date.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-6400.
- **Acceptance:**
  - [ ] Current by publish date.
  - [ ] Shown as typed.
  - [ ] No cross item version claim.
  - [ ] Length limited at publish.
- **Test plan:** unit (comparison fallback), integration (odd version string).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an odd version string.
- **Arabic and RTL:** Version strings stay left to right.

### MKT-6403 What a publisher is told about dates

- **Parent / sub-features:** child of MKT-6400, children MKT-6403.1 (shown), MKT-6403.2 (no promise), MKT-6403.3 (limits)
- **What it does:** Keeps a publisher from expecting a date to be hidden or moved, since dates are public here.
- **Rules and edge cases:**
  - 1. The publisher's editor states that the publish date and the last update date are shown to readers.
  - 2. A publisher cannot hide a date, backdate an item or choose the date shown.
  - 3. An update changes the last update date and never the first available date.
  - 4. The terms state that dates are public, in one line.
  - 5. No copy tells a publisher that updating an item improves its position, since order never uses dates except the newest order (MKT-5402 rule 1).
  - 6. A test asserts a date cannot be set by a publisher and that an update leaves the first date alone.
  - 7. A test asserts no ranking advice string exists.
- **Data:** dates.
- **API and events:** none.
- **UI:** the item editor.
- **Repo placement:** publisher view.
- **Dependencies:** MKT-6400.
- **Acceptance:**
  - [ ] Dates stated as public.
  - [ ] Cannot hide or backdate.
  - [ ] Update changes one date only.
  - [ ] No ranking advice.
- **Test plan:** unit (date fields), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher side rule.
- **Arabic and RTL:** The line is translated.

### MKT-6404 What version display does not promise

- **Parent / sub-features:** child of MKT-6400, children MKT-6404.1 (no freshness), MKT-6404.2 (wording), MKT-6404.3 (limits)
- **What it does:** Keeps a recent date from being read as a sign of quality or of support.
- **Rules and edge cases:**
  - 1. No copy says a recently updated item is better, maintained, supported or current.
  - 2. No copy says an old date means an item is abandoned.
  - 3. There is no badge for a recent update and no marker for an item that has not been updated in a while.
  - 4. The page never compares two items' dates.
  - 5. The help states that the dates show when a version was published and nothing more, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no freshness badge or maintenance claim exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6400.
- **Acceptance:**
  - [ ] No freshness claim.
  - [ ] No abandonment claim.
  - [ ] No badge.
  - [ ] Dates mean publish time, stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
