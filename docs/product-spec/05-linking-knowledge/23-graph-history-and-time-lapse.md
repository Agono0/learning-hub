# 05.23 Graph history and time lapse

**Status:** reachable - `apps/web/src/components/graph/GrowthStats.tsx` exists and the import graph reaches it; `packages/core/tests/knowledge-graph-events.test.ts` imports it; not driven in a browser.

Replaying how the link graph grew: stored snapshots, a time slider, growth statistics and honest limits. It reads stored link times and weekly snapshots; it does not guess the past.

Research: `../research/obsidian-inventory-04-graph.md` (graph animation), `../research/logseq-inventory-03-journals-graph-search.md` (graph over time), `../research/capacities-inventory-02-linking-graph-dates.md` (graph and dates). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `noteLinks` (line 61) has a created time, which is the only history of links. Deleted links leave no record.

### KNW-370 [ ] Link event log

- **Parent / sub-features:** parent KNW-370. Children .1 events, .2 retention, .3 backfill.
- **What it does:** Link creation and removal are logged so the graph can be rebuilt for a past date.
- **Rules and edge cases:**
  1. Each link add and remove writes an event with the link, the actor and the time.
  2. Events are kept 2 years and then folded into monthly counts.
  3. A backfill job reads existing `noteLinks.created_at` as add events and marks them as backfilled.
  4. Removed links before the log existed are unknown and the time lapse says the graph before the log start date is incomplete.
  5. Event writes are in the same transaction as the link write.
  6. Events never store link text, only ids.
  7. The log is excluded from the public API and published pages.
  8. Account deletion replaces the actor with Someone.
- **Data:** `link_events(id, workspace_id, source_id, target_id, kind, actor_id, created_at, backfilled)`. New migration, number assigned at implementation.
- **API and events:** server side; emits none.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge-graph/events.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Events share the link transaction.
  - [ ] Backfilled events are marked.
  - [ ] Text is never stored.
- **Test plan:** transaction test; backfill test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our history rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-371 [ ] Time slider

- **Parent / sub-features:** parent KNW-370. Children .1 range, .2 step, .3 keyboard.
- **What it does:** A slider moves the graph to a past date.
- **Rules and edge cases:**
  1. The slider spans from the first event to today with day steps.
  2. Moving it redraws the graph using only nodes and links existing on that day.
  3. Nodes appear and disappear with a short fade, skipped under reduced motion.
  4. The current date shows above the slider in the user calendar.
  5. Arrow keys move one day, with Shift one week and Page keys one month.
  6. A Today action jumps to the end.
  7. Pages created after the date are not shown even if linked.
  8. Dates before the log start show a notice.
- **Data:** none.
- **API and events:** `GET /api/graph/at?date=`; emits none.
- **UI:** a slider with a date label.
- **Repo placement:** `apps/web/src/components/graph/TimeSlider.tsx` (new).
- **Dependencies:** KNW-370.
- **Acceptance:**
  - [ ] Day steps work.
  - [ ] Reduced motion skips fades.
  - [ ] Notice before log start.
- **Test plan:** reconstruction fixture; keyboard test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our history rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The slider direction mirrors in RTL with the past on the right; labels state it.

### KNW-372 [ ] Play and speed

- **Parent / sub-features:** parent KNW-370. Children .1 play, .2 speed, .3 stop.
- **What it does:** A play control animates the growth.
- **Rules and edge cases:**
  1. Play steps through days at 1, 2, 5 or 10 days per second.
  2. Pause and stop are available and a space key toggles.
  3. Play stops at today.
  4. Play is off if reduced motion is set, and the person steps by hand.
  5. Play never runs more than 10 minutes without a continue prompt.
  6. Layout is held stable between frames by reusing positions so nodes do not jump.
  7. The frame rate is capped at 30 per second.
  8. Playing never changes any data.
