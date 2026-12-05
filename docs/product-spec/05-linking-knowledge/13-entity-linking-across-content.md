# 05.13 Linking pages to other content

**Status:** reachable - `apps/web/app/graph/page.tsx` exists and the import graph reaches it; `packages/core/tests/tasks-mentions.test.ts` imports it; not driven in a browser.

A workspace holds more than pages: cards, sources, highlights, quotes, ideas, projects, tasks and courses. This file specifies how a page links to those objects, how they link back, and what a link means when the target is not a page. KNW-001 owns the page link index, KNW-180 the link types, KNW-160 the analytics and PGS-003 the favourites and recents. This file owns the cross kind link surface.

Research: `../research/anytype-inventory-01-objects-types-properties.md` (typed objects and relations between kinds), `../research/capacities-inventory-01-core-model.md` (objects, collections and their links), `../research/obsidian-inventory-01-links.md` (link forms), `../research/obsidian-inventory-07-bases.md` (queries over objects). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/schema.ts` holds `notes` (line 40), `noteLinks` (line 61), `cards` (line 120), `sources` (line 258), `highlights` (line 278), `projects` (line 589), `quotes` (line 693) and `ideas` (line 717).
- `note_links` connects note ids only, with `type` from `NoteLinkType` and a `context` field. There is no column for another kind of target.
- `packages/core/src/tasks/mentions.ts` parses `@name` mentions in task notes as plain text, with a config for people and project prefixes.
- `apps/web/src/lib/search-kinds.ts` lists 18 result kinds, so search already spans objects that links cannot reach.

### KNW-260 [ ] Link a page to a card

- **Parent / sub-features:** parent KNW-001. Children KNW-260.1 create a card link, KNW-260.2 render and open, KNW-260.3 card deleted.
- **What it does:** A page can reference a flashcard, and the card shows which pages reference it. The link is typed like any other link and carries a context line, so a card in a page says why it is there.
- **Rules and edge cases:**
  1. The link stores the card id and the target kind `card`, so a page link and a card link cannot collide even with the same numeric id.
  2. The rendered reference shows the card's front text truncated to 80 characters with the full text in the tooltip, and opens the card in a side panel rather than leaving the page.
  3. The card detail shows its referencing pages with the link type and the context, so a card's place in the writing is visible from the card.
  4. Deleting a card leaves the reference with a removed card state and a "create a card from this text" action, because the surrounding sentence usually still wants a card.
  5. A card edited after the link shows the new front text, and a card whose front text the user overrode with display text keeps the override with the real text in the tooltip.
  6. A card reference counts as an outgoing link of the page for the link analytics, and the report labels the target kind, so card links are not mixed into page in-degree.
  7. A page with more than 50 card references shows a grouped count in the panel rather than 50 rows.
- **Data:** `entity_links(id, source_kind, source_id, target_kind, target_id, link_type, context, display_text, created_at)` with a unique index on source, target kind and target id. New migration, number assigned at implementation.
- **API and events:** `POST /api/links/entity` with `{targetKind: 'card', targetId, type, context}`; emits `entity_link.created`.
- **UI:** a card reference block, a side panel preview, a referencing pages list on the card, a removed card state, and a grouped count over 50.
- **Repo placement:** `packages/core/src/knowledge-graph/entity-links.ts` (new), `packages/db/src/repos/entity-links.ts` (new), handler `apps/web/src/server/handlers/links/entity/route.ts` (new), tests `packages/core/tests/entity-links.test.ts` (new).
- **Dependencies:** KNW-001, KNW-180, PGS-003.
- **Acceptance:**
  - [ ] A card link stores a kind and cannot collide with a page link of the same id.
  - [ ] A deleted card shows a removed state with a create action.
  - [ ] A card's own detail lists the pages that reference it.
  - [ ] Over 50 references collapse to a grouped count.
- **Test plan:** kind collision test; delete test; referencing list test; 51 reference test; display text override test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (object relations, behavior only); our target kind rule.
- **Baseline:** [~] `cards` exists and `note_links` connects notes only; there is no card link.
- **Arabic and RTL:** The card front text renders in its own direction inside the reference, the truncation happens at a grapheme boundary, and the side panel follows the interface direction.

### KNW-261 [ ] Link a page to a source and a highlight

- **Parent / sub-features:** parent KNW-260. Children KNW-261.1 source link, KNW-261.2 highlight link, KNW-261.3 citation display.
- **What it does:** A page can cite a source (a book, a paper, an article) and quote one highlight from it, and the citation renders with the source title and the locator the source carries.
- **Rules and edge cases:**
  1. A source link stores the source id and renders the source title with its author and year when those fields exist, in one citation line.
  2. A highlight link stores the highlight id and renders the quoted text with the source title and the locator (page or position) the highlight carries.
  3. A highlight whose text was edited in the reader keeps the current text, and the link records that it points at the highlight rather than at a copy of the text.
  4. A source with no author or year renders without empty parentheses, and the citation line omits the missing parts rather than showing blanks.
  5. A source that is deleted leaves a removed source state with the last known title, and the surrounding sentence is unchanged.
  6. A page can cite the same source several times with different highlights, and the source detail groups them by page with a count.
  7. Citation text is never rewritten by a rename of the source title, and the tooltip shows the current title, so a citation stays as the user wrote it.
- **Data:** reuse `entity_links` with target kinds `source` and `highlight`.
- **API and events:** `POST /api/links/entity` with `{targetKind: 'source'|'highlight'}`; emits `entity_link.created`.
- **UI:** a citation line, a quote block with a locator, a removed source state, and a grouped citation list on the source.
- **Repo placement:** `packages/core/src/knowledge-graph/citations.ts` (new), tests `packages/core/tests/citations.test.ts` (new).
- **Dependencies:** KNW-260, KNW-185, PGS-106.
- **Acceptance:**
  - [ ] A citation with no author renders without empty parentheses.
  - [ ] A highlight link shows the locator the highlight carries.
  - [ ] A deleted source shows a removed state with its last title.
  - [ ] A source title change never rewrites citation text.
- **Test plan:** citation format test with 4 field combinations; locator test; delete test; rename test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (link forms only); our citation rules.
- **Baseline:** [~] `sources` and `highlights` exist; no page can cite them.
- **Arabic and RTL:** A quoted Arabic passage keeps its own direction, the locator uses the interface numerals, and the citation line is isolated inside a Latin sentence.

### KNW-262 [ ] Link a page to an idea, a project or a quote

- **Parent / sub-features:** parent KNW-260. Children KNW-262.1 idea link, KNW-262.2 project link, KNW-262.3 quote link.
- **What it does:** A page can carry an idea, belong to a project, and quote a saved quote, and each of those objects shows the pages that reference it.
- **Rules and edge cases:**
  1. An idea link renders the idea text truncated to 120 characters and shows its stage (`seed`, `growing`, `validated`, `project`), so the state is visible in the page.
  2. A project link is a membership relation: the page belongs to the project, and the project shows the page in its page list, not only in a backlink panel.
  3. A page can belong to one project at a time and to many ideas, and a second project link replaces the first with a confirmation naming the current project.
  4. A quote link renders the quote text and its attribution, and the quote detail lists the pages that use it.
  5. Deleting an idea or a quote leaves a removed state with the last text, and deleting a project moves its pages to no project with a notice on each page.
  6. An idea that was promoted to a project keeps the idea link valid and shows a promoted state with a link to the project.
  7. The three kinds appear in the page information panel as three counts, so a page's connections are visible without opening three panels.
- **Data:** reuse `entity_links` with target kinds `idea`, `project`, `quote`, plus `note_links` unchanged for page to page.
- **API and events:** `POST /api/links/entity`; emits `entity_link.created`, `entity_link.replaced`.
- **UI:** an idea block with its stage, a project membership row with a replace confirmation, a quote block with attribution, and three counts in the information panel.
- **Repo placement:** `packages/core/src/knowledge-graph/entity-links.ts` (new), tests `packages/core/tests/entity-links-kinds.test.ts` (new).
- **Dependencies:** KNW-260, KNW-185, PGS-011.
- **Acceptance:**
  - [ ] An idea link shows its stage.
  - [ ] A second project link asks before replacing the first.
  - [ ] Deleting a project moves its pages with a notice on each.
  - [ ] A promoted idea shows a promoted state with a link to the project.
- **Test plan:** stage display test; project replace test; project delete test; promotion test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` for object kinds only; our single project rule.
- **Baseline:** [~] `ideas`, `projects` and `quotes` exist; no page links to them.
- **Arabic and RTL:** Idea and quote text keep their own direction, stages are localized words, and counts use the interface numerals.

