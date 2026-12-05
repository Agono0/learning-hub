# 05.06 Mind maps, constellation and knowledge space

**Status:** reachable - `apps/web/app/api/knowledge-space/route.ts` exists and the import graph reaches it; `apps/web/tests/routes-smoke.test.ts` imports it; not driven in a browser.

Three learning surfaces that draw relations: a mind map built from a Markdown outline, a constellation that traces mastery over a prerequisite graph, and a knowledge space studio built on knowledge space theory. Canvas boards are 05.02 and the note graph is 05.03.

Research: `../research/obsidian-inventory-04-graph.md` (graph layout and interaction, fetched 2026-11-29) and `../research/logseq-inventory-04-flashcards-whiteboards.md` (outlines to cards, AGPL, ideas only). Knowledge space theory claims follow the published work named on the studio page (Doignon and Falmagne 1985, 1999) as cited by the repo's own module documentation; no external page was fetched for this file, so those statements are marked unverified and describe only what the repo already implements.

Migration note: every entry below that needs a new table says "new migration, number assigned at implementation". Numbers are assigned when the work lands, not here.

## What exists

- Mind map page `apps/web/app/mindmap/page.tsx` (653 lines): an SVG radial layout, Markdown outline synchronization through `parseMarkdownOutline` and the `MindmapData` and `MindmapNode` types from `packages/core/src/visual`, and flashcard extraction into a deck. Storage is `mindmaps` (`packages/db/src/schema.ts` line 1498) with `title`, `nodes_json` and `edges_json`. Routes are `apps/web/app/api/mindmaps/route.ts` (list and create, title max 200 characters, `nodesJson` min length 2) and `apps/web/app/api/mindmaps/[id]/route.ts`. The editor component is `InteractiveMindmapStudio`.
- Constellation page `apps/web/app/constellation/page.tsx` (628 lines): a graph knowledge tracing view over a prerequisite DAG, force directed, arrows from prerequisite to dependent, colored by BKT mastery. Adding a concept or a prerequisite link goes through the server, which refuses cycles. Recording a pass or fail propagates belief and names the weakest prerequisite to review. Components are `ConstellationStudio` and types `ConstellationNode` and `ConstellationEdge` from `@learning-hub/core/knowledge-graph`.
- Knowledge space page `apps/web/app/knowledge-space/page.tsx` with `KnowledgeSpaceStudio`, and `apps/web/app/api/knowledge-space/route.ts` which lists canonical benchmark spaces (Algebra and data structures) and posts actions: Markovian adaptive assessment, belief posterior update, learner diagnosis, fringe computation, KST calibrated deck generation, well graded verification and curriculum structure audit. The core modules are `packages/core/src/knowledge-space/{canonical-spaces,closure,structure,well-graded,markov-engine,fsrs-integration,curriculum-bridge,surmise}.ts`.

### KNW-100 [~] Mind map from a Markdown outline

- **Parent / sub-features:** parent area 05. Children KNW-100.1 to KNW-100.3.
- **What it does:** A user types or pastes a Markdown outline and gets a mind map: the first heading is the center, each list item is a node, and nesting becomes parent and child links. Editing the map writes back to the outline and editing the outline redraws the map.
- **Rules and edge cases:**
  1. One source of truth: the outline is the stored form and the node graph is derived, so a hand edit to one side never silently discards the other.
  2. Heading levels and list depth both map to depth, and a mixed document (a heading then a list then a heading) keeps the reading order as sibling order.
  3. A node's text is the item's inline text with inline code and links preserved as plain text plus an optional link target.
  4. An empty outline produces a single center node with a placeholder title and a hint, never an error.
  5. A paste of more than 500 items asks for confirmation with the count, because a map that large is unreadable and slow.
  6. Duplicate sibling text is allowed and each occurrence is a distinct node keyed by its position path.
  7. Switching a node to a card (KNW-101) does not change its position in the outline.
