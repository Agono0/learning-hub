# 05.09 Link types, context and link targets

**Status:** reachable - `apps/web/src/server/handlers/blocks/[id]/route.ts` exists and the import graph reaches it; `packages/core/tests/link-inverse.test.ts` imports it; not driven in a browser.

What a link can mean and what it can point at. KNW-001 owns the link index, KNW-002 the backlinks panel, KNW-004 rename safety, KNW-120 the embed block and KNW-162 link suggestions. This file specifies the link vocabulary, the context note every link can carry, the target forms (page, block, heading, alias), and what happens when a target moves or disappears.

Research: `../research/obsidian-inventory-01-links.md` (wikilinks, block references, aliases and link display text), `../research/logseq-inventory-01-outliner-block-references.md` (block references and their display), `../research/anytype-inventory-01-objects-types-properties.md` (typed relations between objects), `../research/obsidian-inventory-01b-corrections.md` (corrections to the link pages). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `note_links` in `packages/db/src/schema.ts` (line 61) stores `fromNoteId`, `toNoteId`, `type`, `context` and `createdAt`, with an index on each side. `type` is `NoteLinkType`.
- `NoteLinkType` in `packages/core/src/types.ts` (line 206) is `related`, `supports`, `contradicts`, `refines`, `parent-of` and `prereq`.
- `packages/core/src/notes.ts` provides `wikilinkParse` and `extractBacklinks`, so a link is parsed from the body and backlinks are derived.
- A link can only target a note id today: there is no block id, no heading anchor, no alias and no display text in the parsed link.

### KNW-180 [ ] Link types and what each one means

- **Parent / sub-features:** parent KNW-001. Children KNW-180.1 the six types, KNW-180.2 choosing a type, KNW-180.3 default type.
- **What it does:** A link carries one type from the six the schema already defines: related, supports, contradicts, refines, parent-of and prereq. The type is visible in the backlinks panel and filterable, and a link with no explicit type is related.
- **Rules and edge cases:**
  1. The six types are the whole vocabulary, and the UI never invents a seventh without a schema change, so a type is a stable filter key.
  2. A type is chosen at creation from a small menu next to the link action, and the default is related so a quick link never blocks on a choice.
  3. Changing a type on an existing link is one action from the backlinks panel and one undo step.
  4. The type describes the direction from the source to the target: supports means the source supports the target, and the inverse label shown on the target side is the inverse of that, not the same word.
  5. A prereq link is the only type that the learning surfaces read, and it is excluded from the generic related count so a prerequisite is not double counted as a relation.
  6. A type filter in the backlinks panel can select several types and shows the count per type.
  7. A type is stored per link, so the same pair of pages can carry two links of different types, and the panel shows both with their types.
  8. A link created before the type column existed reads as related and the panel says "defaulted" in its detail, so a migration gap is visible rather than assumed.
- **Data:** reuse `note_links.type`; no new table.
- **API and events:** `PATCH /api/links/[id]` with `{type}`; emits `link.type.changed` with from and to.
- **UI:** a type menu at link creation, a type label on each backlink row, a multi select type filter with counts, and an inverse label on the target side.
- **Repo placement:** `packages/core/src/knowledge-graph/link-types.ts` (new), handler `apps/web/src/server/handlers/links/[id]/route.ts` (new), tests `packages/core/tests/link-types.test.ts` (new).
- **Dependencies:** KNW-001, KNW-002, KNW-103.
- **Acceptance:**
  - [ ] The six types are the only accepted values and an unknown value is refused.
  - [ ] A new link defaults to related.
  - [ ] The target side shows the inverse label, not the source label.
  - [ ] A prereq link is excluded from the related count.
- **Test plan:** type table test with six valid and two invalid values; inverse label test for all six; prereq count test; default type test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (typed relations, behavior only); the six types are ours and already exist in the schema.
- **Baseline:** [~] `note_links.type` and `NoteLinkType` exist with six values; there is no UI, no inverse label and no filter.
- **Arabic and RTL:** Type labels are localized and keep the interface direction. A type label is a word, never an arrow glyph, so direction never changes its meaning.

### KNW-181 [ ] Link context note