### KNW-263 [ ] Link a task to a page, and a page to a task

- **Parent / sub-features:** parent KNW-260. Children KNW-263.1 task to page, KNW-263.2 page to task, KNW-263.3 completion and link state.
- **What it does:** A task can point at the page it is about, and a page can list tasks that reference it, so planning and writing stay connected without copying text between them.
- **Rules and edge cases:**
  1. A task stores one page reference, and the page shows the task in its tasks section with the task's status and due date.
  2. A page reference on a task is set from the task detail or by dropping a page on the task, and dropping a second page replaces the first with a confirmation.
  3. Completing a task does not remove the reference, and the page's task list shows completed tasks collapsed under a count.
  4. Deleting a page leaves the task with a removed page state and keeps the task alive, because a task can outlive the page it was about.
  5. Deleting a task removes it from the page list within one index cycle, and a stale list never shows a deleted task after a refresh.
  6. A recurring task keeps one page reference across occurrences, and each occurrence is shown with its own date in the page list.
  7. A task linked to a page the viewer cannot read shows the task with a restricted page label and no page link, so the task is still usable.
- **Data:** `tasks.page_id` nullable, or `entity_links` with source kind `task` and target kind `page`; the task schema is in `packages/db/src/schema.ts`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/tasks/[id]` with `{pageId}`; emits `task.page.linked`.
- **UI:** a page field on the task, a tasks section on the page with a completed group, a removed page state, and a restricted page label.
- **Repo placement:** `packages/core/src/tasks/page-link.ts` (new), handler `apps/web/src/server/handlers/tasks/[id]/route.ts` (new), tests `packages/core/tests/task-page-link.test.ts` (new).
- **Dependencies:** KNW-260, PGS-030, PGS-003.
- **Acceptance:**
  - [ ] A page lists tasks that reference it with status and due date.
  - [ ] A second page reference asks before replacing the first.
  - [ ] Deleting a page keeps the task with a removed page state.
  - [ ] A task on an unreadable page shows a restricted label and no link.
- **Test plan:** link and list test; replace test; page delete test; recurring task test; restricted page test.
- **Sources:** our design; `../research/todoist-inventory-01-task-workflow-recurrence.md` for task surfaces only, no rule adopted.
- **Baseline:** [~] tasks exist with no page reference; `packages/core/src/tasks/` holds the task logic.
- **Arabic and RTL:** Task titles keep their own direction, due dates follow the interface calendar and numerals, and the restricted label follows the interface language.

### KNW-264 [ ] Link a page to a lesson or a course

- **Parent / sub-features:** parent KNW-260. Children KNW-264.1 lesson link, KNW-264.2 course link, KNW-264.3 study state display.
- **What it does:** A page can attach to a lesson or a course, and the attached page shows the study state of that lesson or course, so notes carry their place in a curriculum.
- **Rules and edge cases:**
  1. A lesson link renders the lesson title with its course name, and the page shows the lesson's study state (not started, in progress, done) as a word.
  2. A course link renders the course title and the page appears in the course's materials list, not only in a backlink panel.
  3. A lesson that is part of a course shows the course name in the tooltip, so two lessons with the same title are distinguishable.
  4. A page can attach to one lesson and one course at a time, and a second attachment asks before replacing.
  5. Deleting a lesson leaves the page with a removed lesson state and keeps the writing, because notes about a lesson usually outlive the lesson row.
  6. The study state shown on the page is read only and is changed from the lesson or the course, and the page says where to change it.
  7. A lesson link counts as an outgoing link for analytics with the target kind `lesson`, and a course link is excluded from the link graph because a course is a container rather than a neighbour.
- **Data:** reuse `entity_links` with target kinds `lesson` and `course`.
- **API and events:** `POST /api/links/entity`; emits `entity_link.created`.
- **UI:** a lesson block with a study state word, a course row with a materials list, a replace confirmation, and a read only note on the state.
- **Repo placement:** `packages/core/src/knowledge-graph/curriculum-links.ts` (new), tests `packages/core/tests/curriculum-links.test.ts` (new).
- **Dependencies:** KNW-260, KNW-093, PGS-011.
- **Acceptance:**
  - [ ] A lesson link shows its study state as a word.
  - [ ] A page attached to a course appears in the course materials list.
  - [ ] A second attachment asks before replacing.
  - [ ] A course link is excluded from the link graph and a lesson link is included.
- **Test plan:** study state test; materials list test; replace test; graph inclusion test.
- **Sources:** `../research/obsidian-inventory-07-bases.md` for query surfaces only; our container rule.
- **Baseline:** [~] courses and lessons exist in the schema; no page attaches to them.
- **Arabic and RTL:** Lesson and course titles keep their own direction, study state words are localized, and the block follows the page direction.

### KNW-265 [ ] Mentioning a person, project or object in text

- **Parent / sub-features:** parent KNW-260. Children KNW-265.1 mention syntax, KNW-265.2 mention versus link, KNW-265.3 mention resolution.
- **What it does:** Typing an at sign and a name in a page creates a mention of a person or a project. A mention is a reference that renders with a chip and resolves to the object, and it is distinct from a link so the two can be counted separately.
- **Rules and edge cases:**
  1. The mention prefixes are the ones `mentionConfigSchema` already defines: people on by default and projects opt in, and the config is per workspace.
  2. A mention is stored as a reference with a target kind and id when it resolves, and as plain text when it does not, so an unresolved mention never silently becomes a link.
  3. The mention chip shows the display name and opens the object in a side panel, and the accessible name says "mention of" plus the name.
  4. A mention is counted separately from a link in the analytics, and the report shows mentions and links as two numbers, because a mention is not a claim about how two pages relate.
  5. An unknown name stays plain text unless the config says to highlight unknown names, in which case it renders with a distinct style and no target.
  6. Renaming a person or a project updates every resolved mention's chip text and never rewrites the typed name in a sentence that was not resolved.
  7. A mention inside a code span or a code block is never resolved, and the editor leaves it as text.
- **Data:** reuse `entity_links` with a `mention` flag, or a `mentions(id, source_page_id, target_kind, target_id, typed_name, line)` table. New migration, number assigned at implementation.
- **API and events:** `POST /api/mentions`; emits `mention.created`.
- **UI:** a mention chip with a side panel, a separate mention count, an unknown name style, and code span exclusion.
- **Repo placement:** `packages/core/src/knowledge-graph/mentions.ts` (exists for tasks, extended for pages), tests `packages/core/tests/page-mention-chips.test.ts` (new).
- **Dependencies:** KNW-164, KNW-260, KNW-180.
- **Acceptance:**
  - [ ] A resolved mention stores a kind and id; an unresolved one stays plain text.
  - [ ] Mentions and links are counted separately in the report.
  - [ ] A rename updates chips and never rewrites typed names.
  - [ ] A mention inside code is never resolved.
- **Test plan:** resolution test; count separation test; rename test; code span test; config off test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` for mention surfaces only; our separate count rule.
- **Baseline:** [~] `packages/core/src/tasks/mentions.ts` parses `@name` in task notes as plain text; there is no page mention and no chip.
- **Arabic and RTL:** A chip keeps its own direction inside the sentence, the prefix stays left to right, and a name in Arabic is not reordered around the at sign.

