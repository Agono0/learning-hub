# 05.63 Error and state detail for graph groups, display, local graph, time-lapse and saved views

Per state and per error detail that deepens KNW-082, KNW-083, KNW-085, KNW-086 and KNW-089. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-082, 083, 085, 086 and 089 state the main rules; failure and state detail is not written out.

### KNW-790 [ ] Group query evaluation

- **Parent / sub-features:** deepens KNW-082. Children .1 rules, .2 states, .3 errors.
- **What it does:** Group queries evaluate in list order and the first match wins, per KNW-082 rule 1.
- **Rules and edge cases:**
  1. Group queries evaluate in list order and the first match wins, per KNW-082 rule 1.
  2. Reordering changes colors at once.
  3. A node matching no group uses its kind default color, per rule 2.
  4. A group with zero matches stays with a dimmed chip and count zero, per rule 4.
  5. A query error shows the field in error and the group is skipped.
  6. Queries over kind, tag, path prefix or property value only.
  7. Up to 12 groups per view.
  8. The 13th is refused with the limit.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/group-eval.ts` (new).
- **Dependencies:** KNW-082
- **Acceptance:**
  - [ ] First match wins.
  - [ ] Zero match chip is dimmed.
  - [ ] 13th group refused.
- **Test plan:** group tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-791 [ ] Group colors and identity

- **Parent / sub-features:** deepens KNW-082. Children .1 rules, .2 states, .3 errors.
- **What it does:** Colors come from a fixed palette of eight plus a custom color, per KNW-082 rule 3.
- **Rules and edge cases:**
  1. Colors come from a fixed palette of eight plus a custom color, per KNW-082 rule 3.
  2. A custom color must pass a contrast check against the graph background, with the ratio shown on failure.
  3. Hover names the node group and the list view has a group column, per rule 7.
  4. The legend lists color, count and a hide toggle, per rule 5.
  5. Hiding a group hides its nodes without deleting the group.
  6. Group definitions are saved only when the view is saved, per rule 6.
  7. Color is never the only carrier of identity.
  8. Palette values are constants with a contrast test.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/GroupLegend.tsx` (new).
- **Dependencies:** KNW-082
- **Acceptance:**
  - [ ] Failing custom color shows ratio.
  - [ ] Hide keeps group.
  - [ ] Name shown on hover.
- **Test plan:** palette tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-792 [ ] Display control ranges

- **Parent / sub-features:** deepens KNW-083. Children .1 rules, .2 states, .3 errors.
- **What it does:** Node scale is 0.5 to 3 with minimum radius 3 pixels, per KNW-083 rule 1.
- **Rules and edge cases:**
  1. Node scale is 0.5 to 3 with minimum radius 3 pixels, per KNW-083 rule 1.
  2. Label fade threshold is 0 to 100 percent, default hiding below 60 percent of fit zoom, per rule 2.
  3. Out of range values are clamped with the field shown in error.
  4. Link thickness scales with relation strength when present, per rule 3.
  5. Arrows are off by default and remembered per user, per rule 4.
  6. Every control applies at once with no apply button.
  7. A reset restores defaults.
  8. Controls are keyboard operable with arrow keys.
- **Data:** none new.
- **API and events:** none; local settings.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/GraphDisplay.tsx` (new).
- **Dependencies:** KNW-083
- **Acceptance:**
  - [ ] Min radius is 3.
  - [ ] Arrows default off.
  - [ ] Values clamp.
- **Test plan:** display tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-793 [ ] Display persistence and hints

- **Parent / sub-features:** deepens KNW-083. Children .1 rules, .2 states, .3 errors.
- **What it does:** Display settings persist in local settings and not in the saved view unless saved with them, per KNW-083 rule 5.
- **Rules and edge cases:**
  1. Display settings persist in local settings and not in the saved view unless saved with them, per KNW-083 rule 5.
  2. A setting making the graph hard to read shows a gentle hint and never blocks, per rule 6.
  3. Reduced motion turns off simulation animation and settles in one pass, per rule 7.
  4. The hint names the cause.
  5. The hint can be dismissed for the session.
  6. Settings are per device.
  7. Settings sync is out of scope.
  8. A corrupt settings value falls back to defaults with no error shown.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/graph-display-store.ts` (new).
- **Dependencies:** KNW-083
- **Acceptance:**
  - [ ] Hint never blocks.
  - [ ] Reduced motion settles in one pass.
  - [ ] Corrupt value falls back.
- **Test plan:** persistence tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-794 [ ] Local graph depth and cap

- **Parent / sub-features:** deepens KNW-085. Children .1 rules, .2 states, .3 errors.
- **What it does:** Depth runs one to three and each level is dimmed one step, per KNW-085 rule 1.
- **Rules and edge cases:**
  1. Depth runs one to three and each level is dimmed one step, per KNW-085 rule 1.
  2. Depth three on a hub is capped at 300 nodes and the panel states the cap, per rule 6.
  3. The same filters and groups as the global graph apply, per rule 2.
  4. A hidden kind stays hidden locally.
  5. The cap keeps the highest degree nodes first, matching KNW-080 ordering.
  6. A page with no links shows an empty graph with a hint to create the first link, per rule 3.
  7. The panel does not collapse on its own.
  8. Depth is saved per device.