- **Data:** `mindmaps` keeps `title`, `outline` (new column) and the derived `nodes_json` and `edges_json`. New migration, number assigned at implementation.
- **API and events:** `POST /api/mindmaps` and `PATCH /api/mindmaps/[id]` accept `{title, outline}`; the response carries the derived nodes and edges. Emits `mindmap.updated`.
- **UI:** a two pane editor with the outline on one side and the map on the other, a sync indicator, and a conflict notice when both sides changed.
- **Repo placement:** parser reuse of `packages/core/src/visual/index.ts` (exists, extend with `outlineToGraph`), page `apps/web/app/mindmap/page.tsx` (exists, extend), tests `packages/core/tests/outline-to-graph.test.ts` (new).
- **Dependencies:** LRN-001 (cards), BLK-001.
- **Acceptance:**
  - [ ] Round tripping an outline through the map returns the same outline.
  - [ ] A mixed heading and list document keeps reading order as sibling order.
  - [ ] An empty outline shows a center node and a hint.
  - [ ] 500 or more items require confirmation.
- **Test plan:** unit test with ten outline fixtures including mixed structures; round trip test; large outline confirmation test.
- **Sources:** `../research/logseq-inventory-04-flashcards-whiteboards.md` (outline to cards and boards, AGPL, ideas only), repo `apps/web/app/mindmap/page.tsx` (verified).
- **Baseline:** [~] the mind map page parses a Markdown outline and renders a radial SVG with stored `nodesJson` and `edgesJson`, with no outline column and no two way sync.
- **Arabic and RTL:** Node text renders in its own direction, and the radial layout places the first branch at the reading start, so an RTL map grows to the right first. Arabic outline indentation uses spaces as typed and is not reordered.

### KNW-101 [ ] Node to card extraction

- **Parent / sub-features:** parent KNW-100. Children KNW-101.1 to KNW-101.2.
- **What it does:** Any node can become a flashcard: the node text is the front, a child node or a note is the back, and the card is created in a chosen deck while the map keeps a link to it.
- **Rules and edge cases:**
  1. The default back is the node's child list joined by line breaks, and a node with no children asks for the back text before creating.
  2. Extraction is idempotent per node: extracting twice updates the existing card instead of creating a second, and the map shows a card badge.
  3. A card deleted outside the map leaves the badge in a "card deleted" state with a re-extract action.
  4. The deck choice is remembered per map, so a second extraction goes to the same deck without asking.
  5. A node whose text exceeds the card field limit is refused with the limit stated, and the map does not create a partial card.
  6. Extracting a whole subtree asks for confirmation with the count and creates one card per leaf, not one per node.
  7. Card creation respects the deck's own settings (delayed feedback, retention override) because the card is a normal card.
- **Data:** a link row `mindmap_node_cards(mindmap_id, node_path, card_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/mindmaps/[id]/extract` with `{node_paths[], deck_id}`; emits `card.created`.
- **UI:** a per node menu with extract, a card badge, and a bulk extract action on a selected subtree.
- **Repo placement:** `packages/core/src/mindmap/extract.ts` (new), tests `packages/core/tests/mindmap-extract.test.ts` (new).
- **Dependencies:** KNW-100, LRN-001.
- **Acceptance:**
  - [ ] Extracting twice updates rather than duplicates.
  - [ ] A deleted card leaves a recoverable badge.
  - [ ] A subtree extraction creates one card per leaf.
  - [ ] The deck choice is remembered per map.
- **Test plan:** idempotency test; deleted card recovery test; field limit test.
- **Sources:** repo `apps/web/app/mindmap/page.tsx` (verified), `../research/logseq-inventory-04-flashcards-whiteboards.md` (ideas only, AGPL).
- **Baseline:** [~] the page extracts cards into a deck with no per node link and no idempotency guarantee.
- **Arabic and RTL:** Front and back text keep their own direction, and a mixed Arabic and English node stores both directions with the first strong character deciding.

### KNW-102 [ ] Mind map layout and editing