- **Parent / sub-features:** parent KNW-001. Children KNW-181.1 write context, KNW-181.2 show context, KNW-181.3 context in search and export.
- **What it does:** Every link can carry one line of context that says why the connection matters. The context shows in the backlinks panel, is searchable, and travels with the link in an export.
- **Rules and edge cases:**
  1. Context is a single line capped at 280 characters, and the cap counts grapheme clusters so Arabic is not cut inside a letter join.
  2. Context is written from the backlinks panel or from the link's own menu, and it is never inferred from surrounding text, because an inferred context reads as the user's own note.
  3. A link with no context shows a quiet "add context" action in the panel rather than a placeholder that looks like text.
  4. Context is searchable and a match returns the link row with the context as its snippet, and the search result opens the source page at the link.
  5. Context exports to Markdown frontmatter as a link list with the context after the target, and an import restores it when the format allows.
  6. A context note on a link to a trashed page is kept and shown with the trashed state, so the reason survives the trash.
  7. Editing context is one undo step, and the undo restores the previous text without touching the link type.
  8. The panel shows the context in the source page's direction and isolates it when it differs from the interface direction.
- **Data:** reuse `note_links.context`; no new table.
- **API and events:** `PATCH /api/links/[id]` with `{context}`; emits `link.context.changed`.
- **UI:** a context field in the link menu, a context line in the backlink row, an "add context" action, and a search snippet from context.
- **Repo placement:** `packages/core/src/knowledge-graph/link-context.ts` (new), tests `packages/core/tests/link-context.test.ts` (new).
- **Dependencies:** KNW-180, KNW-160, PGS-040.
- **Acceptance:**
  - [ ] Context is one line capped at 280 grapheme clusters.
  - [ ] Context is never inferred from surrounding text.
  - [ ] A search match on context returns the link row and opens the source page.
  - [ ] A context on a trashed target survives the trash.
- **Test plan:** cap test with Arabic; search test; export round trip; trash target test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (link context in the backlink display, behavior only); our cap and no-inference rule.
- **Baseline:** [~] `note_links.context` exists in the schema; nothing writes or shows it.
- **Arabic and RTL:** Context renders in its own direction inside the panel, the field follows the source page direction, and the cap counts grapheme clusters.

### KNW-182 [ ] Typed relations and inverse labels

- **Parent / sub-features:** parent KNW-180. Children KNW-182.1 inverse table, KNW-182.2 relation pairs, KNW-182.3 contradiction display.
- **What it does:** Each type has an inverse label shown when the relation is read from the other side, and a contradiction is displayed as a pair so two pages that contradict each other are visible from both sides without opening both.
- **Rules and edge cases:**
  1. The inverse table is fixed: related is related, supports is supported by, contradicts is contradicted by, refines is refined by, parent-of is child-of, prereq is requires-before.
  2. A pair of pages that link to each other with the same type shows once in each panel with the inverse label, and the panel states that the relation is mutual.
  3. A pair with contradictory types (A supports B and B contradicts A) shows both rows and a warning marker on each, because the pair needs the user's attention rather than a silent resolution.
  4. The contradiction warning is computed on read, not stored, so it cannot go stale after one side is edited.
  5. A prereq link that forms a cycle (A before B before A) is shown with a cycle marker in both panels and is never silently dropped.
  6. The inverse label appears only in the panel and never inside the page body, because a body sentence reads from the source side.
  7. A relation pair count is included in the link analytics report as mutual pairs, so a user can see how much of the graph is two way.
- **Data:** none new; computed from `note_links`.
- **API and events:** none new; the backlinks response carries `inverseLabel`, `mutual` and `warning`.
- **UI:** inverse labels in the panel, a mutual marker, a contradiction warning with both rows, and a cycle marker for prerequisites.
- **Repo placement:** `packages/core/src/knowledge-graph/link-inverse.ts` (new), tests `packages/core/tests/link-inverse.test.ts` (new).
- **Dependencies:** KNW-180, KNW-002, KNW-108.
- **Acceptance:**
  - [ ] Every type has a defined inverse label and an unknown type falls back to related with a note.
  - [ ] A contradiction pair shows both rows with a warning on each.
  - [ ] A prerequisite cycle is marked in both panels and never dropped.
  - [ ] The inverse label never appears in the page body.
