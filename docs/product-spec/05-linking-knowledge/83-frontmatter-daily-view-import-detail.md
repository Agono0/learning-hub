# 05.83 State and error detail for frontmatter, daily notes, page views and vault import

Per state and per error detail that deepens KNW-031, KNW-032, KNW-033 and KNW-051. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-06-properties.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-031, 032, 033 and 051 give the main rules; parse failure, day boundary, hidden count and import state edges are not written out.

### KNW-990 [ ] Frontmatter parse and keys

- **Parent / sub-features:** deepens KNW-031. Children .1 rules, .2 states, .3 errors.
- **What it does:** Frontmatter round trips supported property types and an unsupported key is kept as a text property under its original name, per KNW-031 rule 1.
- **Rules and edge cases:**
  1. Frontmatter round trips supported property types and an unsupported key is kept as a text property under its original name, per KNW-031 rule 1.
  2. A block that fails to parse is kept verbatim as a code block at the top with a warning, per rule 5.
  3. Duplicate keys keep the last value with a warning naming the key, per rule 6.
  4. The warning gives the line number of the parse error.
  5. A key with an empty value is kept as an empty property.
  6. A very large block over 64 KB is kept verbatim with a warning as a proposal.
  7. Saving never rewrites key order.
  8. A round trip of an unchanged page changes no bytes.
- **Data:** none new.
- **API and events:** page import and export.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/frontmatter.ts` (new).
- **Dependencies:** KNW-031
- **Acceptance:**
  - [ ] Parse failure kept verbatim.
  - [ ] Last duplicate wins.
  - [ ] No byte change on round trip.
- **Test plan:** frontmatter tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-991 [ ] Aliases, tags, css and dates

- **Parent / sub-features:** deepens KNW-031. Children .1 rules, .2 states, .3 errors.
- **What it does:** aliases is a YAML list feeding the alias index and appears in pickers and unlinked mention search, per KNW-031 rule 2.
- **Rules and edge cases:**
  1. aliases is a YAML list feeding the alias index and appears in pickers and unlinked mention search, per KNW-031 rule 2.
  2. tags accepts a list or a space separated string and both give the same set, per rule 3.
  3. cssclasses is preserved with no styling effect and the import report says so, per rule 4.
  4. Dates read in ISO and locale form and an ambiguous value such as 03/04 is read day first with a warning, per rule 7.
  5. An alias equal to an existing page title warns.
  6. A tag with a leading hash is stored without it.
  7. A date that cannot be read stays as text with a warning.
  8. The report counts warnings by kind.
- **Data:** none new.
- **API and events:** page import and export.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/frontmatter-fields.ts` (new).
- **Dependencies:** KNW-031
- **Acceptance:**
  - [ ] Day first with warning.
  - [ ] Both tag forms equal.
  - [ ] cssclasses reported.
- **Test plan:** field tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-992 [ ] Daily key and day boundary

- **Parent / sub-features:** deepens KNW-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** Creating today's note twice opens the same page keyed by date and collection, per KNW-032 rule 1.
- **Rules and edge cases:**
  1. Creating today's note twice opens the same page keyed by date and collection, per KNW-032 rule 1.
  2. The day boundary is a setting with default 04:00, per rule 2.
  3. A note for a past date uses that date's calendar day with the boundary rule, per rule 7.
  4. Changing the boundary never moves existing notes and the setting says so.
  5. A time zone change uses the stored zone of the note.
  6. The boundary accepts 00:00 to 06:00.
  7. A boundary change is applied from the next day.
  8. Two devices creating the same day offline produce one page after sync with the earlier kept.
- **Data:** none new.
- **API and events:** daily note endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/daily-key.ts` (new).
- **Dependencies:** KNW-032
- **Acceptance:**
  - [ ] Same page twice.
  - [ ] Boundary default 04:00.
  - [ ] Existing notes stay.
- **Test plan:** daily key tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-993 [ ] Weekly, monthly and carry over

- **Parent / sub-features:** deepens KNW-032. Children .1 rules, .2 states, .3 errors.
- **What it does:** A weekly page lists its days with first heading and link and regenerates on open, per KNW-032 rule 3.
- **Rules and edge cases:**
  1. A weekly page lists its days with first heading and link and regenerates on open, per KNW-032 rule 3.
  2. A monthly page aggregates notes written, tasks completed and review cards and links to weeks, per rule 4.
  3. The template can carry yesterday's unfinished to-dos under a carried over heading with a link to the original day, per rule 5.
  4. A day with no note shows empty in the picker and offers create from template, per rule 6.
  5. A carry over runs once per day.
  6. A carried item completed today marks the original done.
  7. A count source that fails shows a dash and not zero.
  8. Weekly and monthly rules are our own design and the page says so.
- **Data:** none new.
- **API and events:** daily note endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/periodic.ts` (new).
- **Dependencies:** KNW-032
- **Acceptance:**
  - [ ] Regenerated on open.
  - [ ] Carry over linked.
  - [ ] Failed count shows dash.
