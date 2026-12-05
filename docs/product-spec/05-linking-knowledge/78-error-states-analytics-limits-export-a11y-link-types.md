# 05.78 Error and state detail for analytics limits, analytics export, analytics accessibility and link types

Per state and per error detail that deepens KNW-167, KNW-168, KNW-169 and KNW-180. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-02-linking-graph-dates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-167, 168, 169 and 180 give the main rules; slow, cancel, escape and type change states are not written out.

### KNW-940 [ ] Compute budget states

- **Parent / sub-features:** deepens KNW-167. Children .1 rules, .2 states, .3 errors.
- **What it does:** Stats, health and suggestions run in a worker or after paint and the editor is interactive first, per KNW-167 rule 1.
- **Rules and edge cases:**
  1. Stats, health and suggestions run in a worker or after paint and the editor is interactive first, per KNW-167 rule 1.
  2. A computation past 2 seconds shows a slow state with cancel and a cancel keeps the previous report with its timestamp, per rule 3.
  3. A failure shows the reason and a retry and never an empty report, per rule 4.
  4. A vault under 2,000 pages computes on demand within a proposed 200 ms each, per rule 2.
  5. Above 2,000 pages the stats table is materialized on index write, per rule 2.
  6. A second request while one runs joins the first.
  7. Cancel never leaves a half written table.
  8. The panel shows loading, slow and failed states with text.
- **Data:** none new.
- **API and events:** report endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/compute-budget.ts` (new).
- **Dependencies:** KNW-167
- **Acceptance:**
  - [ ] Never empty on failure.
  - [ ] Cancel keeps old report.
  - [ ] Editor interactive first.
- **Test plan:** budget tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-941 [ ] Large vault and offline

- **Parent / sub-features:** deepens KNW-167. Children .1 rules, .2 states, .3 errors.
- **What it does:** Offline panels show the last report with its timestamp and a not current line and write fixes queue or are absent with the reason, per KNW-167 rule 5.
- **Rules and edge cases:**
  1. Offline panels show the last report with its timestamp and a not current line and write fixes queue or are absent with the reason, per KNW-167 rule 5.
  2. The mention detector caps work at 2,000 changed pages per index write and the panel says when detection is behind, per rule 6.
  3. The similarity index memory is capped and drops least recently used bodies first with a stated default setting, per rule 7.
  4. A vault over 50,000 pages shows a notice that reports are sampled by recency.
  5. Coming online refreshes once.
  6. A deferred page set is processed in write order.
  7. The memory cap default is a labeled proposal of 128 MB.
  8. Dropping an index entry never changes the visible report.
- **Data:** none new.
- **API and events:** report endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/large-vault.ts` (new).
- **Dependencies:** KNW-167
- **Acceptance:**
  - [ ] Detection behind shown.
  - [ ] LRU drop.
  - [ ] Offline not current line.
- **Test plan:** large vault tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-942 [ ] CSV export rules

- **Parent / sub-features:** deepens KNW-168. Children .1 rules, .2 states, .3 errors.
- **What it does:** Columns are fixed and named in the first row and values with commas, quotes or newlines are quoted, per KNW-168 rule 1.
- **Rules and edge cases:**
  1. Columns are fixed and named in the first row and values with commas, quotes or newlines are quoted, per KNW-168 rule 1.
  2. A title starting with a formula character is escaped and the escape is visible, per rule 5.
  3. The export states its scope and access limits in a header row and the file name, per rule 3.
  4. An export over 10,000 rows asks for confirmation with the count and streams, per rule 4.
  5. A cancelled export leaves no partial file, per rule 4.
  6. The file is UTF-8 with a byte order mark.
  7. Line endings are CRLF for CSV.
  8. The export carries no identifiers beyond visible display names, per rule 7.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/export-csv.ts` (new).
- **Dependencies:** KNW-168
- **Acceptance:**
  - [ ] Formula escaped visibly.
  - [ ] Over 10,000 confirms.
  - [ ] Cancel leaves no file.
- **Test plan:** csv tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-943 [ ] Markdown report export

- **Parent / sub-features:** deepens KNW-168. Children .1 rules, .2 states, .3 errors.
- **What it does:** The Markdown export creates a page in a chosen folder with a table and timestamp and links each row, per KNW-168 rule 2.
- **Rules and edge cases:**
  1. The Markdown export creates a page in a chosen folder with a table and timestamp and links each row, per KNW-168 rule 2.
  2. Mentions never include unreadable sources and the header says the count is access limited, per rule 6.
  3. A chosen folder the user cannot edit is refused with the reason.
  4. A page title collision gets a numeric suffix.
  5. A failure midway creates no page.
  6. A table over 1,000 rows splits into several pages with an index.
  7. The export page carries a generated marker.
  8. Regenerating makes a new page and never edits the old one.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/export-markdown.ts` (new).
