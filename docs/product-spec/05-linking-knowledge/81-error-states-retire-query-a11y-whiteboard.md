# 05.81 State and error detail for retiring link types, link queries, link accessibility and whiteboard accessibility

Per state and per error detail that deepens KNW-189, KNW-190, KNW-191 and KNW-153. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-02-linking-graph-dates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-189, 190, 191 and 153 give the main rules; migration window, query serialization, menu and keyboard states are not written out.

### KNW-970 [ ] Retire and migrate states

- **Parent / sub-features:** deepens KNW-189. Children .1 rules, .2 states, .3 errors.
- **What it does:** Retiring a type needs a stated replacement and is refused without one, per KNW-189 rule 1.
- **Rules and edge cases:**
  1. Retiring a type needs a stated replacement and is refused without one, per KNW-189 rule 1.
  2. Existing links of a retired type render and filter normally with a retired label, per rule 2.
  3. The migration converts all links in one transaction and reports the count, per rule 3.
  4. A failure rolls back every link and reports none converted.
  5. A migration is reversible for 24 hours through a stored mapping and then final, and the app says so, per rule 4.
  6. A replacement that is itself retired is refused.
  7. The six core types cannot be retired as a labeled proposal.
  8. Migration events name the actor and the mapping.
- **Data:** none new.
- **API and events:** types endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/retire-type.ts` (new).
- **Dependencies:** KNW-189
- **Acceptance:**
  - [ ] No retire without replacement.
  - [ ] One transaction.
  - [ ] 24 hour reversal.
- **Test plan:** retire tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-971 [ ] Import, filter and saved search

- **Parent / sub-features:** deepens KNW-189. Children .1 rules, .2 states, .3 errors.
- **What it does:** An imported link with an unknown type is stored as related with the original type recorded and the import report counts them, per KNW-189 rule 5.
- **Rules and edge cases:**
  1. An imported link with an unknown type is stored as related with the original type recorded and the import report counts them, per KNW-189 rule 5.
  2. A filter for a retired type still works with the retired label in the chip, per rule 6.
  3. A saved search whose only type is retired keeps working and warns once on open, per rule 7.
  4. After the reversal window the warning offers to update the saved search.
  5. An import report lists the distinct unknown types with counts.
  6. A reversal restores the original type on every converted link.
  7. A reversal after new links were added converts only the original set.
  8. Warnings are announced politely.
- **Data:** none new.
- **API and events:** types endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/retired-compat.ts` (new).
- **Dependencies:** KNW-189
- **Acceptance:**
  - [ ] Unknown stored as related.
  - [ ] Saved search keeps working.
  - [ ] Reversal exact.
- **Test plan:** compat tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-972 [ ] Query filters and ranking

- **Parent / sub-features:** deepens KNW-190. Children .1 rules, .2 states, .3 errors.
- **What it does:** Context search matches context and source and target titles and ranks a context match above a title match, per KNW-190 rule 1.
- **Rules and edge cases:**
  1. Context search matches context and source and target titles and ranks a context match above a title match, per KNW-190 rule 1.
  2. The surface offers type, target, source, has context and date range, each with a count before applying, per rule 2.
  3. Links with no context is a first class filter, per rule 5.
  4. A result row opens the source at the link and shows context and type, per rule 4.
  5. A date range with the end before the start is refused with the example.
  6. Counts update as filters change within one second.
  7. An empty result states the active filters.
  8. Ranking ties break by most recent link.
- **Data:** none new.
- **API and events:** link query endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/query.ts` (new).
- **Dependencies:** KNW-190
- **Acceptance:**
  - [ ] Context above title.
  - [ ] Counts before applying.
  - [ ] No context filter.
- **Test plan:** query tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-973 [ ] Saved query, URL and denied scope

- **Parent / sub-features:** deepens KNW-190. Children .1 rules, .2 states, .3 errors.
- **What it does:** A saved query stores the filter set and scope and opens from another workspace with a scope switch, per KNW-190 rule 3.
- **Rules and edge cases:**
  1. A saved query stores the filter set and scope and opens from another workspace with a scope switch, per KNW-190 rule 3.
  2. The filter state serializes to the URL in a stable order and an unknown key is reported and ignored, per rule 6.
  3. A query over a workspace the viewer cannot read says scope denied and never shows an empty result, per rule 7.
  4. A saved query for a deleted target keeps its other filters and says the target is gone.
  5. A URL longer than 2,000 characters is replaced by a saved query id.
  6. A saved query is per user unless shared.
  7. A renamed saved query keeps its URL.
  8. Denied scope names the workspace the viewer can switch to.
- **Data:** none new.
- **API and events:** link query endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/query-state.ts` (new).
- **Dependencies:** KNW-190
- **Acceptance:**
  - [ ] Stable URL order.
  - [ ] Denied not empty.
  - [ ] Deleted target stated.