- **Data:** none new.
- **API and events:** `GET /api/graph/local`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/local-cap.ts` (new).
- **Dependencies:** KNW-085
- **Acceptance:**
  - [ ] Cap is 300.
  - [ ] Empty page shows hint.
  - [ ] Filters apply locally.
- **Test plan:** local graph tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-795 [ ] Local graph updates and block

- **Parent / sub-features:** deepens KNW-085. Children .1 rules, .2 states, .3 errors.
- **What it does:** The graph recomputes with a 500 ms debounce when links change, per KNW-085 rule 4.
- **Rules and edge cases:**
  1. The graph recomputes with a 500 ms debounce when links change, per KNW-085 rule 4.
  2. Clicking a neighbor navigates in the same tab, a modifier opens a side peek, per rule 5.
  3. The block stores only page_id and depth, per rule 7.
  4. Moving the block to another page shows that page graph.
  5. A block whose page is deleted shows the deleted placeholder.
  6. A block for a page the viewer cannot read shows the locked placeholder.
  7. The block respects the depth limit of three.
  8. Updates pause while the tab is hidden.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/LocalGraphBlock.tsx` (new).
- **Dependencies:** KNW-085
- **Acceptance:**
  - [ ] Block stores only two fields.
  - [ ] Locked placeholder has no title.
  - [ ] Debounce is 500 ms.
- **Test plan:** block tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-796 [ ] Time-lapse timeline

- **Parent / sub-features:** deepens KNW-086. Children .1 rules, .2 states, .3 errors.
- **What it does:** The timeline uses creation timestamps only, per KNW-086 rule 1.
- **Rules and edge cases:**
  1. The timeline uses creation timestamps only, per KNW-086 rule 1.
  2. A node with no creation time sits at the start with an unknown date marker in its tooltip.
  3. Scrubbing is accurate to the day and dates use the user calendar, including Hijri when chosen, per rule 2.
  4. Edges appear only when both endpoints exist, per rule 4.
  5. Playback runs at 1, 2 or 4 weeks per second, per rule 3.
  6. Reduced motion forces manual scrubbing only.
  7. Pausing keeps the frame and play resumes from it, per rule 6.
  8. Export is not offered, per rule 7.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/TimeLapse.tsx` (new).
- **Dependencies:** KNW-086
- **Acceptance:**
  - [ ] No floating edges.
  - [ ] Reduced motion is manual only.
  - [ ] Unknown date marker shows.
- **Test plan:** time-lapse tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-797 [ ] Time-lapse data and layout

- **Parent / sub-features:** deepens KNW-086. Children .1 rules, .2 states, .3 errors.
- **What it does:** The animation uses existing layout positions and does not re-simulate, per KNW-086 rule 5.
- **Rules and edge cases:**
  1. The animation uses existing layout positions and does not re-simulate, per KNW-086 rule 5.
  2. The request returns node ids and creation days only.
  3. Private notes are excluded for the viewer.
  4. A graph over 2000 nodes uses the capped node set and says so.
  5. The first and last dates show on the scrubber.
  6. An empty graph shows an empty state.
  7. Frame rendering stays under 16 ms for 500 nodes on the reference profile.
  8. Scrub position is kept in the URL.
- **Data:** none new.
- **API and events:** `GET /api/graph/timeline`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/timeline.ts` (new).
- **Dependencies:** KNW-086
- **Acceptance:**
  - [ ] Private excluded.
  - [ ] No re-simulation.
  - [ ] Position in URL.
- **Test plan:** timeline tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-798 [ ] Saved view storage

- **Parent / sub-features:** deepens KNW-089. Children .1 rules, .2 states, .3 errors.
- **What it does:** A saved view stores the query and presentation, never node data, per KNW-089 rule 1.
- **Rules and edge cases:**
  1. A saved view stores the query and presentation, never node data, per KNW-089 rule 1.
  2. A name is required and unique per user and a suffix is suggested on collision, per rule 4.
  3. Saving over an existing view asks to confirm and keeps the old version for seven days, per rule 5.
  4. Views are per workspace and not shared unless shared explicitly, per rule 3.
  5. Up to 50 views per user.
  6. The 51st is refused with the limit.
  7. Names are 1 to 60 characters.
  8. Deleting is undoable for 10 seconds.
- **Data:** none new.
- **API and events:** `/api/graph/views`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/views.ts` (new).
- **Dependencies:** KNW-089
- **Acceptance:**
  - [ ] Collision suggests suffix.
  - [ ] Old version kept 7 days.
  - [ ] 51st refused.
- **Test plan:** view tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-799 [ ] Opening a view

- **Parent / sub-features:** deepens KNW-089. Children .1 rules, .2 states, .3 errors.
- **What it does:** A view whose focus node was deleted opens with the depth filter disabled and a notice, per KNW-089 rule 2.
- **Rules and edge cases:**
  1. A view whose focus node was deleted opens with the depth filter disabled and a notice, per KNW-089 rule 2.
  2. Opening a view never writes graph data, per rule 6.
  3. A link lh://graph-view/id is permission checked against the workspace, per rule 7.
  4. A link to a view in another workspace asks to switch.
  5. A link to a view that was deleted shows the not found state.
  6. Missing tags or paths in the view show as missing filters and are ignored.
  7. Opening restores pinned positions saved with the view.
  8. A view shared to others shows its owner.
- **Data:** none new.
- **API and events:** `GET /api/graph/views/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/view-open.ts` (new).
- **Dependencies:** KNW-089
- **Acceptance:**
  - [ ] Deleted focus opens with notice.
  - [ ] Opening never writes.
  - [ ] Link is permission checked.
- **Test plan:** open tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