- **Test plan:** inverse table test; mutual pair test; contradiction pair test; prerequisite cycle test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (relation display, behavior only); the inverse table is ours.
- **Baseline:** [x] rules 1, 2, 3, 4, 5 and 6 in packages/core/src/knowledge-graph/link-inverse.ts (inverseOf, mutualPairs, contradictionPairs, prereqCycles, relationRows): the fixed inverse table with an unknown type falling back to related, a mutual pair read once per panel with the inverse label, a contradiction pair reported once with a warning on both rows, a prerequisite cycle marked on every page in it and never dropped, and every label a catalog key so the inverse never reaches the body. Labels are in the lane A4 catalog in EN and AR. [ ] rule 7 (mutual pairs in the link analytics report) is not wired: mutualPairs exists and the report does not call it. [ ] the relations panel itself is not built.
- **Arabic and RTL:** Inverse labels are localized words. The panel row follows the interface direction, and page titles on both sides keep their own direction.

### KNW-183 [ ] Link to a block

- **Parent / sub-features:** parent KNW-001. Children KNW-183.1 create a block link, KNW-183.2 render and open, KNW-183.3 block moved or deleted.
- **What it does:** A link can point at one block, not only at a page. Opening it scrolls to that block and briefly marks it, and the block's backlinks panel lists the pages that point at it.
- **Rules and edge cases:**
  1. A block link stores the block id, and a block id is stable across moves within a page and across a move to another page, so a moved block keeps its links.
  2. Opening a block link scrolls the block into view with the sticky header accounted for, marks it for 2 seconds, and moves focus to it so a screen reader reads it.
  3. A block that was deleted shows the page with a line saying the block was removed and the date, and never scrolls to a random place.
  4. A block that was converted to another block type keeps its id where possible, and a conversion that cannot keep the id records a redirect so the link still lands on the page.
  5. A block link inside the same page is allowed and shows as a jump, not as a backlink to itself.
  6. The block's backlinks are available from the block menu, with the same panel as a page.
  7. Copying a block copies its id only when the copy is a reference; a plain paste creates a new block with a new id, and the UI states which happened.
- **Data:** `blocks(id, page_id, parent_block_id, type, position, content JSON)` and `note_links.block_id` nullable. New migration, number assigned at implementation.
- **API and events:** `GET /api/blocks/[id]`, `POST /api/links` with `{blockId}`; emits `link.created` with the target kind.
- **UI:** a copy block link action, a scroll and mark on open, a removed block line, a block backlinks panel, and a paste reference or copy choice.
- **Repo placement:** `packages/core/src/pages/blocks.ts` (new), handler `apps/web/src/server/handlers/blocks/[id]/route.ts` (new), tests `packages/core/tests/block-links.test.ts` (new).
- **Dependencies:** KNW-001, KNW-004, PGS-084.
- **Acceptance:**
  - [ ] A moved block keeps its links.
  - [ ] A deleted block shows a removed line with the date.
  - [ ] A block link moves focus to the block.
  - [ ] A plain paste creates a new block id and the UI says so.
- **Test plan:** move within page, move across pages, delete, conversion, same page link, paste variants.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (block references, behavior only); our id stability rule.
- **Baseline:** [ ] no block table and no block link exist; links target note ids only.
- **Arabic and RTL:** A block link label is the block's first words, isolated in its own direction, and the scroll and mark work identically in both directions.

### KNW-184 [ ] Link to a heading

- **Parent / sub-features:** parent KNW-001. Children KNW-184.1 heading anchor, KNW-184.2 rename a heading, KNW-184.3 duplicate headings.
- **What it does:** A link can point at a heading inside a page, so a reference lands on the section rather than the top. The anchor survives an edit to the heading text.
- **Rules and edge cases:**
  1. A heading anchor is stored as the heading's block id, not as the heading text, so editing the text does not break the link.
  2. A link typed as `page#heading text` resolves by heading text when it is created, then stores the id, and the resolution normalizes case and Arabic diacritics.
  3. Two headings with the same text in one page resolve to the first and the picker shows both with their position, so the user chooses rather than guesses.
  4. A heading that was deleted shows the page at the top with a line saying the section was removed.
  5. A heading that was demoted from a heading to body text keeps its id and still lands, with a note that the target is no longer a heading.
  6. The outline (PGS-052) shows a copy link action per heading, and the anchor it copies is the id form so it survives a rename.
  7. A heading anchor inside an export becomes a plain fragment link to the heading text, and an import resolves it back to the heading by text with a note.
