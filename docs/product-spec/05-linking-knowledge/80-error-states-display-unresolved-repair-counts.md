# 05.80 State and error detail for display text, unresolved links, link repair and body counts

Per state and per error detail that deepens KNW-185, KNW-186, KNW-187 and KNW-188. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-01-links.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-185 to 188 give the main rules; save validation, menu outcome, batch repair and count update states are not written out.

### KNW-960 [ ] Display text validation

- **Parent / sub-features:** deepens KNW-185. Children .1 rules, .2 states, .3 errors.
- **What it does:** Display text is stored in the link and shown as visible text with the target in the tooltip and accessible name, per KNW-185 rule 1.
- **Rules and edge cases:**
  1. Display text is stored in the link and shown as visible text with the target in the tooltip and accessible name, per KNW-185 rule 1.
  2. An empty display text falls back to the target title and whitespace only is refused at save, per rule 4.
  3. A text over 120 characters is kept in the body and cut in the panel row with the full text in the tooltip, per rule 5.
  4. A display text equal to another page's title makes no second link, per rule 7.
  5. The accessible name is the display text plus the target title, per rule 6.
  6. A refused save keeps the typed text and says why.
  7. Control characters are stripped on save.
  8. Display text is never used as a search key for the target.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/display-text.ts` (new).
- **Dependencies:** KNW-185
- **Acceptance:**
  - [ ] Whitespace refused.
  - [ ] Fallback to title.
  - [ ] Both names announced.
- **Test plan:** display text tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-961 [ ] Alias audit and target rename

- **Parent / sub-features:** deepens KNW-185. Children .1 rules, .2 states, .3 errors.
- **What it does:** A link through an alias stores the resolved page id and records the alias used, per KNW-185 rule 2.
- **Rules and edge cases:**
  1. A link through an alias stores the resolved page id and records the alias used, per KNW-185 rule 2.
  2. A later alias change shows on the link audit as a changed alias.
  3. A target rename never changes display text and the panel offers update display text, per rule 3.
  4. Update display text is one undo step.
  5. An alias removed from the target leaves the link resolved by id and marks the alias as retired.
  6. The audit lists the alias, date and actor.
  7. A link through an alias that two pages later claim is not re-resolved.
  8. Bulk update of display text asks for confirmation with the count.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/alias-audit.ts` (new).
- **Dependencies:** KNW-185
- **Acceptance:**
  - [ ] Alias recorded.
  - [ ] Display text kept on rename.
  - [ ] Bulk confirms.
- **Test plan:** alias tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-962 [ ] Unresolved link menu outcomes

- **Parent / sub-features:** deepens KNW-186. Children .1 rules, .2 states, .3 errors.
- **What it does:** An unresolved link has a distinct style and an underline pattern and not color alone, per KNW-186 rule 1.
- **Rules and edge cases:**
  1. An unresolved link has a distinct style and an underline pattern and not color alone, per KNW-186 rule 1.
  2. The menu offers create, choose existing and leave and names the typed text, per rule 2.
  3. Create uses the exact typed text as title and the link resolves at once, per rule 3.
  4. Choose existing rewrites the target in place keeping display text in one undo step, per rule 4.
  5. A near match by case or Arabic diacritics is offered first, per rule 5.
  6. A create refused by the page limit keeps the link unresolved with the reason.
  7. Leave closes the menu and changes nothing.
  8. The menu is keyboard reachable from the link.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/unresolved-menu.ts` (new).
- **Dependencies:** KNW-186
- **Acceptance:**
  - [ ] Not color alone.
  - [ ] Near match first.
  - [ ] Create resolves at once.
- **Test plan:** menu tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-963 [ ] Unresolved counts and graph

- **Parent / sub-features:** deepens KNW-186. Children .1 rules, .2 states, .3 errors.
- **What it does:** The per page unresolved count shows in the information panel and the workspace total in link health, per KNW-186 rule 6.
- **Rules and edge cases:**
  1. The per page unresolved count shows in the information panel and the workspace total in link health, per KNW-186 rule 6.
  2. An unresolved link is excluded from the graph and listed in its unresolved group, per rule 7.
  3. The count updates when a link resolves without reload.
  4. A page created elsewhere resolves matching links on the next read.
  5. Counts never include links in pages the user cannot read.
  6. Zero is shown as none in the panel.
  7. The count has an accessible name.
  8. A very large count shows the exact number with a thousands separator.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/unresolved-counts.ts` (new).