- **Test plan:** query state tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-974 [ ] Link element and menu keyboard

- **Parent / sub-features:** deepens KNW-191. Children .1 rules, .2 states, .3 errors.
- **What it does:** A body link is a link element with the target title in its name and an unresolved link is a button that opens the menu, per KNW-191 rule 1.
- **Rules and edge cases:**
  1. A body link is a link element with the target title in its name and an unresolved link is a button that opens the menu, per KNW-191 rule 1.
  2. The link menu uses roving tabindex, opens on Enter or Space, closes on Escape and returns focus, per rule 2.
  3. A backlink row gives source title, type and mutual state in one name and context as description, per rule 3.
  4. The type filter is a group of toggle buttons with pressed state, per rule 4.
  5. Focus is never lost when a row is removed by repair.
  6. A menu opened by touch has targets of 44 pixels.
  7. Menu items state why unavailable.
  8. Focus order follows reading order in both directions.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/link-a11y.ts` (new).
- **Dependencies:** KNW-191
- **Acceptance:**
  - [ ] Unresolved is a button.
  - [ ] Focus returns.
  - [ ] Toggle pressed state.
- **Test plan:** link a11y tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-975 [ ] Labels, direction and zoom

- **Parent / sub-features:** deepens KNW-191. Children .1 rules, .2 states, .3 errors.
- **What it does:** Type, inverse and cause labels are localized words and no relation is an arrow alone, per KNW-191 rule 5.
- **Rules and edge cases:**
  1. Type, inverse and cause labels are localized words and no relation is an arrow alone, per KNW-191 rule 5.
  2. Titles, display text and context keep their direction and the underline does not break at a direction change, per rule 6.
  3. Counts use interface numerals and read as numbers, per rule 7.
  4. At 200 percent zoom rows wrap and the menu stays on screen, per rule 8.
  5. A long unbroken title wraps instead of scrolling the panel.
  6. A mixed direction row keeps the type label at the inline start.
  7. High contrast mode shows the type label outlined.
  8. Tooltips are also available on focus.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/link-labels.ts` (new).
- **Dependencies:** KNW-191
- **Acceptance:**
  - [ ] No arrow only.
  - [ ] Underline intact.
  - [ ] Menu on screen at 200 percent.
- **Test plan:** label tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-976 [ ] Keyboard and outline operation

- **Parent / sub-features:** deepens KNW-153. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every shape and sticky note can be created, moved, resized, labeled and deleted from keyboard and outline panel, per KNW-153 rule 1.
- **Rules and edge cases:**
  1. Every shape and sticky note can be created, moved, resized, labeled and deleted from keyboard and outline panel, per KNW-153 rule 1.
  2. Freehand and lasso are pointer only and the tool rail says so in descriptions, per rule 2.
  3. A shape name is its text or its kind plus position, per rule 3.
  4. Move uses arrow keys with a stated step and a larger step with a modifier.
  5. A resize by keyboard announces the new size.
  6. A delete by keyboard is one undo step and announces the count.
  7. Focus moves to the next shape after delete.
  8. The outline lists shapes in frame order.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/whiteboard/keyboard.ts` (new).
- **Dependencies:** KNW-153
- **Acceptance:**
  - [ ] Full keyboard path.
  - [ ] Pointer only stated.
  - [ ] Position in name.
- **Test plan:** whiteboard keyboard tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-977 [ ] Color, RTL, text and motion

- **Parent / sub-features:** deepens KNW-153. Children .1 rules, .2 states, .3 errors.
- **What it does:** Sticky colors have text names and the choice is announced, per KNW-153 rule 4.
- **Rules and edge cases:**
  1. Sticky colors have text names and the choice is announced, per KNW-153 rule 4.
  2. In RTL the tool rail, layers panel and export dialog mirror and drawing coordinates do not, per rule 5.
  3. Arabic text wraps by grapheme cluster with the Arabic font stack and the overflow marker shows a shape that needs resizing, per rule 6.
  4. Reduced motion removes the laser trail and cursor interpolation, per rule 7.
  5. The overflow marker has a text label.
  6. A mirrored panel keeps focus order.
  7. Export keeps shape text direction.
  8. Color names are translated.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/whiteboard/rtl-a11y.ts` (new).
- **Dependencies:** KNW-153
- **Acceptance:**
  - [ ] Color named.
  - [ ] Coordinates not mirrored.
  - [ ] Overflow visible.
- **Test plan:** whiteboard rtl tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