- **Data:** reuse the block table from KNW-183; no new table.
- **API and events:** `POST /api/links` with `{blockId, kind: 'heading'}`; emits `link.created`.
- **UI:** a copy link action in the outline, a heading picker for duplicate text, a removed section line, and a demoted heading note.
- **Repo placement:** `packages/core/src/knowledge-graph/heading-anchors.ts` (new), tests `packages/core/tests/heading-anchors.test.ts` (new).
- **Dependencies:** KNW-183, PGS-052, KNW-004.
- **Acceptance:**
  - [ ] A heading anchor survives an edit to the heading text.
  - [ ] Duplicate headings show a picker with positions.
  - [ ] A deleted heading shows the page top with a removed line.
  - [ ] An exported anchor resolves back to the heading by text on import.
- **Test plan:** rename test; duplicate picker test; demotion test; export and import round trip.
- **Sources:** `../research/obsidian-inventory-01-links.md` (heading links, behavior only); our id-based anchor.
- **Baseline:** [ ] no heading anchor exists.
- **Arabic and RTL:** Heading text matching folds Arabic diacritics, the picker shows headings in their own direction, and the anchor id form is ASCII.

### KNW-185 [ ] Link display text and aliased links

- **Parent / sub-features:** parent KNW-001. Children KNW-185.1 display text, KNW-185.2 alias resolution, KNW-185.3 display text and rename.
- **What it does:** A link can show different words from the target title, and can point at an alias. The backlinks panel shows the real target title, so a reader is never misled about where a link goes.
- **Rules and edge cases:**
  1. Display text is stored in the link syntax and rendered as the visible text, with the target in the tooltip and in the accessible name.
  2. A link that resolves through an alias stores the resolved page id, and the alias used is recorded on the link for audit, so a later alias change is visible.
  3. Display text is not renamed when the target is renamed, because the user chose those words, and the panel offers "update display text" as an explicit action.
  4. An empty display text falls back to the target title, and a display text that is only whitespace is refused at save.
  5. A display text longer than 120 characters is allowed in the body and truncated in the panel row with the full text in the tooltip.
  6. The accessible name of a link is the display text plus the target title, so a screen reader user hears both.
  7. A display text that matches a different page's title does not create a second link, and the tooltip still shows the real target.
- **Data:** `note_links.display_text`, `note_links.alias_used`. New migration, number assigned at implementation.
- **API and events:** `POST /api/links` with `{displayText, alias}`; emits `link.created`.
- **UI:** link rendering with tooltip, an update display text action, a truncation in the panel, and an accessible name with both texts.
- **Repo placement:** `packages/core/src/knowledge-graph/link-display.ts` (new), tests `packages/core/tests/link-display.test.ts` (new).
- **Dependencies:** KNW-001, KNW-004, KNW-031.
- **Acceptance:**
  - [ ] The backlinks panel shows the real target title whatever the display text says.
  - [ ] A rename never rewrites display text and offers the update as an action.
  - [ ] A whitespace-only display text is refused.
  - [ ] A link's accessible name carries both texts.
- **Test plan:** render test; rename test; whitespace test; screen reader name test; alias audit test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (aliased links and display text, behavior only); our audit rule.
- **Baseline:** [ ] no display text and no alias exist in the parsed link.
- **Arabic and RTL:** Display text keeps its own direction inside a sentence in the other direction, the tooltip isolates the target title, and a mixed link does not reorder its punctuation.

### KNW-186 [ ] Unresolved link in the body

- **Parent / sub-features:** parent KNW-001. Children KNW-186.1 display, KNW-186.2 create the target, KNW-186.3 retarget.
- **What it does:** A link whose target does not exist renders as an unresolved link with the typed text, and one click creates the page with that exact title or retargets the link to an existing page.
- **Rules and edge cases:**
  1. An unresolved link renders in the body with a distinct style plus an underline pattern, so it is not distinguished by color alone.
  2. Clicking an unresolved link opens a small menu: create the page, choose an existing page, or leave it, and the menu names the typed text.
  3. Create uses the exact typed text as the title, so the link resolves immediately without a second edit.
  4. Choose an existing page rewrites the link target in place and keeps the display text, and the rewrite is one undo step.
  5. An unresolved link that is only different by case or Arabic diacritics from an existing title offers that title first in the menu, because a near match is the usual cause.
  6. The unresolved count per page shows in the page information panel, and the workspace total appears in the link health report (KNW-161).
  7. An unresolved link is excluded from the graph until it resolves, and the graph lists it in its unresolved group (KNW-087).
