# 05.79 State and error detail for link context, typed relations, block links and heading links

Per state and per error detail that deepens KNW-181, KNW-182, KNW-183 and KNW-184. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-181 to 184 give the main rules; edit, mutual, deleted and demoted target states are not written out.

### KNW-950 [ ] Context note validation

- **Parent / sub-features:** deepens KNW-181. Children .1 rules, .2 states, .3 errors.
- **What it does:** Context is one line capped at 280 grapheme clusters and never cut inside an Arabic join, per KNW-181 rule 1.
- **Rules and edge cases:**
  1. Context is one line capped at 280 grapheme clusters and never cut inside an Arabic join, per KNW-181 rule 1.
  2. A pasted value with line breaks is joined with spaces and the user is told.
  3. Context is written only from the panel or the link menu and never inferred, per rule 2.
  4. An empty value clears the context and the action returns to add context, per rule 3.
  5. Over the cap the field refuses further input and shows the count.
  6. Editing is one undo step that leaves the link type untouched, per rule 7.
  7. A write on a page the user cannot edit is refused with the reason.
  8. Control characters are stripped on save.
- **Data:** none new.
- **API and events:** PATCH link context.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/context-note.ts` (new).
- **Dependencies:** KNW-181
- **Acceptance:**
  - [ ] Cap by clusters.
  - [ ] Never inferred.
  - [ ] One undo step.
- **Test plan:** context tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-951 [ ] Context search, export and trash

- **Parent / sub-features:** deepens KNW-181. Children .1 rules, .2 states, .3 errors.
- **What it does:** A search match returns the link row with the context as snippet and opens the source at the link, per KNW-181 rule 4.
- **Rules and edge cases:**
  1. A search match returns the link row with the context as snippet and opens the source at the link, per KNW-181 rule 4.
  2. Context exports as a link list with the context after the target and import restores it when the format allows, per rule 5.
  3. A context on a link to a trashed page is kept with the trashed state, per rule 6.
  4. An import that cannot hold context reports how many were dropped.
  5. The panel isolates context whose direction differs from the interface, per rule 8.
  6. Search ignores diacritics in Arabic context.
  7. Context in a page the user cannot read never appears in results.
  8. Restoring the target page shows the context unchanged.
- **Data:** none new.
- **API and events:** search and export endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/context-export.ts` (new).
- **Dependencies:** KNW-181
- **Acceptance:**
  - [ ] Snippet opens at link.
  - [ ] Dropped count reported.
  - [ ] Trash keeps context.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-952 [ ] Inverse and mutual states

- **Parent / sub-features:** deepens KNW-182. Children .1 rules, .2 states, .3 errors.
- **What it does:** The inverse table is fixed and each label is the stable key plus a translation, per KNW-182 rule 1.
- **Rules and edge cases:**
  1. The inverse table is fixed and each label is the stable key plus a translation, per KNW-182 rule 1.
  2. Two pages linking each other with the same type show once per panel with the inverse label and a mutual statement, per rule 2.
  3. The inverse label appears only in the panel and never in the body, per rule 6.
  4. A mutual pair count appears in analytics as mutual pairs, per rule 7.
  5. Removing one side turns the pair into a one way link on the other panel.
  6. Changing one side's type to a different one splits the pair into two rows.
  7. A mutual pair is counted once.
  8. Labels follow the interface language.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/inverse.ts` (new).
- **Dependencies:** KNW-182
- **Acceptance:**
  - [ ] Fixed table.
  - [ ] Mutual stated.
  - [ ] Counted once.
- **Test plan:** inverse tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-953 [ ] Contradiction and cycle markers

- **Parent / sub-features:** deepens KNW-182. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pair where A supports B and B contradicts A shows both rows with a warning marker on each, per KNW-182 rule 3.
- **Rules and edge cases:**
  1. A pair where A supports B and B contradicts A shows both rows with a warning marker on each, per KNW-182 rule 3.
  2. The warning is computed on read and never stored, per rule 4.
  3. A prereq cycle shows a cycle marker in both panels and is never dropped, per rule 5.
  4. The marker has a text label, never color only.
  5. Fixing one side removes the marker on the next read.
  6. A cycle of three or more pages names the chain in the marker detail.
  7. A marker is announced with the row.
  8. Markers never block saving a link.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/relation-warnings.ts` (new).
- **Dependencies:** KNW-182
- **Acceptance:**
  - [ ] Computed on read.
  - [ ] Cycle shown.
  - [ ] Never blocks save.