- **Dependencies:** KNW-186
- **Acceptance:**
  - [ ] Excluded from graph.
  - [ ] Updates without reload.
  - [ ] Access limited.
- **Test plan:** count tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-964 [ ] Move, merge and split states

- **Parent / sub-features:** deepens KNW-187. Children .1 rules, .2 states, .3 errors.
- **What it does:** A rename or move rewrites no body text because links store ids, per KNW-187 rule 1.
- **Rules and edge cases:**
  1. A rename or move rewrites no body text because links store ids, per KNW-187 rule 1.
  2. A merge rewrites links to the surviving page and the report counts them, per rule 2.
  3. A split keeps block links working and rewrites page links with a note, per rule 3.
  4. A merge that would create a self link turns it into plain text with a note.
  5. A merge is refused when it would cross an access boundary and says which.
  6. A merge is one undo step including the rewritten links.
  7. The report lists pages touched.
  8. A split with no blocks moved changes no links.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/move-merge.ts` (new).
- **Dependencies:** KNW-187
- **Acceptance:**
  - [ ] No body rewrite on move.
  - [ ] Counts reported.
  - [ ] Self link becomes text.
- **Test plan:** merge tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-965 [ ] Repair report and batch

- **Parent / sub-features:** deepens KNW-187. Children .1 rules, .2 states, .3 errors.
- **What it does:** A purged target makes the link unresolved and lists deleted title and date, per KNW-187 rule 4.
- **Rules and edge cases:**
  1. A purged target makes the link unresolved and lists deleted title and date, per KNW-187 rule 4.
  2. The report groups by cause and offers retarget, remove or create per row, per rule 5.
  3. A repair is one undo step per row and one per batch and a batch reports applied, skipped and failed, per rule 6.
  4. A duplicate id in an import is an error and the import is refused, per rule 7.
  5. A batch repair over 500 rows asks for confirmation as a labeled proposal.
  6. A failed row never stops the batch.
  7. The report can be exported as CSV by the export rules.
  8. A repaired row leaves the report on the next read.
- **Data:** none new.
- **API and events:** repair endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/repair-batch.ts` (new).
- **Dependencies:** KNW-187
- **Acceptance:**
  - [ ] Grouped by cause.
  - [ ] Batch counts reported.
  - [ ] Duplicate id refuses import.
- **Test plan:** repair tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-966 [ ] Count display settings

- **Parent / sub-features:** deepens KNW-188. Children .1 rules, .2 states, .3 errors.
- **What it does:** The count is a link icon plus a number with an accessible name such as 12 backlinks and opens the panel on click and Enter, per KNW-188 rule 1.
- **Rules and edge cases:**
  1. The count is a link icon plus a number with an accessible name such as 12 backlinks and opens the panel on click and Enter, per KNW-188 rule 1.
  2. Counts show only when the page display setting is on and the default is off, per rule 2.
  3. A count of zero is not shown, per rule 3.
  4. Reading mode hides counts unless the setting says otherwise and the toggle states which, per rule 4.
  5. The setting is per page with a workspace default.
  6. A changed setting applies without reload.
  7. The count has a stable position in both directions.
  8. The setting names what it shows.
- **Data:** none new.
- **API and events:** page display endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/count-setting.ts` (new).
- **Dependencies:** KNW-188
- **Acceptance:**
  - [ ] Default off.
  - [ ] Zero hidden.
  - [ ] Reading mode stated.
- **Test plan:** count setting tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-967 [ ] Block counts and update timing

- **Parent / sub-features:** deepens KNW-188. Children .1 rules, .2 states, .3 errors.
- **What it does:** A block count appears in the block menu and never in the margin, per KNW-188 rule 5.
- **Rules and edge cases:**
  1. A block count appears in the block menu and never in the margin, per KNW-188 rule 5.
  2. The count excludes unresolved links and states the resolved number and the panel shows both when they differ, per rule 6.
  3. A count updates within one second of a link change and is announced only when the panel is open, per rule 7.
  4. A failed count read shows the last value with a stale marker.
  5. Counts are computed from visible links only.
  6. Two quick changes coalesce to one update.
  7. The block menu count has an accessible name.
  8. Counts survive offline from the local copy.
- **Data:** none new.
- **API and events:** count endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/block-counts.ts` (new).
- **Dependencies:** KNW-188
- **Acceptance:**
  - [ ] Never in margin.
  - [ ] Both numbers in panel.
  - [ ] One second update.
- **Test plan:** block count tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