- **Data:** none new; unresolved links are derived from parse plus lookup.
- **API and events:** reuse `POST /api/pages` and `POST /api/links/retarget`; emits `link.resolved`.
- **UI:** an unresolved link style with a pattern, a three action menu, a near match suggestion, and a count in the information panel.
- **Repo placement:** `packages/core/src/knowledge-graph/unresolved.ts` (new), tests `packages/core/tests/unresolved-links.test.ts` (new).
- **Dependencies:** KNW-001, KNW-087, PGS-160.
- **Acceptance:**
  - [ ] An unresolved link is distinguishable without color.
  - [ ] Create uses the exact typed text and the link resolves at once.
  - [ ] A near match by case or diacritics is offered first.
  - [ ] An unresolved link is excluded from the graph until it resolves.
- **Test plan:** style test in forced colors; create test; retarget test with undo; near match test in Arabic; graph exclusion test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (unresolved links, behavior only); our menu design.
- **Baseline:** [ ] unresolved links render as plain text; there is no menu and no count.
- **Arabic and RTL:** The typed Arabic text renders in its own direction, near matching folds diacritics, and the menu follows the interface direction while isolating the typed text.

### KNW-187 [ ] Link validity and repair after a target moves

- **Parent / sub-features:** parent KNW-004. Children KNW-187.1 move and rename, KNW-187.2 merge, KNW-187.3 repair report.
- **What it does:** A link follows its target through a rename, a move, a merge and a split, and when a link cannot follow, a repair report lists it with the one action that fixes it.
- **Rules and edge cases:**
  1. A rename or a move rewrites nothing in the body because the link stores an id; the display text stays and the tooltip updates, which is the whole point of id links.
  2. A merge of two pages rewrites links from the merged page to point at the surviving page, and the report counts the rewritten links.
  3. A split that moves blocks to a new page keeps block links working and rewrites page links to the block's new page with a note.
  4. A link whose target was purged from the trash becomes unresolved and appears in the repair report with the deleted title and the date.
  5. The repair report groups by cause (purged target, unknown id, malformed syntax) and offers retarget, remove, or create for each row.
  6. A repair action is one undo step per row and one per batch, and a batch reports applied, skipped and failed counts.
  7. A link that resolves to two pages because of a duplicate id is impossible by schema, and the app treats a duplicate id in an import as an error and refuses the import rather than guessing.
- **Data:** `link_repairs(id, link_id, cause, resolved_at)`; no new table if the report is computed on read. New migration, number assigned at implementation.
- **API and events:** `GET /api/links/repairs`, `POST /api/links/repairs/apply`; emits `link.repaired` with the cause and the action.
- **UI:** a repair report grouped by cause, per row actions, a batch result line, and a note on the merge and split cases.
- **Repo placement:** `packages/core/src/knowledge-graph/link-repair.ts` (new), handler `apps/web/src/server/handlers/links/repairs/route.ts` (new), tests `packages/core/tests/link-repair.test.ts` (new).
- **Dependencies:** KNW-004, KNW-161, PGS-147.
- **Acceptance:**
  - [ ] A rename rewrites no body text and the tooltip updates.
  - [ ] A merge rewrites links and reports the count.
  - [ ] A purged target becomes unresolved and appears in the repair report with its title and date.
  - [ ] A duplicate id in an import refuses the import.
- **Test plan:** rename and move test with three links; merge test; split test; purge test; import duplicate id test.
- **Sources:** `../research/obsidian-inventory-01-links.md` and `../research/obsidian-inventory-01c-c2-fix.md` (link behaviour after moves, behavior only); our repair report.
- **Baseline:** [~] `extractBacklinks` derives backlinks from the body; there is no repair report and no merge rewrite.
- **Arabic and RTL:** Cause labels are localized, deleted titles in the report keep their own direction, and counts use the interface numerals.

### KNW-188 [ ] Link counts and indicators in the body