- **Test plan:** warning tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-954 [ ] Block id and open states

- **Parent / sub-features:** deepens KNW-183. Children .1 rules, .2 states, .3 errors.
- **What it does:** A block id is stable across moves within a page and to another page, per KNW-183 rule 1.
- **Rules and edge cases:**
  1. A block id is stable across moves within a page and to another page, per KNW-183 rule 1.
  2. Opening scrolls the block into view with the sticky header counted, marks it 2 seconds and moves focus, per rule 2.
  3. A deleted block opens the page with a line saying it was removed and the date, per rule 3.
  4. A converted block keeps its id or records a redirect, per rule 4.
  5. A block id is never reused after deletion.
  6. The mark respects reduced motion by using an outline with no animation.
  7. An unreadable page shows the access state and no block detail.
  8. A block link while offline resolves from the local copy.
- **Data:** none new.
- **API and events:** block link endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/block-open.ts` (new).
- **Dependencies:** KNW-183
- **Acceptance:**
  - [ ] Moved block keeps links.
  - [ ] Deleted block states date.
  - [ ] Id never reused.
- **Test plan:** block open tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-955 [ ] Same page, backlinks and copy

- **Parent / sub-features:** deepens KNW-183. Children .1 rules, .2 states, .3 errors.
- **What it does:** A block link inside the same page is a jump and not a backlink to itself, per KNW-183 rule 5.
- **Rules and edge cases:**
  1. A block link inside the same page is a jump and not a backlink to itself, per KNW-183 rule 5.
  2. Block backlinks come from the block menu in the same panel as a page, per rule 6.
  3. Copying a block copies its id only as a reference and a plain paste makes a new id and says which happened, per rule 7.
  4. A reference paste into a page the user cannot link from is refused with the reason.
  5. A pasted reference to a deleted block shows the removed line.
  6. The block menu shows the backlink count.
  7. Backlink counts exclude jumps.
  8. Each paste outcome is announced.
- **Data:** none new.
- **API and events:** block link endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/block-copy.ts` (new).
- **Dependencies:** KNW-183
- **Acceptance:**
  - [ ] Jump not a backlink.
  - [ ] Paste states which.
  - [ ] Count excludes jumps.
- **Test plan:** block copy tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-956 [ ] Heading anchor resolution

- **Parent / sub-features:** deepens KNW-184. Children .1 rules, .2 states, .3 errors.
- **What it does:** A heading anchor is stored as a block id, per KNW-184 rule 1.
- **Rules and edge cases:**
  1. A heading anchor is stored as a block id, per KNW-184 rule 1.
  2. A page#heading link resolves by text at creation, then stores the id, normalizing case and Arabic diacritics, per rule 2.
  3. Two headings with the same text resolve to the first and the picker shows both with position, per rule 3.
  4. A text that matches nothing leaves the link unresolved with a repair offer.
  5. A heading link typed in an import resolves by text with a note.
  6. Resolution never runs on read after the id is stored.
  7. A resolved anchor is shown with its heading text.
  8. A heading in a page the user cannot read is not offered.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/heading-anchor.ts` (new).
- **Dependencies:** KNW-184
- **Acceptance:**
  - [ ] Stores id.
  - [ ] Picker shows both.
  - [ ] Unresolved offers repair.
- **Test plan:** anchor tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-957 [ ] Heading removed, demoted and exported

- **Parent / sub-features:** deepens KNW-184. Children .1 rules, .2 states, .3 errors.
- **What it does:** A deleted heading opens the page at the top with a line saying the section was removed, per KNW-184 rule 4.
- **Rules and edge cases:**
  1. A deleted heading opens the page at the top with a line saying the section was removed, per KNW-184 rule 4.
  2. A demoted heading keeps its id and lands with a note that it is no longer a heading, per rule 5.
  3. The outline copy link action copies the id form, per rule 6.
  4. An export turns an anchor into a plain fragment link by heading text, and import resolves it back with a note, per rule 7.
  5. A renamed heading keeps working links.
  6. A promoted block gains no links retroactively.
  7. The removed line names the date.
  8. Notes are announced politely.
- **Data:** none new.
- **API and events:** links endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/links/heading-states.ts` (new).
- **Dependencies:** KNW-184
- **Acceptance:**
  - [ ] Removed line shown.
  - [ ] Demoted note.
  - [ ] Rename keeps links.
- **Test plan:** heading tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