- **Parent / sub-features:** parent KNW-100. Children KNW-102.1 to KNW-102.2.
- **What it does:** The map lays out radially by default with alternate layouts available (tree left to right, tree top to bottom, outline list), and the user can drag a node to adjust its angle and pin it.
- **Rules and edge cases:**
  1. The radial layout assigns each branch an angular slice proportional to its leaf count, so a heavy branch gets more room and labels do not collide.
  2. A pinned node keeps its angle across relayouts and across reloads when the map is saved, and a "clear pins" action restores automatic placement.
  3. A label longer than 40 characters wraps to at most three lines and then truncates with a tooltip holding the full text.
  4. Collapsing a node hides its descendants and shows a count, and the layout closes the gap rather than leaving an empty slice.
  5. Switching layout is instant and does not change the outline or the node order.
  6. A map over 300 nodes switches to the outline list layout automatically with a notice, because radial labels overlap beyond that size.
  7. Dragging a node never changes parentage; re-parenting is an outline edit or a drag onto another node with a modifier.
- **Data:** `pins` in the stored map JSON.
- **API and events:** layout and pins save with the map.
- **UI:** a layout selector, drag handles on nodes, a collapse control per node, and a clear pins action.
- **Repo placement:** `packages/core/src/mindmap/layout.ts` (new), tests `packages/core/tests/mindmap-layout.test.ts` (new).
- **Dependencies:** KNW-100.
- **Acceptance:**
  - [ ] Angular slices are proportional to leaf count.
  - [ ] A pinned node keeps its angle across reloads.
  - [ ] Over 300 nodes the map switches to the list layout with a notice.
  - [ ] Dragging never changes parentage.
- **Test plan:** unit test for slice proportions on uneven branches; label wrapping test at 40, 80 and 200 characters; layout switch test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (layout controls, verified at the claim level).
- **Baseline:** [~] a radial SVG layout exists with no layout choice, pins or collapse.
- **Arabic and RTL:** The first branch grows toward the reading start, labels wrap at word boundaries in Arabic without breaking inside a letter join, and the tree left to right layout mirrors in RTL.

### KNW-103 [~] Constellation: mastery over prerequisites

- **Parent / sub-features:** parent KNW-010. Children KNW-103.1 to KNW-103.3.
- **What it does:** The constellation draws concepts as stars and prerequisites as arrows from the prerequisite to the dependent, colored by the learner's mastery estimate. It is the mastery view of the knowledge graph, not the note link graph.
- **Rules and edge cases:**
  1. A concept's color follows mastery bands with fixed thresholds, and the legend states the bands and the exact percentage on hover.
  2. A concept with no practice data is drawn hollow and labeled "no data", never as zero mastery, because the two mean different things.
  3. Adding a prerequisite that would create a cycle is refused by the server with the chain shown, matching `willCreateCycle` in `packages/core/src/knowledge-graph`.
  4. The layout places prerequisites above their dependents in the layered mode, and the force mode keeps the same arrow direction.
  5. Selecting a concept highlights its direct prerequisites and dependents and dims the rest, and the dimming is not the only cue because a list panel names them.
  6. A concept with more than 20 prerequisites groups them behind a "20 more" node that expands on click.
  7. The constellation reads the same concept and edge tables as the graph view, so adding a concept in one surface shows in the other without a refresh.
- **Data:** concept nodes and prerequisite edges as already stored by `packages/core/src/knowledge-graph/types.ts` (`conceptNodeSchema`, `prerequisiteEdgeSchema`).
- **API and events:** `GET /api/graph?kinds=skill` and the concept endpoints used by the page; emits `concept.created`, `edge.created`.
- **UI:** a canvas with stars, a legend for mastery bands, a side list of selected neighbors, and a concept inspector.
- **Repo placement:** page `apps/web/app/constellation/page.tsx` (exists, extend), core `packages/core/src/knowledge-graph/traversal.ts` (exists).
- **Dependencies:** KNW-080, LRN BKT.
- **Acceptance:**
  - [ ] A concept without practice data is hollow and labeled, not colored as zero.
  - [ ] A cycle is refused with the chain shown.
  - [ ] Selecting a concept dims others and names its neighbors in the list.
  - [ ] A concept added in the graph view appears here without a refresh.