- **Data:** none.
- **API and events:** client side.
- **UI:** play controls.
- **Repo placement:** `apps/web/src/components/graph/Play.tsx` (new).
- **Dependencies:** KNW-371.
- **Acceptance:**
  - [ ] Reduced motion disables play.
  - [ ] 10 minute prompt.
  - [ ] Positions are stable.
- **Test plan:** play timing test; stability test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our history rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Controls mirror.

### KNW-373 [ ] Growth statistics

- **Parent / sub-features:** parent KNW-370. Children .1 counts, .2 rates, .3 export.
- **What it does:** A panel shows counts and rates over time.
- **Rules and edge cases:**
  1. It shows pages, links, and average links per page at monthly points.
  2. A rate line shows links added per week.
  3. Counts use the log and snapshots, never estimates.
  4. A point with incomplete history is drawn hollow and noted.
  5. The chart has a table view with the same numbers.
  6. The table exports as CSV.
  7. The panel covers the last 24 months at most.
  8. Numbers are exact.
- **Data:** uses `link_health_snapshots` and `link_events`.
- **API and events:** `GET /api/graph/stats`.
- **UI:** a chart and table.
- **Repo placement:** `apps/web/src/components/graph/GrowthStats.tsx` (new).
- **Dependencies:** KNW-370, KNW-314.
- **Acceptance:**
  - [ ] Incomplete points are hollow.
  - [ ] A table view exists.
  - [ ] CSV exports.
- **Test plan:** series test; table test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our history rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Chart axes mirror; digits follow the setting.

### KNW-374 [ ] Cluster change view

- **Parent / sub-features:** parent KNW-370. Children .1 clusters, .2 compare, .3 label.
- **What it does:** Compare clusters between two dates.
- **Rules and edge cases:**
  1. Clusters come from the community method of KNW-100 with a fixed seed.
  2. Two dates produce two graphs side by side with matching colors for clusters that share over 50 percent of members.
  3. New, merged and split clusters are listed with their sizes.
  4. A cluster label is the most linked page title in it.
  5. Clusters under 3 pages are not labelled.
  6. The list is exportable.
  7. The seed is shown for reproducibility.
  8. The view is read only.
- **Data:** none.
- **API and events:** `GET /api/graph/clusters?date=`.
- **UI:** a compare view.
- **Repo placement:** `packages/core/src/knowledge-graph/cluster-diff.ts` (new).
- **Dependencies:** KNW-100, KNW-371.
- **Acceptance:**
  - [ ] The seed is fixed.
  - [ ] Matching uses 50 percent.
  - [ ] Small clusters are unlabelled.
- **Test plan:** cluster fixtures; seed test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our history rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels keep script.

### KNW-375 [ ] Snapshot storage and pruning

- **Parent / sub-features:** parent KNW-370. Children .1 weekly, .2 prune, .3 size.
- **What it does:** Weekly graph snapshots are stored compactly and pruned.
- **Rules and edge cases:**
  1. A snapshot stores node ids and edge pairs as compressed integers.
  2. One snapshot is taken weekly on the first run after Monday 00:00 in the workspace timezone.
  3. Snapshots older than 2 years keep only counts.
  4. A workspace with over 100000 nodes snapshots only node counts.
  5. Storage per snapshot is capped at 5 MB.
  6. A failed snapshot retries the next day.
  7. An admin can delete all history from settings with a typed confirm.
  8. Deleting history never changes links.
- **Data:** `graph_snapshots(workspace_id, week_start, payload)`. New migration, number assigned at implementation.
- **API and events:** `DELETE /api/graph/history`; emits `graph.history.deleted`.
- **UI:** a history setting.
- **Repo placement:** `packages/core/src/knowledge-graph/snapshots.ts` (new).
- **Dependencies:** KNW-370.
- **Acceptance:**
  - [ ] Cap is 5 MB.
  - [ ] Over 100000 nodes keeps counts.
  - [ ] Delete needs typed confirm.
- **Test plan:** size test; prune test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our history rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Typed confirm uses normalized text.
