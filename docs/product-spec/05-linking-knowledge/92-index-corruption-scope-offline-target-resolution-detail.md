# 05.92 State and error detail for index corruption recovery, index scope and access, offline index and target resolution

**Status:** reachable - `packages/db/src/repos/search.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens KNW-244, KNW-245, KNW-246 and KNW-247. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-01-links.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-244 to 247 give the main rules; quarantine limits, hidden counts, local index reconnect and ambiguity are not written out.

### KNW-1080 [ ] Detection and quarantine

- **Parent / sub-features:** deepens KNW-244. Children .1 rules, .2 states, .3 errors.
- **What it does:** Detection covers a row pointing at a page id that never existed, a duplicate row for one occurrence, a count that disagrees with the row table and a failed foreign key, per KNW-244 rule 1.
- **Rules and edge cases:**
  1. Detection covers a row pointing at a page id that never existed, a duplicate row for one occurrence, a count that disagrees with the row table and a failed foreign key, per KNW-244 rule 1.
  2. A detected problem quarantines affected rows into link_index_quarantine, per rule 2.
  3. Only the affected pages rebuild.
  4. A quarantine row is kept for 30 days and never serves a result, per rule 5.
  5. A quarantine table is a new table and its migration number is assigned at implementation.
  6. A row with several problems is quarantined once with all reasons.
  7. Detection runs on read of a report and on a daily check, a labeled proposal.
  8. A detection that finds nothing writes nothing.
- **Data:** none new.
- **API and events:** none; index repair.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-244
- **Acceptance:**
  - [ ] Four problems detected.
  - [ ] Quarantine 30 days.
  - [ ] Only affected pages rebuild.
- **Test plan:** corruption detection tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1081 [ ] Recovery limits and messages

- **Parent / sub-features:** deepens KNW-244. Children .1 rules, .2 states, .3 errors.
- **What it does:** The rebuild of affected pages runs before the next report read and the report says how many pages were rebuilt, per KNW-244 rule 3.
- **Rules and edge cases:**
  1. The rebuild of affected pages runs before the next report read and the report says how many pages were rebuilt, per KNW-244 rule 3.
  2. Recovery writes only index rows and diagnostics says content was not modified, per rule 4.
  3. Three corruptions in 24 hours stop automatic rebuilds and ask for a manual rebuild with diagnostics, per rule 6.
  4. The manual request names the counts and the last three reasons.
  5. The person sees one line in the panel with retry and a diagnostics link and no stack trace, per rule 7.
  6. Retry after the stop runs one manual rebuild only.
  7. A recovery that fails leaves quarantined rows in place.
  8. The counter resets after 24 hours without corruption.
- **Data:** none new.
- **API and events:** POST rebuild affected pages.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-244
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Loop stops at three.
  - [ ] One line shown.
- **Test plan:** recovery limit tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1082 [ ] Workspace scope and read time access

- **Parent / sub-features:** deepens KNW-245. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every index row carries its workspace id and every query filters on it, per KNW-245 rule 1.
- **Rules and edge cases:**
  1. Every index row carries its workspace id and every query filters on it, per KNW-245 rule 1.
  2. A cross workspace search joins two separate result sets.
  3. Access is applied at read time, per rule 2.
  4. A permission change takes effect on the next read with no rebuild.
  5. A workspace the viewer is not a member of is never indexed for them, per rule 6.
  6. A request for it returns denied, not empty.
  7. A query without a workspace id is refused by the repo layer.
  8. Result sets from two workspaces are labeled by workspace name.
- **Data:** none new.
- **API and events:** GET index queries.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** KNW-245
- **Acceptance:**
  - [ ] Workspace filter.
  - [ ] Read time access.
  - [ ] Denied not empty.
- **Test plan:** scope tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1083 [ ] Hidden pages and cache

- **Parent / sub-features:** deepens KNW-245. Children .1 rules, .2 states, .3 errors.
- **What it does:** A shared page backlink count excludes sources the viewer cannot read and says it is limited, per KNW-245 rule 3.
- **Rules and edge cases:**
  1. A shared page backlink count excludes sources the viewer cannot read and says it is limited, per KNW-245 rule 3.
  2. A hidden count is reported as N visible with a note that more exist, per rule 4.
  3. The number of hidden ones is never shown.
  4. An unresolved link to an unreadable existing page shows as unresolved for that viewer, per rule 5.
  5. The repair report says the target may exist elsewhere.
  6. A permission change invalidates cached report rows for affected viewers within one read, per rule 7.
  7. A cached count never includes a now hidden page.
  8. A viewer with zero visible sources sees none visible, not zero backlinks.
- **Data:** none new.
- **API and events:** GET backlinks.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** KNW-245
- **Acceptance:**
  - [ ] N visible note.
  - [ ] Hidden number never shown.
  - [ ] Cache invalidated.
- **Test plan:** hidden page tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1084 [ ] Local index and pending rows

- **Parent / sub-features:** deepens KNW-246. Children .1 rules, .2 states, .3 errors.
- **What it does:** The local index covers only pages on the device and an offline report states indexed and not available counts, per KNW-246 rule 1.
- **Rules and edge cases:**
  1. The local index covers only pages on the device and an offline report states indexed and not available counts, per KNW-246 rule 1.
  2. A link added offline is indexed locally at once and marked pending sync, per rule 2.
  3. Offline counts are labeled local, per rule 7.
  4. A local only workspace never sends its index to a server, per rule 5.
  5. Its diagnostics says the index is local only.
  6. A pending row shows in the local backlink list with a marker.
  7. A pending row that fails sync shows an error marker.
  8. Switching a workspace from local only to synced rebuilds the server index from content.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` local index (new).
