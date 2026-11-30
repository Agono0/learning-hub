# 05.26 Knowledge space authoring

Authoring the prerequisite structure of a subject: skills, the order between them, validation of the structure, and how a person or a teacher edits it. KNW-070 to 094 own the knowledge space math and the study use. This file owns the authoring surface and validation rules.

Research: `../research/audit-learning-ink.md` (learning structures), `../research/obsidian-inventory-04-graph.md` (graph editing), `../research/anytype-inventory-02-queries-collections-views-graph.md` (relations as structure). Behavior sources only. No vendor adaptive engine is copied.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/core/src/knowledge-graph/traversal.ts` exports traversal helpers. There is no authoring UI for prerequisites and no stored structure beyond note links.

### KNW-400 [ ] Skill nodes and prerequisite edges

- **Parent / sub-features:** parent KNW-400. Children .1 node, .2 edge, .3 ids.
- **What it does:** A subject is a set of skill nodes joined by prerequisite edges.
- **Rules and edge cases:**
  1. A node has a title up to 120 characters, a description up to 1000, and a stable id never reused.
  2. An edge reads A is needed before B and is stored as a directed pair.
  3. A node can link to pages, cards and sources that teach or test it.
  4. A subject holds up to 2000 nodes and 8000 edges.
  5. Self edges and duplicate edges are refused.
  6. Edges that skip a level, where a longer path already exists, are flagged as redundant but kept until removed.
  7. Deleting a node asks what to do with its edges: reconnect parents to children or remove.
  8. Node titles are unique within a subject by normalized form.
- **Data:** `skill_nodes(id, subject_id, title, description)` and `skill_edges(subject_id, from_id, to_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/subjects/[id]/nodes`, `POST /api/subjects/[id]/edges`; emits `skill.changed`.
- **UI:** a graph editor and a list editor.
- **Repo placement:** `apps/web/src/components/subjects/SkillEditor.tsx` (new).
- **Dependencies:** KNW-070.
- **Acceptance:**
  - [ ] Self and duplicate edges are refused.
  - [ ] Redundant edges are flagged.
  - [ ] Delete asks about reconnect.
- **Test plan:** edge rule tests; limit tests.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our validation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Titles keep script; the editor mirrors.

### KNW-401 [ ] Cycle and consistency checks

- **Parent / sub-features:** parent KNW-400. Children .1 cycle, .2 isolated, .3 report.
- **What it does:** The editor checks that the structure is valid before it is used for study.
- **Rules and edge cases:**
  1. A cycle is refused at edge creation and the message names the nodes that would form the loop.
  2. A node with no edges is flagged as isolated.
  3. A node with more than 12 direct prerequisites is flagged as heavy.
  4. A root is a node with no prerequisites; a subject needs at least 1 root.
  5. A subject with unreachable nodes from any root cannot be published to learners and lists them.
  6. The check runs on every edit within 200 ms for 2000 nodes.
  7. The report lists problems with a jump action.
  8. Warnings do not block saving; only cycles and missing roots block publishing.
- **Data:** none new.
- **API and events:** `GET /api/subjects/[id]/check`.
- **UI:** a check panel.
- **Repo placement:** `packages/core/src/knowledge-graph/validate.ts` (new).
- **Dependencies:** KNW-400.
- **Acceptance:**
  - [ ] Cycles are refused.
  - [ ] Publishing needs a root.
  - [ ] Check runs in 200 ms.
- **Test plan:** cycle fixtures; performance test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our validation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Reports are translated.

### KNW-402 [ ] Bulk authoring from text

- **Parent / sub-features:** parent KNW-400. Children .1 outline, .2 csv, .3 preview.
- **What it does:** A subject can be built from an indented outline or a CSV.
- **Rules and edge cases:**
  1. An indented outline makes each line a node, and indentation makes the node a prerequisite of its children.
  2. A CSV has columns title, prerequisites separated by a semicolon, and description.
  3. A prerequisite name that matches no node creates a new node and lists it in the preview.
  4. The preview shows counts of new nodes, edges and problems before anything is written.
  5. Import is refused if it would create a cycle, and names the first cycle.
  6. Import refuses over 2000 nodes.
  7. Names match by normalized form.
  8. Import is one job with undo for 10 minutes.
- **Data:** none new.
- **API and events:** `POST /api/subjects/[id]/import`; emits `subject.imported`.
- **UI:** an import dialog with a preview.
- **Repo placement:** `packages/core/src/knowledge-graph/bulk.ts` (new).
- **Dependencies:** KNW-400, KNW-401.
- **Acceptance:**
  - [ ] Preview before write.
  - [ ] Cycles refuse import.
  - [ ] Undo lasts 10 minutes.
- **Test plan:** outline fixtures; CSV fixtures; cycle test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our validation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark; Arabic names normalize before matching.

### KNW-403 [ ] Teacher review and versions

- **Parent / sub-features:** parent KNW-400. Children .1 draft, .2 publish, .3 version.
- **What it does:** A structure moves from draft to published with versions.
- **Rules and edge cases:**
  1. A structure has draft and published states, and learners see only the published one.
  2. Publishing needs the checks of KNW-401 to pass and saves a numbered version.
  3. A change to a published structure is made on a draft and published again.
  4. Learner progress is kept by node id across versions.
  5. A node removed in a new version moves its progress to an archived list.
  6. A version list shows the number, time, author and change counts.
  7. A version can be restored as a new draft.
  8. A published structure shows its version number to learners.
- **Data:** `subject_versions(subject_id, version, payload, created_by, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/subjects/[id]/publish`; emits `subject.published`.
- **UI:** a publish dialog and version list.
- **Repo placement:** `apps/web/src/components/subjects/Publish.tsx` (new).
- **Dependencies:** KNW-400, KNW-401.
- **Acceptance:**
  - [ ] Learners see published only.
  - [ ] Progress is kept by id.
  - [ ] Restore creates a draft.
- **Test plan:** publish test; progress test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our validation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar.

### KNW-404 [ ] Linking skills to evidence

- **Parent / sub-features:** parent KNW-400. Children .1 cards, .2 sources, .3 coverage.
- **What it does:** Each skill shows what teaches and tests it, and gaps are listed.
- **Rules and edge cases:**
  1. A node lists linked cards, sources and pages by kind with counts.
  2. A node with no linked card is flagged as untested and one with no linked source as untaught.
  3. Coverage is the share of nodes with at least one card, shown as a percentage with the exact counts.
  4. A person can link in bulk by selecting cards and choosing a node.
  5. A card linked to more than 3 nodes is flagged as broad.
  6. Links are removable with undo.
  7. The coverage list sorts by gap size.
  8. Coverage is computed from live data, not stored.
- **Data:** `skill_links(skill_id, kind, target_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/skills/[id]/links`.
- **UI:** a coverage panel.
- **Repo placement:** `apps/web/src/components/subjects/Coverage.tsx` (new).
- **Dependencies:** KNW-400.
- **Acceptance:**
  - [ ] Gaps are flagged.
  - [ ] Coverage shows counts.
  - [ ] Broad cards are flagged.
- **Test plan:** coverage fixtures.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our validation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Percentages use the digit setting.

### KNW-405 [ ] Share and fork a structure

- **Parent / sub-features:** parent KNW-400. Children .1 share, .2 fork, .3 credit.
- **What it does:** A structure can be shared and copied by others.
- **Rules and edge cases:**
  1. A shared structure is read only for others.
  2. Fork copies nodes, edges and descriptions with new ids, and not learner progress or links to private pages.
  3. A fork records the source structure and version.
  4. Forks do not update when the source changes, and a notice shows when a newer version exists.
  5. A fork of a shared structure keeps credit text in its description.
  6. Sharing needs the licence field filled with a name from a fixed list or Custom with text.
  7. A person can unshare and existing forks stay.
  8. Shared structures contain no learner data.
- **Data:** `subjects.forked_from`, `license`. New migration, number assigned at implementation.
- **API and events:** `POST /api/subjects/[id]/fork`.
- **UI:** a fork action.
- **Repo placement:** `apps/web/src/components/subjects/Fork.tsx` (new).
- **Dependencies:** KNW-400, KNW-403.
- **Acceptance:**
  - [ ] Forks do not copy progress.
  - [ ] Licence is required to share.
  - [ ] Forks persist after unshare.
- **Test plan:** fork test; licence test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our validation rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Licence names are translated; credit text keeps script.