- **Test plan:** unit test for mastery band thresholds; cycle refusal test; cross surface consistency test.
- **Sources:** repo `apps/web/app/constellation/page.tsx` and `packages/core/src/knowledge-graph` (verified at commit 37105ab).
- **Baseline:** [~] the constellation exists with BKT coloring and server side cycle refusal, without the bands legend, hollow no data state or neighbor list.
- **Arabic and RTL:** Concept names render in their own direction in the inspector and list, and the layered layout keeps prerequisites above dependents in both directions.

### KNW-104 [ ] Recording a result and root cause diagnosis

- **Parent / sub-features:** parent KNW-103. Children KNW-104.1 to KNW-104.2.
- **What it does:** Recording a pass or fail on a concept updates its belief and propagates through the prerequisite graph. A failure names the weakest prerequisite to review first, which is the root cause path rather than the nearest node.
- **Rules and edge cases:**
  1. Propagation uses the stored edge strength, and an edge with strength below 0.2 does not propagate a failure, so a weak relation does not drag a strong concept down.
  2. The diagnosis names at most three prerequisites ordered by lowest mastery, and each is linked to its practice surface.
  3. When no prerequisite has practice data, the panel says so instead of inventing a verdict, matching the existing remedial check behavior.
  4. Recording a result twice in one minute for the same concept asks for confirmation, because a double tap should not double count.
  5. A result recorded offline is queued and applied on sync in order, and the panel marks the belief as pending.
  6. The panel shows the belief before and after the update as two numbers with the delta, so a user can see what changed.
  7. Undo of a result restores the previous belief and is available for ten seconds in the panel.
- **Data:** belief values per concept as already stored; a `concept_results(id, concept_id, result, at, applied)` queue row for offline use. New migration, number assigned at implementation.
- **API and events:** `POST /api/constellation/result` with `{concept_id, result}`; the remedial check reuses `GET /api/curriculum/graph/remedial` (exists).
- **UI:** a pass and fail control in the inspector, a diagnosis panel, a before and after belief line, and an undo toast.
- **Repo placement:** `packages/core/src/knowledge-graph/propagate.ts` (new), page extension in `apps/web/app/constellation/page.tsx`, tests `packages/core/tests/propagate.test.ts` (new).
- **Dependencies:** KNW-103, LRN BKT.
- **Acceptance:**
  - [ ] An edge below 0.2 strength does not propagate a failure.
  - [ ] The diagnosis lists at most three prerequisites ordered by mastery.
  - [ ] No practice data produces a stated message, not a verdict.
  - [ ] Undo restores the previous belief within ten seconds.
- **Test plan:** propagation test on a five node chain with mixed strengths; diagnosis ordering test; offline queue test.
- **Sources:** repo `apps/web/app/constellation/page.tsx` and the remedial endpoint (verified).
- **Baseline:** [~] pass and fail propagation and a weakest prerequisite diagnosis exist; there is no before and after display, undo or offline queue.
- **Arabic and RTL:** Concept names in the diagnosis render in their own direction, and percentages follow the numeral setting.

### KNW-105 [~] Knowledge space studio: canonical spaces

- **Parent / sub-features:** parent area 05. Children KNW-105.1 to KNW-105.2.
- **What it does:** The studio lists canonical benchmark knowledge spaces (currently Algebra and data structures) and lets a user pick one to run an adaptive assessment against. Each space is a set of knowledge states, not a list of topics.
- **Rules and edge cases:**
  1. A canonical space is read only; a user can copy it into a workspace space before editing, and the copy records its source and version.
  2. A space declares its items, its states and its surmise relation, and the studio refuses to run if any state references an item that is not declared.
  3. The studio shows the space size (items, states, relation density) before starting, so a user knows what they are entering.
  4. A canonical space version change never mutates an existing session; a session keeps the version it started with.
  5. An empty or single state space is refused with a message, because an assessment over it cannot discriminate.
  6. Two canonical spaces with the same name are impossible, and the list is sorted by name.
  7. The studio never implies a psychometric guarantee: the description states that the canonical spaces are teaching benchmarks, not validated instruments.