- **Test plan:** periodic tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-994 [ ] View scope and columns

- **Parent / sub-features:** deepens KNW-033. Children .1 rules, .2 states, .3 errors.
- **What it does:** Saving a view creates a linked view and not a copy, per KNW-033 rule 1.
- **Rules and edge cases:**
  1. Saving a view creates a linked view and not a copy, per KNW-033 rule 1.
  2. The scope selector offers all pages, subtree, tag and saved search and the header states the scope, per rule 2.
  3. Columns come from properties in scope ordered by frequency and a user can pin an order, per rule 4.
  4. A scope that no longer exists shows the view with a scope missing state and the choice of a new scope.
  5. A pinned column with no data stays visible.
  6. A deleted property leaves the column with a removed label.
  7. A scope change keeps sorting when the column exists.
  8. The scope is part of the saved view.
- **Data:** none new.
- **API and events:** view endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/page-view-scope.ts` (new).
- **Dependencies:** KNW-033
- **Acceptance:**
  - [ ] Linked not copied.
  - [ ] Scope stated.
  - [ ] Missing scope state.
- **Test plan:** scope tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-995 [ ] Cells, paging and access

- **Parent / sub-features:** deepens KNW-033. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page with no value shows an empty cell distinct from an empty string shown as a quoted empty value in the tooltip, per KNW-033 rule 3.
- **Rules and edge cases:**
  1. A page with no value shows an empty cell distinct from an empty string shown as a quoted empty value in the tooltip, per KNW-033 rule 3.
  2. A view over 10,000 pages paginates at 50 rows with the total and sorts in the query engine, per rule 5.
  3. A page the viewer cannot read never appears and the count excludes it, per rule 6.
  4. A cell edit writes the page property through PGS-010 and the body is never editable, per rule 7.
  5. A cell edit that fails keeps the old value with the reason.
  6. A sort on a mixed type column sorts by type then value.
  7. A page count changes within one second of a page change.
  8. Totals never reveal hidden pages.
- **Data:** none new.
- **API and events:** view endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/page-view-rows.ts` (new).
- **Dependencies:** KNW-033
- **Acceptance:**
  - [ ] Empty distinct from empty string.
  - [ ] Hidden excluded from count.
  - [ ] Server side sort.
- **Test plan:** row tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-996 [ ] Import report and links

- **Parent / sub-features:** deepens KNW-051. Children .1 rules, .2 states, .3 errors.
- **What it does:** A fixture of 500 notes imports with a report grouped by unsupported syntax kind with counts, per KNW-051 rule 1.
- **Rules and edge cases:**
  1. A fixture of 500 notes imports with a report grouped by unsupported syntax kind with counts, per KNW-051 rule 1.
  2. Links resolve by path, then file name, then alias and an unresolved link becomes an unresolved link record, per rule 2.
  3. Daily notes map to the daily collection only when the file name matches the configured format, per rule 6.
  4. A name matching two files picks the nearest by path and lists the choice.
  5. A link to a missing attachment becomes an unresolved record.
  6. The report is downloadable.
  7. A link with a heading anchor resolves by heading text with a note.
  8. A re-import never duplicates pages with the same path.
- **Data:** none new.
- **API and events:** import endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/vault-links.ts` (new).
- **Dependencies:** KNW-051
- **Acceptance:**
  - [ ] Grouped report.
  - [ ] Resolution order.
  - [ ] No duplicate on re-import.
- **Test plan:** import link tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-997 [ ] Job, callouts, canvas and attachments

- **Parent / sub-features:** deepens KNW-051. Children .1 rules, .2 states, .3 errors.
- **What it does:** The import can be cancelled with no partial state because it runs as a chunked job, per KNW-051 rule 3.
- **Rules and edge cases:**
  1. The import can be cancelled with no partial state because it runs as a chunked job, per KNW-051 rule 3.
  2. Callouts keep type and title and an unknown type becomes a plain callout with the type in the title, per rule 4.
  3. A canvas file becomes a board through KNW-020 with the same report entries, per rule 5.
  4. Attachments import into assets referenced by id and a duplicate hash is stored once and reported, per rule 7.
  5. A failed chunk fails the whole job and reports which file.
  6. A file over the asset limit is skipped and listed.
  7. Progress shows files done of total.
  8. A cancelled job leaves no assets.
- **Data:** none new.
- **API and events:** import endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/vault-job.ts` (new).
- **Dependencies:** KNW-051
- **Acceptance:**
  - [ ] Cancel leaves nothing.
  - [ ] Dedup reported.
  - [ ] Canvas through KNW-020.
- **Test plan:** import job tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); `../research/obsidian-inventory-15-importer.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