### KNW-266 [ ] Cross kind backlinks and reference panels

- **Parent / sub-features:** parent KNW-002. Children KNW-266.1 backlinks by kind, KNW-266.2 reference panel on an object, KNW-266.3 counts.
- **What it does:** Every object that can be referenced shows its referencing pages, grouped by kind, with the same panel layout a page uses, so a card, a source, an idea, a project and a lesson all answer where am I used.
- **Rules and edge cases:**
  1. The reference panel groups rows by source kind (page, task, board) and shows a count per group, with the page group open first.
  2. Each row shows the page title, the link type and the context, and opens the page at the line the reference sits on.
  3. A reference from a page the viewer cannot read is excluded and the count says visible rather than the total.
  4. An object with no references shows an empty state that names the object kind, not a zero table.
  5. The panel is the same component for every object kind, so a card and a source cannot drift apart in behaviour.
  6. A reference added from a board shows the board name as the source and opens the board at the node.
  7. The panel is available on the object detail screen and through the object's menu, and it is keyboard reachable in both places.
- **Data:** none new; reads `entity_links`.
- **API and events:** `GET /api/links/entity?targetKind=&targetId=`; emits `entity_links.viewed`.
- **UI:** a grouped reference panel with counts, rows with type and context, an empty state per kind, and a board source row.
- **Repo placement:** `apps/web/src/components/links/EntityReferences.tsx` (new), tests `apps/web/tests/entity-references.test.ts` (new).
- **Dependencies:** KNW-260, KNW-002, KNW-160.
- **Acceptance:**
  - [ ] Rows are grouped by source kind with counts.
  - [ ] A row opens the page at the reference line.
  - [ ] An unreadable source is excluded and the count says visible.
  - [ ] The same panel component serves every object kind.