- **Data:** canonical spaces as code constants in `packages/core/src/knowledge-space/canonical-spaces.ts`; workspace copies in `knowledge_spaces(id, workspace_id, name, items JSON, states JSON, relation JSON, source_version)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/knowledge-space` lists canonical spaces (exists); `POST /api/knowledge-space` with the copy action.
- **UI:** a space list with size badges, a copy action, and a start assessment action.
- **Repo placement:** page `apps/web/app/knowledge-space/page.tsx` (exists, extend), core `packages/core/src/knowledge-space/canonical-spaces.ts` (exists).
- **Dependencies:** KNW-106.
- **Acceptance:**
  - [ ] A canonical space cannot be edited in place.
  - [ ] A state referencing an undeclared item blocks the start with the item named.
  - [ ] A session keeps the version it started with.
  - [ ] A single state space is refused with a message.
- **Test plan:** unit test for space validation; version pinning test; UI test for the refusal messages.
- **Sources:** repo `packages/core/src/knowledge-space` and `apps/web/app/api/knowledge-space/route.ts` (verified). Knowledge space theory statements are unverified externally and describe only what the repo implements.
- **Baseline:** [~] two canonical spaces are listed and the studio runs actions; there is no copy, version pin or validation message.
- **Arabic and RTL:** Space and item names render in their own direction, and the studio chrome follows the interface direction.

### KNW-106 [ ] Adaptive assessment session

- **Parent / sub-features:** parent KNW-105. Children KNW-106.1 to KNW-106.2.
- **What it does:** An assessment asks one item at a time, updates a belief over knowledge states after each answer, and stops when the belief is concentrated enough or the item budget is spent. The user sees progress and can stop at any time.
- **Rules and edge cases:**
  1. The next item is chosen by maximum information gain over the current belief, and when two items tie the earlier one in curriculum order wins so the session is deterministic.
  2. The stop rule is a belief concentration threshold or a maximum item count, and both are stated at the start.
  3. A session can be paused and resumed, and the belief and item history persist with it.
  4. Answering "I do not know" is a distinct response from an incorrect answer, and it updates the belief with its own likelihood rather than counting as wrong.
  5. The session never repeats an item, and a skipped item is recorded as skipped rather than answered.
  6. A session with fewer than five answered items produces a result labeled provisional, and the studio says so.
  7. Every session stores its item order and answers so a result can be recomputed and audited later.
- **Data:** `assessment_sessions(id, space_id, belief JSON, items_asked JSON, answers JSON, state, started_at, ended_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/knowledge-space` with `action: 'session.start' | 'session.answer' | 'session.stop'`; emits `assessment.updated`.
- **UI:** one item at a time, a progress line, pause and stop controls, and a result screen with the provisional label when it applies.
- **Repo placement:** engine `packages/core/src/knowledge-space/markov-engine.ts` (exists, extend), session store `packages/core/src/knowledge-space/session.ts` (new), tests `packages/core/tests/kst-session.test.ts` (new).
- **Dependencies:** KNW-105.
- **Acceptance:**
  - [ ] Ties in information gain resolve by curriculum order.
  - [ ] "I do not know" is recorded separately from incorrect.
  - [ ] An item is never repeated in one session.
  - [ ] Under five answers the result is labeled provisional.
- **Test plan:** deterministic session test with a fixed belief; resume test; audit test that recomputes a result from stored answers.
- **Sources:** repo `packages/core/src/knowledge-space/markov-engine.ts` (verified). Externally unverified theory claims are not adopted as requirements.
- **Baseline:** [~] a Markovian session and belief update exist as core functions; there is no session store, pause or audit trail.
- **Arabic and RTL:** Item text renders in its own direction, and answer buttons mirror so the first answer sits at the reading start.

### KNW-107 [ ] Fringes and learning readiness

- **Parent / sub-features:** parent KNW-106. Children KNW-107.1 to KNW-107.2.
- **What it does:** From the current belief, the studio computes the fringe: the items the learner is ready to learn next, which are the outer edge of their current knowledge state. The fringe is shown as a short list with reasons.
- **Rules and edge cases:**
  1. The fringe is derived from the surmise relation, so an item appears only when its prerequisites are believed known.
  2. Each fringe item states which prerequisite made it ready, and a prerequisite with low confidence is shown as a weaker reason.
  3. The fringe is capped at ten items with a "show all" action, ordered by expected learning gain.
  4. A learner with no known items gets the space's minimal states as the fringe, and the panel explains that this is the starting edge.
  5. A fringe item already practiced today is deprioritized but not removed, with a chip stating the practice.
  6. The fringe never includes an item the learner has already mastered, unless the mastery belief has dropped below the band, in which case it is labeled a refresh.
  7. Changing the belief by recording a result recomputes the fringe immediately.