- **Dependencies:** KNW-246
- **Acceptance:**
  - [ ] Pending marked.
  - [ ] Local label.
  - [ ] Local only never sent.
- **Test plan:** local index tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1085 [ ] Reconnect, age and conflicts

- **Parent / sub-features:** deepens KNW-246. Children .1 rules, .2 states, .3 errors.
- **What it does:** On reconnect local rows for changed pages are replaced by server rows, not merged, per KNW-246 rule 3.
- **Rules and edge cases:**
  1. On reconnect local rows for changed pages are replaced by server rows, not merged, per KNW-246 rule 3.
  2. A divergence cannot double a link.
  3. A local index older than 7 days refreshes changed pages before the first report, per rule 4.
  4. The report says it refreshed.
  5. A local and server conflict for one occurrence resolves to the server row, per rule 6.
  6. The local row is recorded in diagnostics.
  7. A refresh that fails serves the old local index with a not current line.
  8. The 7 days is a labeled proposal.
- **Data:** none new.
- **API and events:** none; sync path.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` local index (new).
- **Dependencies:** KNW-246
- **Acceptance:**
  - [ ] Replace not merge.
  - [ ] Server wins.
  - [ ] Old index refreshed.
- **Test plan:** reconnect index tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1086 [ ] Resolution order and aliases

- **Parent / sub-features:** deepens KNW-247. Children .1 rules, .2 states, .3 errors.
- **What it does:** The resolution order is page id, block id, heading id, alias then exact title and the kind is stored in resolved_kind, per KNW-247 rule 1.
- **Rules and edge cases:**
  1. The resolution order is page id, block id, heading id, alias then exact title and the kind is stored in resolved_kind, per KNW-247 rule 1.
  2. An alias match records the alias used, per rule 2.
  3. Removing that alias makes the link unresolved and the repair report names it.
  4. A title match is exact after normalization and a partial match never resolves, per rule 3.
  5. A link with an explicit id never falls back to a title, per rule 7.
  6. A missing explicit target stays unresolved.
  7. Normalization for titles includes Arabic diacritics removal.
  8. A block id on another page still resolves and the page found is recorded, per rule 4.
- **Data:** none new.
- **API and events:** none; resolver.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-247
- **Acceptance:**
  - [ ] Order stored.
  - [ ] Partial never resolves.
  - [ ] Explicit id no fallback.
- **Test plan:** resolution order tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1087 [ ] Ambiguity and stored targets

- **Parent / sub-features:** deepens KNW-247. Children .1 rules, .2 states, .3 errors.
- **What it does:** Two pages with the same normalized title make a title link ambiguous, per KNW-247 rule 5.
- **Rules and edge cases:**
  1. Two pages with the same normalized title make a title link ambiguous, per KNW-247 rule 5.
  2. The index records it as ambiguous and the link shows both pages to choose from.
  3. Choosing one rewrites the link to its id.
  4. The index stores resolved page id and kind apart from the typed target, per rule 6.
  5. A rename does not re-parse the body.
  6. An ambiguous link in a page the viewer cannot fully read lists only readable pages.
  7. A page deleted from an ambiguous pair makes the link resolve on the next index update.
  8. An ambiguous link is counted in the repair report as its own row.
- **Data:** none new.
- **API and events:** none; resolver.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-247
- **Acceptance:**
  - [ ] Ambiguous recorded.
  - [ ] Choice rewrites to id.
  - [ ] Rename no re-parse.
- **Test plan:** ambiguity tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