- **Test plan:** grouping test with three source kinds; line open test; access test; empty state test.
- **Sources:** our design; `../research/obsidian-inventory-01-links.md` for backlink panel shape only.
- **Baseline:** [ ] no reference panel exists for any object.
- **Arabic and RTL:** Group headers follow the interface language, page titles keep their own direction, and counts use the interface numerals.

### KNW-267 [ ] Cross kind link validity and repair

- **Parent / sub-features:** parent KNW-187. Children KNW-267.1 missing target, KNW-267.2 kind change, KNW-267.3 repair rows.
- **What it does:** A reference whose target was deleted, converted or moved to another kind is reported in the repair list with the kind named, and each row offers the one action that fixes it.
- **Rules and edge cases:**
  1. A deleted target becomes a removed reference with the last known label, and the repair row offers create a new object of that kind or remove the reference.
  2. A converted object (an idea promoted to a project) keeps the reference valid through a recorded promotion, and the repair list is not involved.
  3. A reference whose kind no longer matches the stored id (a card id that is now a page id) is detected by the kind column and is never resolved to the wrong object, which is the reason the kind is stored at all.
  4. The repair list groups by cause and by target kind, and each row states the kind, because a card problem and a source problem need different fixes.
  5. Repair actions are one undo step per row and one per batch, with applied, skipped and failed counts.
  6. A reference to an object in a workspace the viewer cannot read is reported as restricted and offers only removal, not creation.
  7. The repair report never deletes a reference automatically, even when the target is gone for good, because the sentence around it may still be meaningful.