- **Data:** derived from the session belief and the space relation; nothing new stored.
- **API and events:** `POST /api/knowledge-space` with `action: 'fringe'` (exists as `computeFringes`).
- **UI:** a fringe panel with reasons, a show all action, and a start practice action per item.
- **Repo placement:** `packages/core/src/knowledge-space/closure.ts` (exists, extend), tests `packages/core/tests/kst-fringe.test.ts` (new).
- **Dependencies:** KNW-106.
- **Acceptance:**
  - [ ] An item appears only when its prerequisites are believed known.
  - [ ] Each item names its prerequisite reason.
  - [ ] A no knowledge learner gets the minimal states as the fringe.
  - [ ] Recording a result recomputes the fringe immediately.
- **Test plan:** unit test on a chain space and a branching space; reason quality test; recompute test.
- **Sources:** repo `packages/core/src/knowledge-space/closure.ts` (verified).
- **Baseline:** [~] `computeFringes` exists in core and is reachable from the API; there is no panel, reasons or cap.
- **Arabic and RTL:** Item names render in their own direction, and the reason sentence bidi isolates the item name inside the interface language.

### KNW-108 [ ] Well graded structure audit

- **Parent / sub-features:** parent KNW-105. Children KNW-108.1 to KNW-108.2.
- **What it does:** The studio checks whether a knowledge space is well graded: that any state can be reached from any smaller state one item at a time. The audit lists violations with the exact pair of states.
- **Rules and edge cases:**
  1. A violation names the two states and the missing intermediate step, so the fix is concrete.
  2. The audit runs on a copy, and the result is advisory: a space that fails the audit can still be used, with a warning at session start.
  3. An audit over a space with more than 10,000 states is refused with the count, because the check is exponential in the general case.
  4. The audit reports coverage as a percentage of state pairs that satisfy the graded property.
  5. Re-running the audit after an edit replaces the previous result and keeps a history of the last five runs.
  6. The curriculum structure audit (units, lessons, prerequisites) runs separately and reports its own findings, never merged into the space audit.
  7. A passing audit is stated plainly, without claiming that the space is pedagogically good, only that it is well graded.
- **Data:** audit results in `space_audits(id, space_id, kind, passed, violations JSON, coverage, at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/knowledge-space` with `action: 'audit'` (exists as `verifyWellGradedStructure` and `auditCurriculumStructure`).
- **UI:** an audit panel with pass or fail, a violation list, coverage, and a history of the last five runs.
- **Repo placement:** `packages/core/src/knowledge-space/well-graded.ts` (exists, extend), tests `packages/core/tests/kst-well-graded.test.ts` (new).
- **Dependencies:** KNW-105.
- **Acceptance:**
  - [ ] A violation names both states and the missing step.
  - [ ] A failing space still runs a session with a warning.
  - [ ] A space over 10,000 states is refused with the count.
  - [ ] The two audit kinds never merge their findings.
- **Test plan:** unit test with a deliberately broken space; coverage calculation test; history retention test.
- **Sources:** repo `packages/core/src/knowledge-space/well-graded.ts` (verified).
- **Baseline:** [~] `verifyWellGradedStructure` and `auditCurriculumStructure` exist in core; there is no audit panel or history.
- **Arabic and RTL:** Audit messages are localized, and state labels built from item names render each name in its own direction.

### KNW-109 [ ] KST calibrated deck generation