- **Parent / sub-features:** parent KNW-002. Children KNW-188.1 inline count, KNW-188.2 indicator placement, KNW-188.3 count and reading mode.
- **What it does:** A page can show a small count of incoming and outgoing links next to its title or in the outline, and a block can show its own incoming count, so a person can see where the graph is dense without opening a panel.
- **Rules and edge cases:**
  1. The count is a link icon plus a number with an accessible name that says "12 backlinks", and it opens the panel on click and on Enter.
  2. Counts appear only when the page display setting enables them, and the setting is off by default so the page stays quiet.
  3. A count of zero is not shown, because a zero indicator on every page is noise.
  4. Counts are hidden in reading mode unless the setting says otherwise, and the reading mode toggle states which it will do.
  5. A block count appears in the block menu rather than in the margin, so the text column never shifts.
  6. The count excludes unresolved links and states the resolved number only, and the panel shows both when they differ.
  7. A count updates within one second of a link being added, and the update is not announced unless the panel is open.
- **Data:** none new; derived from the link index.
- **API and events:** none new.
- **UI:** a count control next to the title and in the block menu, a setting toggle, and an accessible name with the word.
- **Repo placement:** `apps/web/src/components/links/LinkCount.tsx` (new), tests `apps/web/tests/link-count.test.ts` (new).
- **Dependencies:** KNW-160, KNW-002, PGS-240.
- **Acceptance:**
  - [ ] The count has a word in its accessible name and opens the panel.
  - [ ] A zero count is never shown.
  - [ ] Counts are hidden in reading mode unless the setting says otherwise.
  - [ ] Unresolved links are excluded and the difference is stated in the panel.
- **Test plan:** accessible name test; zero test; reading mode test; update timing test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (count display surfaces only); our default-off rule.
- **Baseline:** [ ] no link count exists.
- **Arabic and RTL:** The count sits at the inline end of the title, numerals follow the interface setting, and the accessible name uses the localized word for backlinks.

### KNW-189 [ ] Retiring a link type

- **Parent / sub-features:** parent KNW-180. Children KNW-189.1 deprecate, KNW-189.2 migrate, KNW-189.3 unknown type on import.
- **What it does:** A link type can be retired without breaking existing links: the type stops being offered for new links, existing links keep working and are shown with a retired label, and a migration can convert them in one action.
- **Rules and edge cases:**
  1. Retiring a type is a schema level change with a stated replacement type, and the app never retires a type without one.
  2. Existing links of a retired type render and filter normally with a "retired" label in the panel detail.
  3. The migration action converts all links of the retired type to the replacement in one transaction and reports the count.
  4. A migration is reversible for 24 hours through a stored mapping, and after that the change is final and the app says so.
  5. An imported link with an unknown type is stored as related with the original type recorded in the link detail, and the import report counts those rows.
  6. A filter for a retired type still works and shows the retired label in the chip.
  7. A retired type that is the only type in a saved search keeps the saved search working and warns once when it is opened.
- **Data:** `link_types(name, retired_at, replacement)`; no new table if the vocabulary stays in code with a retired list. New migration, number assigned at implementation.
- **API and events:** `POST /api/links/types/migrate`; emits `link.type.migrated` with the count.
- **UI:** a retired label in the panel, a migration action with a count, a reversible window notice, and an import report count.
- **Repo placement:** `packages/core/src/knowledge-graph/link-type-registry.ts` (new), tests `packages/core/tests/link-type-retire.test.ts` (new).
- **Dependencies:** KNW-180, KNW-168, PGS-104.
- **Acceptance:**
  - [ ] A retired type is never offered for a new link.
  - [ ] Existing links of a retired type still render and filter with a label.
  - [ ] A migration reports its count and is reversible for 24 hours.
  - [ ] An imported unknown type is stored as related with the original recorded.
- **Test plan:** retire test; migration and reversal test; import unknown type test; saved search warning test.
- **Sources:** our design; `../research/anytype-inventory-01-objects-types-properties.md` for relation vocabularies only.
- **Baseline:** [ ] the vocabulary is a TypeScript union with no registry and no retirement path.
- **Arabic and RTL:** Retired labels are localized, the type name stays as an ASCII key in the detail, and counts use the interface numerals.

### KNW-190 [ ] Context search and link filtering

