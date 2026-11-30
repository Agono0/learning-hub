# 05.87 State and error detail for synthesis suggestions, insight cards, computation budgets and exporting insights

Per state and per error detail that deepens KNW-207, KNW-208, KNW-209 and KNW-210. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/capacities-inventory-02-linking-graph-dates.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-207 to 210 give the main rules; candidate filters, card dismissal, cache invalidation and large exports are not written out.

### KNW-1030 [ ] Synthesis candidate rules

- **Parent / sub-features:** deepens KNW-207. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pair is suggested only across different clusters or top level folders, per KNW-207 rule 1.
- **Rules and edge cases:**
  1. A pair is suggested only across different clusters or top level folders, per KNW-207 rule 1.
  2. Each suggestion states shared neighbours and connecting link types, never a score alone, per rule 2.
  3. A pair that already links in either direction is excluded, per rule 6.
  4. The list is capped at 10 with the true count, per rule 5.
  5. Order is by shared neighbours then page recency.
  6. A page the viewer cannot read never appears in a pair.
  7. A workspace with one cluster and one folder shows an empty state saying no cross domain pairs exist.
  8. The surface says in one line that a suggestion is structural and may be wrong, per rule 7.
- **Data:** none new.
- **API and events:** GET synthesis suggestions.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-207
- **Acceptance:**
  - [ ] Cross domain only.
  - [ ] Existing link excluded.
  - [ ] Caveat line shown.
- **Test plan:** candidate tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1031 [ ] Accept and dismiss

- **Parent / sub-features:** deepens KNW-207. Children .1 rules, .2 states, .3 errors.
- **What it does:** Accept creates a related link with an editable context line, per KNW-207 rule 3.
- **Rules and edge cases:**
  1. Accept creates a related link with an editable context line, per KNW-207 rule 3.
  2. Nothing is applied automatically.
  3. Accept is one undo step.
  4. Accept with an empty context line is allowed and stores no text.
  5. Dismiss is stored per pair with the date, per rule 4.
  6. A dismissed pair is not suggested for 90 days, a labeled proposal.
  7. After 90 days the pair may return once.
  8. Dismiss and accept need edit access on the source page.
- **Data:** none new.
- **API and events:** POST accept and dismiss.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-207
- **Acceptance:**
  - [ ] Accept editable.
  - [ ] Dismiss 90 days.
  - [ ] Undo one step.
- **Test plan:** accept and dismiss tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1032 [ ] Card types and surfaces

- **Parent / sub-features:** deepens KNW-208. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each card is computed from an existing report and links to it, per KNW-208 rule 1.
- **Rules and edge cases:**
  1. Each card is computed from an existing report and links to it, per KNW-208 rule 1.
  2. A card shows in the graph sidebar or the page information panel, never as a modal or toast, per rule 2.
  3. A card states the number behind it, per rule 6.
  4. A card is never shown for a page the viewer cannot read, per rule 5.
  5. A workspace under 10 pages shows no cards.
  6. The cards list in the information panel is ordered by report then page.
  7. A card whose report fails is hidden and the failure shows in the report.
  8. Card text is translated and numbers use locale digits.
- **Data:** none new.
- **API and events:** GET insight cards.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-208
- **Acceptance:**
  - [ ] Number shown.
  - [ ] No modal.
  - [ ] Under 10 pages none.
- **Test plan:** card tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1033 [ ] Dismiss, quiet mode and stale

- **Parent / sub-features:** deepens KNW-208. Children .1 rules, .2 states, .3 errors.
- **What it does:** A card has one action and one dismiss, per KNW-208 rule 3.
- **Rules and edge cases:**
  1. A card has one action and one dismiss, per KNW-208 rule 3.
  2. A dismissed card type stays quiet for that page or workspace for 30 days.
  3. The 30 days is a labeled proposal.
  4. Quiet mode turns all cards off with one setting and keeps reports available, per rule 4.
  5. Quiet mode is stored per person.
  6. Cards recompute with the reports and carry the stale marker, per rule 7.
  7. A stale card shows its timestamp in the footer.
  8. Turning quiet mode off shows cards on the next recompute, not at once.