- **Dependencies:** KNW-168
- **Acceptance:**
  - [ ] Links on rows.
  - [ ] Access limited header.
  - [ ] No partial page.
- **Test plan:** markdown export tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-944 [ ] Panel labels and announcements

- **Parent / sub-features:** deepens KNW-169. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each panel is a labelled region with a heading including its count, per KNW-169 rule 1.
- **Rules and edge cases:**
  1. Each panel is a labelled region with a heading including its count, per KNW-169 rule 1.
  2. A count change after a fix is announced once politely naming the group, per rule 2.
  3. Every row action is a button in the tab order and none is hover only, per rule 3.
  4. The suggestion list gives signal and score in the accessible description, per rule 4.
  5. A marked match uses a mark element with an accessible label, per rule 5.
  6. Loading and failed states are announced.
  7. Announcements are debounced to one per second.
  8. Counts use the user digit setting.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/a11y.ts` (new).
- **Dependencies:** KNW-169
- **Acceptance:**
  - [ ] Heading includes count.
  - [ ] Announce once.
  - [ ] No hover only action.
- **Test plan:** panel a11y tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-945 [ ] Groups, direction and numerals

- **Parent / sub-features:** deepens KNW-169. Children .1 rules, .2 states, .3 errors.
- **What it does:** Health groups are a list of lists with an expand button reporting state and collapse keeps the count in the heading, per KNW-169 rule 6.
- **Rules and edge cases:**
  1. Health groups are a list of lists with an expand button reporting state and collapse keeps the count in the heading, per KNW-169 rule 6.
  2. Arabic titles and snippets keep their direction inside a Latin panel and mixed sentences keep punctuation order, per rule 7.
  3. Percent and counts use Arabic-Indic digits when the user chose them.
  4. Bidi isolation wraps every title and snippet.
  5. A snippet cut at 160 characters never splits a combined letter.
  6. The expand button has a name including the group.
  7. Focus stays on the expand button after toggling.
  8. Tables keep header cells for each column.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/bidi.ts` (new).
- **Dependencies:** KNW-169
- **Acceptance:**
  - [ ] Collapse keeps count.
  - [ ] Mixed text keeps order.
  - [ ] Isolation on titles.
- **Test plan:** direction tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-946 [ ] Link type rules

- **Parent / sub-features:** deepens KNW-180. Children .1 rules, .2 states, .3 errors.
- **What it does:** The six types are the whole vocabulary and no seventh appears without a schema change, per KNW-180 rule 1.
- **Rules and edge cases:**
  1. The six types are the whole vocabulary and no seventh appears without a schema change, per KNW-180 rule 1.
  2. The default type is related, per rule 2.
  3. Changing a type is one action and one undo step, per rule 3.
  4. Supports names the source to target direction and the target shows the inverse label, per rule 4.
  5. The same pair may hold two links of different types shown with their types, per rule 7.
  6. An unknown stored type shows as related with a warning marker.
  7. A type change on a page the user cannot edit is refused with the reason.
  8. Type changes emit one event.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/types.ts` (new).
- **Dependencies:** KNW-180
- **Acceptance:**
  - [ ] Six types only.
  - [ ] Unknown shown as related.
  - [ ] Two links on a pair.
- **Test plan:** type tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-947 [ ] Type filter and prereq

- **Parent / sub-features:** deepens KNW-180. Children .1 rules, .2 states, .3 errors.
- **What it does:** A type filter selects several types and shows a count per type, per KNW-180 rule 6.
- **Rules and edge cases:**
  1. A type filter selects several types and shows a count per type, per KNW-180 rule 6.
  2. A prereq link is read by learning surfaces and excluded from the generic related count, per rule 5.
  3. Changing a link to or from prereq re-runs the cycle check and refuses a cycle with the chain.
  4. A filter that matches nothing shows an empty state with a reset.
  5. The filter state is per device.
  6. Counts update after a type change without reload.
  7. A prereq link to a non concept page is refused.
  8. Type labels are translated and also available as the stable key in exports.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/prereq-type.ts` (new).
- **Dependencies:** KNW-180
- **Acceptance:**
  - [ ] Prereq not counted as related.
  - [ ] Cycle refused.
  - [ ] Filter shows per type count.
- **Test plan:** filter tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