- **Data:** none new; `entity_links` carries the kind that makes detection possible.
- **API and events:** `GET /api/links/entity/repairs`, `POST /api/links/entity/repairs/apply`; emits `entity_link.repaired`.
- **UI:** a repair list grouped by cause and kind, per row actions, and a batch result line.
- **Repo placement:** `packages/core/src/knowledge-graph/entity-repair.ts` (new), tests `packages/core/tests/entity-repair.test.ts` (new).
- **Dependencies:** KNW-260, KNW-187, PGS-021.
- **Acceptance:**
  - [ ] A deleted target becomes a removed reference with its last label.
  - [ ] A kind mismatch is never resolved to the wrong object.
  - [ ] A restricted target offers removal only.
  - [ ] No reference is deleted automatically.
- **Test plan:** delete test per kind; kind mismatch test; restricted test; batch counts test.
- **Sources:** our design; `../research/obsidian-inventory-01c-c2-fix.md` for link validity only.
- **Baseline:** [ ] no cross kind reference exists, so no repair path exists.
- **Arabic and RTL:** Last known labels keep their own direction, kind names are localized, and counts use the interface numerals.

### KNW-268 [ ] Cross kind links in search and the graph

- **Parent / sub-features:** parent KNW-160. Children KNW-268.1 search, KNW-268.2 graph, KNW-268.3 filters.
- **What it does:** Search finds a reference by the object it points at, and the graph can include object nodes as a separate layer, so a page's connections to cards, sources and ideas are visible without mixing them into the page graph.
- **Rules and edge cases:**
  1. A search result for a page includes a match on a referenced object's title, and the snippet states that the match came from a referenced card, source or idea.
  2. The graph includes object nodes only when the object layer is switched on, and object nodes are drawn with a distinct shape and a legend entry.
  3. Object nodes are never counted in the page metrics (KNW-200), so turning the layer on does not change density or degree numbers.
  4. A filter can select the target kinds to include, and the selection is remembered per device.
  5. A reference to an object the viewer cannot read is absent from both search and the graph, and the count says visible.
  6. The graph's unresolved group includes references to deleted objects, labelled by kind, so a broken card reference is visible where broken page links are.
  7. The object layer is off by default, because most reading of the graph is about pages.
- **Data:** none new.
- **API and events:** reuse `GET /api/search` and `GET /api/graph` with `layers=objects`; emits `graph.layer.toggled`.
- **UI:** an object layer switch with a legend, a target kind filter, a search snippet naming the referenced object kind, and an unresolved group with kinds.
- **Repo placement:** `packages/core/src/knowledge-graph/object-layer.ts` (new), tests `packages/core/tests/object-layer.test.ts` (new).
- **Dependencies:** KNW-160, KNW-080, PGS-040.
- **Acceptance:**
  - [ ] Object nodes appear only with the layer on and use a distinct shape.
  - [ ] Page metrics do not change when the layer is on.
  - [ ] A search snippet states the referenced object kind.
  - [ ] The layer is off by default.