- **Data:** none new.
- **API and events:** PATCH insight settings.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-208
- **Acceptance:**
  - [ ] Dismiss quiets.
  - [ ] Quiet mode off cards.
  - [ ] Stale footer.
- **Test plan:** dismiss and quiet tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1034 [ ] Budgets and cancel

- **Parent / sub-features:** deepens KNW-209. Children .1 rules, .2 states, .3 errors.
- **What it does:** Budgets are 200 ms for metrics and paths under 5,000 edges and 2 seconds for communities and bridges, per KNW-209 rule 1.
- **Rules and edge cases:**
  1. Budgets are 200 ms for metrics and paths under 5,000 edges and 2 seconds for communities and bridges, per KNW-209 rule 1.
  2. These are labeled proposals.
  3. Each result carries its measured time.
  4. A computation over budget shows a slow state with cancel, per rule 2.
  5. A cancelled computation keeps the previous cached result with its timestamp.
  6. A failure shows the reason and a retry, never an empty list, per rule 6.
  7. A second request for the same scope while one runs joins it.
  8. Slow state text is translated.
- **Data:** none new.
- **API and events:** POST compute insight.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-209
- **Acceptance:**
  - [ ] Slow state cancel.
  - [ ] Failure shows reason.
  - [ ] Measured time shown.
- **Test plan:** budget and cancel tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1035 [ ] Cache, offline and caps

- **Parent / sub-features:** deepens KNW-209. Children .1 rules, .2 states, .3 errors.
- **What it does:** The cache key includes the graph version, per KNW-209 rule 3.
- **Rules and edge cases:**
  1. The cache key includes the graph version, per KNW-209 rule 3.
  2. An index write invalidates every derived result.
  3. Results are stored per workspace with computed_at, per rule 4.
  4. A result older than the graph version is marked stale, not hidden.
  5. Offline, metrics and paths run on the local graph, per rule 5.
  6. Offline, communities and bridges show the last cached result with a not current line.
  7. A graph over the node cap refuses heavy computations with the cap and node count, per rule 7.
  8. The refusal offers metrics only.
- **Data:** none new.
- **API and events:** none; cache read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-209
- **Acceptance:**
  - [ ] Version invalidates.
  - [ ] Offline cached shown.
  - [ ] Cap refuses.
- **Test plan:** cache and offline tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1036 [ ] Export header, formats and escaping

- **Parent / sub-features:** deepens KNW-210. Children .1 rules, .2 states, .3 errors.
- **What it does:** The export header states scope, graph version and computed time, per KNW-210 rule 1.
- **Rules and edge cases:**
  1. The export header states scope, graph version and computed time, per KNW-210 rule 1.
  2. A path export lists steps in order with link types, per rule 2.
  3. A cluster export lists clusters with pages and label.
  4. CSV quotes values with a comma, quote or newline, per rule 3.
  5. A title starting with a formula character is escaped.
  6. A title with Arabic text keeps its direction and encoding as UTF-8.
  7. The Markdown report is created in a chosen folder with a table per section, per rule 4.
  8. Every page named in the report is linked.
- **Data:** none new.
- **API and events:** POST export insight.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-210
- **Acceptance:**
  - [ ] Header present.
  - [ ] Formula escaped.
  - [ ] Pages linked.
- **Test plan:** export format tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1037 [ ] Large exports, scope and stale

- **Parent / sub-features:** deepens KNW-210. Children .1 rules, .2 states, .3 errors.
- **What it does:** An export over 5,000 rows asks for confirmation with the count, per KNW-210 rule 5.
- **Rules and edge cases:**
  1. An export over 5,000 rows asks for confirmation with the count, per KNW-210 rule 5.
  2. The file streams and a cancel leaves no partial file.
  3. The export never includes unreadable pages and the header says scoped, per rule 6.
  4. A stale result is exported with its marker and timestamp, per rule 7.
  5. An export never refreshes a stale result.
  6. A failed export shows the reason and keeps no file.
  7. The Markdown report target folder needs edit access.
  8. Choosing a folder without access is refused before the export starts.
- **Data:** none new.
- **API and events:** POST export insight.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-210
- **Acceptance:**
  - [ ] Confirm over 5,000.
  - [ ] Cancel leaves none.
  - [ ] Stale not refreshed.
- **Test plan:** large export tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