- **Parent / sub-features:** parent KNW-181. Children KNW-190.1 search by context, KNW-190.2 filter by type and target, KNW-190.3 saved link queries.
- **What it does:** Links can be found by their context text, filtered by type, by target page and by whether they carry context, and a filter set can be saved as a link query for later.
- **Rules and edge cases:**
  1. Context search matches the context text and the source and target titles, and ranks a context match above a title match because the context is the specific thing being looked for.
  2. The link query surface offers type, target, source, has context, and date range, each with a count before it is applied.
  3. A saved link query stores the filter set and its scope, and opening it from another workspace offers a scope switch.
  4. A link query result row opens the source page at the link and shows the context and the type in the row.
  5. A query for links with no context is offered as a first class filter, because filling missing context is a real task.
  6. The filter state serializes to the URL in a stable order, and an unknown key is reported and ignored.
  7. A link query over a workspace the viewer cannot read returns nothing and says the scope was denied, never an empty result.
- **Data:** none new.
- **API and events:** `GET /api/links?type=&targetId=&sourceId=&hasContext=&q=`; emits `links.query.performed` with the filter keys.
- **UI:** a link query page with five filters and counts, a saved query list, a row with context and type, and a no context filter.
- **Repo placement:** `packages/core/src/knowledge-graph/link-query.ts` (new), handler `apps/web/src/server/handlers/links/route.ts` (new), page `apps/web/app/links/page.tsx` (new), tests `packages/core/tests/link-query.test.ts` (new).
- **Dependencies:** KNW-181, KNW-180, PGS-041.
- **Acceptance:**
  - [ ] A context match ranks above a title match.
  - [ ] Every filter shows a count before it is applied.
  - [ ] A no context filter exists as a first class option.
  - [ ] A denied scope says so instead of returning an empty list.
- **Test plan:** ranking test with three rows; count per filter test; saved query scope test; URL round trip.
- **Sources:** our design; `../research/capacities-inventory-03-search-queries.md` for query surfaces only.
- **Baseline:** [ ] there is no link query surface; links are read per page.
- **Arabic and RTL:** Context text keeps its own direction in rows, the filter rail follows the interface direction, and counts use the interface numerals.

### KNW-191 [ ] Link types, context and targets accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children KNW-191.1 link rendering, KNW-191.2 menus and panels, KNW-191.3 direction.
- **What it does:** Links, the link menu, the backlinks panel and the link query page are operable and readable in both directions, with the type, the target and the context exposed to assistive technology.
- **Rules and edge cases:**
  1. A link in the body is a link element with the target title in its accessible name, and an unresolved link is a button that opens the menu, not a link that goes nowhere.
  2. The link menu is a menu with roving tabindex, opens on Enter or Space, closes on Escape and returns focus to the link.
  3. A backlink row exposes the source title, the type and whether it is mutual in one accessible name, and the context is a description rather than part of the name.
  4. The type filter is a group of toggle buttons with pressed state, not a set of unlabeled icons.
  5. Type labels, inverse labels and cause labels are localized words, and no relation is conveyed by an arrow glyph alone.
  6. Page titles, display text and context keep their own direction inside a panel that follows the interface direction, and the link underline does not break across a direction change.
  7. Counts of links and unresolved targets use the interface numerals, and a count in an accessible name is read as a number.
  8. At 200 percent zoom the backlinks panel rows wrap and the link menu stays on screen.
- **Data:** none.
- **API and events:** none.
- **UI:** link and button semantics, a menu pattern, row accessible names with descriptions, toggle group filters, and a reflow rule.
- **Repo placement:** `apps/web/src/components/links/` (new components above), tests `apps/web/tests/links-a11y.test.ts` (new).
- **Dependencies:** KNW-180 to KNW-190, PGS-012.
- **Acceptance:**
  - [ ] An unresolved link is a button and a resolved link is a link.
  - [ ] A backlink row's accessible name carries title, type and mutuality.
  - [ ] No relation is conveyed by an arrow glyph alone.
  - [ ] At 200 percent zoom the link menu stays on screen.
- **Test plan:** keyboard script for link, menu, panel and filter; axe run; screen reader row check; zoom check.
- **Sources:** our design; `../research/obsidian-inventory-01-links.md` for the surfaces only, no rule adopted.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; the link surfaces do not exist.
- **Arabic and RTL:** This entry is the direction contract for the file: localized relation words, own-direction titles inside panels, and interface numerals for counts.