- **Parent / sub-features:** parent KNW-106. Children KNW-109.1 to KNW-109.2.
- **What it does:** The studio turns a knowledge space plus a learner's fringe into a review deck, so practice targets the items the learner is ready for and the prerequisites behind them.
- **Rules and edge cases:**
  1. Generation creates one deck per session, named after the space and the date, and never adds to an existing deck silently.
  2. The deck includes fringe items and the prerequisites they depend on, weighted so the fringe dominates, and the mix is stated before creating.
  3. A deck over 200 cards asks for confirmation with the count.
  4. Cards are created from the space's item content; an item with no card content is skipped and listed in the generation report.
  5. Regenerating for the same session updates the existing deck's cards by item id rather than duplicating them.
  6. The generated deck carries a marker so the review surface can show that it came from a knowledge space and link back.
  7. Deleting the session does not delete the deck, because a deck is the learner's own study material after generation.
- **Data:** link row `kst_decks(session_id, deck_id, item_ids JSON, at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/knowledge-space` with `action: 'generate-deck'` (exists as `generateKSTCalibratedDeck`); emits `deck.created`.
- **UI:** a generation panel with the mix summary, a confirm step, and a report for skipped items.
- **Repo placement:** `packages/core/src/knowledge-space/fsrs-integration.ts` (exists, extend), tests `packages/core/tests/kst-deck.test.ts` (new).
- **Dependencies:** KNW-107, LRN FSRS.
- **Acceptance:**
  - [ ] One deck per session, named with the space and date.
  - [ ] The mix is stated before creating.
  - [ ] Regeneration updates by item id without duplicates.
  - [ ] Deleting the session keeps the deck.
- **Test plan:** generation mix test; regeneration idempotency test; skip reporting test.
- **Sources:** repo `packages/core/src/knowledge-space/fsrs-integration.ts` (verified).
- **Baseline:** [~] `generateKSTCalibratedDeck` exists in core; there is no deck marker, confirmation or report.
- **Arabic and RTL:** Deck names include the space name in its own direction, and card content keeps each item's direction.

### KNW-110 [ ] Curriculum bridge

- **Parent / sub-features:** parent KNW-105. Children KNW-110.1 to KNW-110.2.
- **What it does:** A knowledge space can be projected onto a course: items map to lessons, the surmise relation maps to lesson prerequisites, and the studio reports where the two disagree.
- **Rules and edge cases:**
  1. Mapping is explicit per item, with a suggested mapping based on title similarity that the user confirms, never an automatic silent mapping.
  2. An unmapped item is reported and blocks a full projection until the user maps it or marks it as not taught in this course.
  3. A lesson that no item maps to is reported as uncovered, which is usually a real curriculum gap.
  4. A prerequisite in the course that contradicts the surmise relation is reported with both directions shown.
  5. The projection is read only against the course; it never edits lessons or their order.
  6. Re-running the projection after a course edit shows a diff of what changed in the mapping.
  7. A course with more than 500 lessons is refused with the count, because the mapping UI becomes unusable.
- **Data:** `space_course_maps(space_id, course_id, item_to_lesson JSON, confirmed_by, at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/knowledge-space` with `action: 'map-course'` (exists as `auditCurriculumStructure` and `curriculum-bridge`).
- **UI:** a mapping table with suggestions, confirm per row, a confirm all action, and a report of gaps.
- **Repo placement:** `packages/core/src/knowledge-space/curriculum-bridge.ts` (exists, extend), tests `packages/core/tests/kst-curriculum.test.ts` (new).
- **Dependencies:** KNW-105, LRN courses.
- **Acceptance:**
  - [ ] Suggestions require confirmation per row.
  - [ ] An unmapped item blocks full projection until resolved.
  - [ ] Contradictions show both directions.
  - [ ] The projection never edits a lesson.
- **Test plan:** mapping test with an unmapped item; contradiction test; diff test after a course edit.
- **Sources:** repo `packages/core/src/knowledge-space/curriculum-bridge.ts` (verified).
- **Baseline:** [~] the bridge module and a structure audit exist; there is no mapping table, confirmation flow or diff.
- **Arabic and RTL:** Lesson and item names render in their own direction in the mapping table, and the table follows the interface direction.

### KNW-111 [ ] Knowledge space limits, performance and states