- **Test plan:** layer toggle test; metrics invariance test; search snippet test; filter persistence test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` for graph layers only; our default-off rule.
- **Baseline:** [~] `apps/web/app/graph/page.tsx` renders a page graph; there is no object layer.
- **Arabic and RTL:** Object titles keep their own direction, the legend follows the interface language, and node counts use the interface numerals.

### KNW-269 [ ] Cross kind link permissions

- **Parent / sub-features:** parent KNW-260. Children KNW-269.1 read rules, KNW-269.2 write rules, KNW-269.3 sharing a page with references.
- **What it does:** A reference does not grant access to its target. A page shared with someone shows a reference only when that person can read the target, and the page says a reference is restricted rather than hiding the sentence.
- **Rules and edge cases:**
  1. A reference to a target the viewer cannot read renders as restricted with the target kind and no title, so the sentence structure survives and the title does not leak.
  2. A shared page never reveals a target title through a tooltip, an accessible name or a search snippet, and the tests check all three.
  3. Creating a reference requires read access to the target; a user without it sees the picker without that object, and a direct request is refused with the reason.
  4. Removing a reference requires edit access to the source page only, so a person can always clean up a reference on a page they can edit.
  5. Sharing a page does not share its targets, and the share dialog states that referenced objects keep their own access.
  6. An object shared later makes an existing restricted reference readable on the next load without editing the page, because the check is at read time.
  7. A page exported while references are restricted writes the kind and a restricted marker, never the target title.
- **Data:** none new.
- **API and events:** none new; the read routes filter by viewer access.
- **UI:** a restricted reference with its kind, a picker filtered by access, a share dialog note, and an export marker.
- **Repo placement:** `packages/core/src/knowledge-graph/entity-access.ts` (new), tests `packages/core/tests/entity-access.test.ts` (new).
- **Dependencies:** KNW-260, PGS-021, KNW-266.
- **Acceptance:**
  - [ ] A restricted reference shows its kind and no title anywhere.
  - [ ] Creating a reference without read access is refused with the reason.
  - [ ] Sharing a page states that targets keep their own access.
  - [ ] An export writes a restricted marker, never a title.
- **Test plan:** three leak checks (tooltip, accessible name, snippet); picker filter test; share dialog test; export test.
- **Sources:** `../research/notion-inventory-04-sharing.md` for sharing surfaces only; our read time check.
- **Baseline:** [ ] no cross kind reference and no access filter exist.
- **Arabic and RTL:** The restricted marker follows the interface language and the kind name is localized, so no title direction is involved.

### KNW-270 [ ] Cross kind linking accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children KNW-270.1 references in text, KNW-270.2 panels, KNW-270.3 pickers.
- **What it does:** References, mention chips, reference panels and object pickers are operable and readable in both directions, with the kind, the target and the state exposed to assistive technology.
- **Rules and edge cases:**
  1. A reference in text is a link with an accessible name that names the kind and the target, and a restricted reference is a text span with the word restricted, not a dead link.
  2. A mention chip is a button with "mention of" plus the name, and Enter opens the side panel.
  3. A reference panel row exposes the source title, the source kind and the link type in one accessible name, with the context as a description.
  4. The object picker is a combobox with kind filter tabs, a result count and an active option announcement, and it never traps focus.
  5. Kind labels are localized words and never icons alone, so a card reference and a source reference are distinguishable by reading.
  6. Target titles, quote text and idea text keep their own direction inside panels that follow the interface direction.
  7. Counts of references and mentions use the interface numerals, and a grouped count is read as a number with its group name.
  8. At 200 percent zoom the reference panel rows wrap and the object picker stays on screen.
- **Data:** none.
- **API and events:** none.
- **UI:** link and button semantics with kind in the name, a combobox picker with tabs, localized kind labels, and a reflow rule.
- **Repo placement:** `apps/web/src/components/links/` (new components), tests `apps/web/tests/entity-links-a11y.test.ts` (new).
- **Dependencies:** KNW-260 to KNW-269, PGS-012.
- **Acceptance:**
  - [ ] A reference's accessible name carries its kind and target.
  - [ ] A restricted reference is not a dead link.
  - [ ] Kind labels are words, never icons alone.
  - [ ] At 200 percent zoom the picker stays on screen.
- **Test plan:** keyboard script for reference, chip, panel and picker; axe run; screen reader kind announcement check; zoom check.
- **Sources:** our design; `../research/capacities-inventory-01-core-model.md` for surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; none of these surfaces exist.
- **Arabic and RTL:** This entry is the direction contract for the file: own-direction target text inside interface-direction panels, and localized kind words with interface numerals.
