# 05.53 Graph export

Export the graph as an image, data file or report. Graph view is 05.03; board export is 05.05.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No graph export is specified.

### KNW-660 [ ] Image export

- **Parent / sub-features:** parent KNW-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export is PNG or SVG of the current view.
- **Rules and edge cases:**
  1. Export is PNG or SVG of the current view.
  2. Scale options are 1x, 2x and 4x.
  3. Maximum size is 8000 pixels per side.
  4. Labels can be on or off.
  5. Background can be transparent for SVG and PNG.
  6. Only readable notes appear.
  7. Titles of private notes never appear.
  8. Export is rendered on the client.
- **Data:** none.
- **API and events:** none; client side.
- **UI:** export menu.
- **Repo placement:** `apps/web/src/components/knowledge/GraphExport.tsx` (new).
- **Dependencies:** graph view (05.03)
- **Acceptance:**
  - [ ] Over 8000 pixels is capped.
  - [ ] Private titles are absent.
  - [ ] Transparent works.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** SVG text keeps direction.

### KNW-661 [ ] Data export

- **Parent / sub-features:** parent KNW-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Data export is JSON, CSV or GraphML.
- **Rules and edge cases:**
  1. Data export is JSON, CSV or GraphML.
  2. Nodes carry id, title, type and tags.
  3. Edges carry source, target and kind.
  4. Only readable notes are included.
  5. Titles can be replaced with ids.
  6. Maximum 50000 nodes per file.
  7. Export is a job above 5000 nodes.
  8. Export is an audit event for private spaces.
- **Data:** none.
- **API and events:** `GET /api/graph/export?format=`.
- **UI:** format select.
- **Repo placement:** `packages/core/src/knowledge-graph/export.ts` (new).
- **Dependencies:** relation edges (05.40)
- **Acceptance:**
  - [ ] 50001 nodes are refused.
  - [ ] Ids-only works.
  - [ ] Private nodes are excluded.
- **Test plan:** format tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV has a byte order mark.

### KNW-662 [ ] Report export

- **Parent / sub-features:** parent KNW-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** A report lists counts of notes, links, orphans and hubs.
- **Rules and edge cases:**
  1. A report lists counts of notes, links, orphans and hubs.
  2. It lists the top 20 notes by links.
  3. It lists components with sizes.
  4. It is a markdown file.
  5. All numbers match the insights panel.
  6. Dates use the user calendar.
  7. Titles of private notes are omitted.
  8. The report shows its generation time.
- **Data:** none.
- **API and events:** `GET /api/graph/report`.
- **UI:** report button.
- **Repo placement:** `packages/core/src/knowledge-graph/report.ts` (new).
- **Dependencies:** graph insights (05.10)
- **Acceptance:**
  - [ ] Numbers match insights.
  - [ ] Top 20 only.
  - [ ] Private titles omitted.
- **Test plan:** report tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Markdown keeps direction.

### KNW-663 [ ] Export of a filtered view

- **Parent / sub-features:** parent KNW-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export uses the active filters and depth.
- **Rules and edge cases:**
  1. Export uses the active filters and depth.
  2. The export names the filters in a header.
  3. Hidden nodes are not exported.
  4. Pinned positions are exported for SVG and JSON.
  5. Presets apply as filters.
  6. Large views warn before export.
  7. Export of a local graph is allowed.
  8. Filter state is saved in the file.
- **Data:** none.
- **API and events:** query parameters on export routes.
- **UI:** export dialog summary.
- **Repo placement:** `packages/core/src/knowledge-graph/export-filter.ts` (new).
- **Dependencies:** graph filters and presets (05.22)
- **Acceptance:**
  - [ ] Header names filters.
  - [ ] Hidden nodes absent.
  - [ ] Warn on large views.
- **Test plan:** filter export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Header translated.

### KNW-664 [ ] Export limits

- **Parent / sub-features:** parent KNW-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rate limit is 20 exports per hour per person.
- **Rules and edge cases:**
  1. Rate limit is 20 exports per hour per person.
  2. Jobs time out at 120 seconds with a clear error.
  3. A timeout produces no partial file.
  4. Only one job per person at a time.
  5. Files are removed after 24 hours.
  6. Export never includes attachments.
  7. Limits are constants labeled proposals.
  8. Errors name the limit that was hit.
- **Data:** none.
- **API and events:** same routes.
- **UI:** error states.
- **Repo placement:** `packages/core/src/knowledge-graph/export-limits.ts` (new).
- **Dependencies:** limits as constants (PGS-535)
- **Acceptance:**
  - [ ] No partial file on timeout.
  - [ ] Second job is refused.
  - [ ] Files removed in 24 hours.
- **Test plan:** limit tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Errors translated.
