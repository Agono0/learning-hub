# 05.56 Links across spaces in one workspace

Audience warnings when a link connects notes in different spaces. Cross workspace links are 05.31.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Links ignore space boundaries; audiences are not checked.

### KNW-690 [ ] Audience warning

- **Parent / sub-features:** parent KNW-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** Linking to a note in a space the page audience cannot read shows a warning.
- **Rules and edge cases:**
  1. Linking to a note in a space the page audience cannot read shows a warning.
  2. The warning names the count of people affected.
  3. The link is still allowed.
  4. The reader without access sees the locked state.
  5. The warning shows once per target per session.
  6. No title of the target is shown in the count.
  7. Warning applies to published pages as a block.
  8. Setting can turn warnings off per person.
- **Data:** none.
- **API and events:** `POST /api/links/audience-check`.
- **UI:** inline warning.
- **Repo placement:** `packages/core/src/knowledge/audience.ts` (new).
- **Dependencies:** links and sharing rules (05.27)
- **Acceptance:**
  - [ ] Reader sees lock.
  - [ ] Published pages block.
  - [ ] Count has no title.
- **Test plan:** audience tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Warning translated.

### KNW-691 [ ] Publishing with such links

- **Parent / sub-features:** parent KNW-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** Publishing a page with links to private notes removes those links in the public view.
- **Rules and edge cases:**
  1. Publishing a page with links to private notes removes those links in the public view.
  2. The link text stays as plain text.
  3. The publish dialog lists the count.
  4. No target title is exposed.
  5. Embeds of private notes are removed.
  6. The count is exact.
  7. Republish recalculates.
  8. Changes are audit events.
- **Data:** none.
- **API and events:** `POST /api/pages/[id]/publish` check step.
- **UI:** publish dialog.
- **Repo placement:** `packages/core/src/knowledge/publish-links.ts` (new).
- **Dependencies:** publish a page (04.18)
- **Acceptance:**
  - [ ] Links become plain text.
  - [ ] Embeds removed.
  - [ ] Count exact.
- **Test plan:** publish tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog translated.

### KNW-692 [ ] Graph across spaces

- **Parent / sub-features:** parent KNW-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** The graph shows only spaces the person can read.
- **Rules and edge cases:**
  1. The graph shows only spaces the person can read.
  2. An edge to an unreadable space is hidden, not drawn to a placeholder.
  3. Counts exclude hidden edges.
  4. A filter limits to one space or several.
  5. Space color is optional.
  6. Cross space edges can be highlighted.
  7. Local graph follows the same rules.
  8. Settings are per person.
- **Data:** none.
- **API and events:** `GET /api/graph?spaces=`.
- **UI:** space filter.
- **Repo placement:** `packages/core/src/knowledge-graph/spaces.ts` (new).
- **Dependencies:** graph filters and presets (05.22)
- **Acceptance:**
  - [ ] Hidden edges not drawn.
  - [ ] Counts exclude hidden.
  - [ ] Highlight works.
- **Test plan:** space tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Filter mirrors.

### KNW-693 [ ] Moving notes and links

- **Parent / sub-features:** parent KNW-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** Moving a note to another space keeps links.
- **Rules and edge cases:**
  1. Moving a note to another space keeps links.
  2. The report lists links that now cross spaces.
  3. No link text changes.
  4. Backlinks counts are recomputed.
  5. A move that would expose a private title to new readers is blocked and listed.
  6. Undo follows the move rules.
  7. The report caps at 50.
  8. The result is an audit event.
- **Data:** none new.
- **API and events:** move routes.
- **UI:** report.
- **Repo placement:** `packages/core/src/knowledge/space-move-links.ts` (new).
- **Dependencies:** moving pages between spaces (04.55)
- **Acceptance:**
  - [ ] Exposure blocks move.
  - [ ] Report caps at 50.
  - [ ] Counts recomputed.
- **Test plan:** move link tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report translated.

### KNW-694 [ ] Search and suggestions across spaces

- **Parent / sub-features:** parent KNW-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** Link autocomplete lists notes from all readable spaces.
- **Rules and edge cases:**
  1. Link autocomplete lists notes from all readable spaces.
  2. Results show the space name.
  3. Same titles in different spaces are told apart by space.
  4. A default space is preferred in ranking.
  5. Unreadable spaces are never searched.
  6. Results are cached for 60 seconds.
  7. Ranking is labeled a proposal.
  8. Empty results show a message.
- **Data:** none.
- **API and events:** `GET /api/links/suggest?q=`.
- **UI:** autocomplete rows.
- **Repo placement:** `packages/core/src/knowledge/suggest-spaces.ts` (new).
- **Dependencies:** wiki link syntax (05.14)
- **Acceptance:**
  - [ ] Space name shown.
  - [ ] Unreadable never searched.
  - [ ] Default space ranks first.
- **Test plan:** suggest tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Rows mirror.