- **Parent / sub-features:** parent KNW-105. Children KNW-111.1 to KNW-111.2.
- **What it does:** The studio states its limits and every state it can be in: loading, empty, invalid space, over limit, audit failed, session in progress and error. Each state offers a next action.
- **Rules and edge cases:**
  1. Limits: 200 items, 10,000 states and 20 concurrent sessions per workspace, each stated when a request exceeds it.
  2. A belief update on a 10,000 state space completes in under 300 ms on the reference profile, and the UI shows a busy state rather than freezing.
  3. An invalid space (a state with an undeclared item, or a relation that is not a partial order) shows the validation finding and a fix suggestion.
  4. A failed audit shows a warning banner that persists into the session start screen until dismissed, and the dismissal is per session.
  5. An error keeps the last valid view and offers retry, and never leaves a half updated belief on screen.
  6. An empty workspace shows the canonical spaces as starting points.
  7. The session in progress state is preserved on reload and offers resume or discard with the answered count.
- **Data:** none beyond the session and audit rows.
- **API and events:** none.
- **UI:** state panels with one action each, a busy indicator on belief updates, and a resume banner.
- **Repo placement:** `apps/web/src/components/knowledge-space/States.tsx` (new), tests `apps/web/tests/kst-states.test.ts` (new).
- **Dependencies:** KNW-106, KNW-108.
- **Acceptance:**
  - [ ] Each limit is stated when exceeded.
  - [ ] A belief update on 10,000 states completes within 300 ms on the reference profile.
  - [ ] An invalid relation is reported as not a partial order.
  - [ ] A reload mid session offers resume with the answered count.
- **Test plan:** performance test at 10,000 states; invalid relation fixture; reload resume test.
- **Sources:** repo `packages/core/src/knowledge-space` (verified). The numeric limits are `proposal` values.
- **Baseline:** [ ] the studio has no stated limits and no distinct state panels.
- **Arabic and RTL:** State copy follows the interface language and direction, and counts use the numeral setting.

### KNW-112 [ ] Studio accessibility and RTL

- **Parent / sub-features:** parent KNW-105. Children KNW-112.1 to KNW-112.2.
- **What it does:** The three surfaces in this file are usable without a pointer and readable by a screen reader, and the Arabic behavior is stated per surface rather than left to the browser.
- **Rules and edge cases:**
  1. The mind map exposes an outline list as the primary navigation for assistive technology, and the SVG is marked decorative once that list exists.
  2. The constellation exposes its nodes and edges as a table with the same filters, and the canvas is decorative once the table exists.
  3. Mastery colors are paired with a text state in every surface, so color is never the only cue.
  4. The assessment session announces the new item, the progress position and the result on change, once each, and never announces the belief numbers on every answer.
  5. In RTL the mind map's first branch grows to the right, the constellation's layered order stays prerequisite above dependent, and the studio's panels mirror.
  6. Arabic item text keeps its diacritics and uses a font with full coverage before any fallback, and numbers follow the numeral setting.
  7. Reduced motion stops the constellation simulation from animating and settles the layout in one pass.
- **Data:** none.
- **API and events:** none.
- **UI:** outline list for the map, table for the constellation, live region for the session, mirrored panels in RTL.
- **Repo placement:** `packages/core/src/a11y` (extend), tests `apps/web/tests/learning-surfaces-a11y.test.ts` (new).
- **Dependencies:** KNW-100, KNW-103, KNW-106, PGS-012.
- **Acceptance:**
  - [ ] The map and the constellation each have a non canvas equivalent.
  - [ ] Color is never the only cue for mastery.
  - [ ] The session announces item and progress once each.
  - [ ] Reduced motion settles the constellation without animation.
- **Test plan:** axe pass on all three pages; screen reader script for a full assessment; RTL visual check of all three.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility, verified at the claim level), `../research/gap3-rtl-arabic-locale.md` (RTL, verified at the claim level).
- **Baseline:** [ ] none of the three surfaces has a non canvas equivalent or a live region.
- **Arabic and RTL:** This entry is the direction authority for the three surfaces: mirrored panels, preserved branch growth direction, diacritics kept, numeral setting honored, and reduced motion respected.
