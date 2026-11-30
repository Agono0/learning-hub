# 05.82 State and error detail for the curriculum bridge, knowledge space limits and studio accessibility

Per state and per error detail that deepens KNW-110, KNW-111 and KNW-112. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap7-pkm-accessibility-offline-performance.md`. Claim level only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-110, 111 and 112 give the main rules; mapping confirmation, limit errors, busy states and announcement states are not written out.

### KNW-980 [ ] Mapping confirmation states

- **Parent / sub-features:** deepens KNW-110. Children .1 rules, .2 states, .3 errors.
- **What it does:** Mapping is explicit per item and a title similarity suggestion needs the user to confirm, never a silent automatic mapping, per KNW-110 rule 1.
- **Rules and edge cases:**
  1. Mapping is explicit per item and a title similarity suggestion needs the user to confirm, never a silent automatic mapping, per KNW-110 rule 1.
  2. An unmapped item is reported and blocks a full projection until mapped or marked not taught in this course, per rule 2.
  3. A suggestion shows its similarity reason and can be declined once per item.
  4. A declined suggestion is not offered again until the title changes.
  5. Marking not taught is reversible and is listed in the report.
  6. A confirm applies to one item and is one undo step.
  7. A bulk confirm shows the count and the lowest similarity first.
  8. A mapping to a lesson in another course is refused.
- **Data:** none new.
- **API and events:** bridge endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/bridge-mapping.ts` (existing area).
- **Dependencies:** KNW-110
- **Acceptance:**
  - [ ] No silent mapping.
  - [ ] Unmapped blocks projection.
  - [ ] Declined not repeated.
- **Test plan:** mapping tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-981 [ ] Coverage, conflicts and re-run

- **Parent / sub-features:** deepens KNW-110. Children .1 rules, .2 states, .3 errors.
- **What it does:** A lesson with no mapped item is reported as uncovered, per KNW-110 rule 3.
- **Rules and edge cases:**
  1. A lesson with no mapped item is reported as uncovered, per KNW-110 rule 3.
  2. A course prerequisite that contradicts the surmise relation is reported with both directions, per rule 4.
  3. The projection is read only against the course and never edits lessons or order, per rule 5.
  4. A re-run after a course edit shows a diff of the mapping, per rule 6.
  5. A course over 500 lessons is refused with the count, per rule 7.
  6. The refusal names the proposed limit as a proposal.
  7. A diff entry names the lesson and the change kind.
  8. A re-run with no change says no change.
- **Data:** none new.
- **API and events:** bridge endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/bridge-report.ts` (existing area).
- **Dependencies:** KNW-110
- **Acceptance:**
  - [ ] Uncovered listed.
  - [ ] Both directions shown.
  - [ ] Over 500 refused with count.
- **Test plan:** report tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-982 [ ] Limit and performance states

- **Parent / sub-features:** deepens KNW-111. Children .1 rules, .2 states, .3 errors.
- **What it does:** Limits are 200 items, 10,000 states and 20 concurrent sessions per workspace and each is stated when exceeded, per KNW-111 rule 1.
- **Rules and edge cases:**
  1. Limits are 200 items, 10,000 states and 20 concurrent sessions per workspace and each is stated when exceeded, per KNW-111 rule 1.
  2. A belief update on 10,000 states completes in under 300 ms on the reference profile and the UI shows a busy state, per rule 2.
  3. A request over a limit is refused before any partial write.
  4. The busy state has a text label and cancel when it passes 2 seconds as a proposal.
  5. A limit is shown as used of total in the space header.
  6. A twenty first session is refused with the session count.
  7. The limits are proposal values and are stored in one settings record.
  8. A limit change never deletes existing data.
- **Data:** none new.
- **API and events:** space endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/limits.ts` (existing area).
- **Dependencies:** KNW-111
- **Acceptance:**
  - [ ] Limit stated on refusal.
  - [ ] Busy not frozen.
  - [ ] No partial write.
- **Test plan:** limit tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-983 [ ] Validation and audit states

- **Parent / sub-features:** deepens KNW-111. Children .1 rules, .2 states, .3 errors.
- **What it does:** An invalid space shows the finding and a fix suggestion for an undeclared item or a relation that is not a partial order, per KNW-111 rule 3.
- **Rules and edge cases:**
  1. An invalid space shows the finding and a fix suggestion for an undeclared item or a relation that is not a partial order, per KNW-111 rule 3.
  2. A failed audit shows a warning banner that persists into the session start screen until dismissed per session, per rule 4.
  3. An error keeps the last valid view and offers retry and never shows a half updated belief, per rule 5.
  4. A finding names the item or relation by title.
  5. A cycle in the relation is shown as the chain.
  6. A fix suggestion is never applied without the user.
  7. A dismissed banner returns in the next session if the audit still fails.
  8. The banner has a text label.
- **Data:** none new.
- **API and events:** audit endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/audit-states.ts` (existing area).
- **Dependencies:** KNW-111
- **Acceptance:**
  - [ ] Finding with fix.
  - [ ] Banner persists.
  - [ ] No half belief.
- **Test plan:** audit tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-984 [ ] Empty and resume states

- **Parent / sub-features:** deepens KNW-111. Children .1 rules, .2 states, .3 errors.
- **What it does:** An empty workspace shows the canonical spaces as starting points, per KNW-111 rule 6.
- **Rules and edge cases:**
  1. An empty workspace shows the canonical spaces as starting points, per KNW-111 rule 6.
  2. A session in progress survives reload and offers resume or discard with the answered count, per rule 7.
  3. Discard asks for confirmation and states the answers lost.
  4. A resume after a space edit warns that items changed.
  5. A session older than 30 days is offered for discard as a proposal.
  6. A resume keeps the answered items and their order.
  7. Two tabs cannot resume the same session at once.
  8. Starting points open with no data copied until chosen.
- **Data:** none new.
- **API and events:** session endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/session-resume.ts` (existing area).
- **Dependencies:** KNW-111
- **Acceptance:**
  - [ ] Resume with count.
  - [ ] Discard confirms.
  - [ ] One tab per session.
- **Test plan:** resume tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-985 [ ] Outline, table and color alternatives

- **Parent / sub-features:** deepens KNW-112. Children .1 rules, .2 states, .3 errors.
- **What it does:** The mind map exposes an outline list as primary navigation and the SVG is decorative once it exists, per KNW-112 rule 1.
- **Rules and edge cases:**
  1. The mind map exposes an outline list as primary navigation and the SVG is decorative once it exists, per KNW-112 rule 1.
  2. The constellation exposes nodes and edges as a table with the same filters and the canvas is decorative once it exists, per rule 2.
  3. Mastery colors are paired with a text state everywhere, per rule 3.
  4. The table and the canvas stay in sync on selection.
  5. A selection in the outline moves focus without scrolling the canvas away.
  6. The table is sortable with the sort state announced.
  7. A filter shows its result count.
  8. An empty filter result says so.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/studio/a11y-alternatives.ts` (new).
- **Dependencies:** KNW-112
- **Acceptance:**
  - [ ] Outline primary.
  - [ ] Table equals canvas filters.
  - [ ] Text state with color.
- **Test plan:** alternative tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-986 [ ] Session announcements and motion

- **Parent / sub-features:** deepens KNW-112. Children .1 rules, .2 states, .3 errors.
- **What it does:** The session announces the new item, progress position and result once each and never the belief numbers on every answer, per KNW-112 rule 4.
- **Rules and edge cases:**
  1. The session announces the new item, progress position and result once each and never the belief numbers on every answer, per KNW-112 rule 4.
  2. Reduced motion stops the constellation simulation and settles layout in one pass, per rule 7.
  3. A result is announced as an alert only when it is a failure.
  4. Progress is read as item N of M.
  5. A skipped item is announced as skipped.
  6. Focus moves to the new item heading.
  7. Announcements are not repeated on window focus.
  8. The settle pass has a time limit of 2 seconds as a proposal.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/studio/announce.ts` (new).
- **Dependencies:** KNW-112
- **Acceptance:**
  - [ ] Once each.
  - [ ] No belief numbers.
  - [ ] One pass settle.
- **Test plan:** announce tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-987 [ ] RTL layout and Arabic text

- **Parent / sub-features:** deepens KNW-112. Children .1 rules, .2 states, .3 errors.
- **What it does:** In RTL the first mind map branch grows to the right, the constellation keeps prerequisite above dependent and panels mirror, per KNW-112 rule 5.
- **Rules and edge cases:**
  1. In RTL the first mind map branch grows to the right, the constellation keeps prerequisite above dependent and panels mirror, per KNW-112 rule 5.
  2. Arabic item text keeps diacritics and uses a full coverage font before fallback and numbers follow the numeral setting, per rule 6.
  3. The outline indents from the inline start.
  4. A table column order mirrors with the interface.
  5. Mixed Arabic and Latin item text keeps punctuation order.
  6. A branch label never overlaps its node in RTL.
  7. Exported images keep the mirrored layout.
  8. Numerals in the progress position follow the setting.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/studio/rtl.ts` (new).
- **Dependencies:** KNW-112
- **Acceptance:**
  - [ ] First branch to the right.
  - [ ] Prerequisite above dependent.
  - [ ] Diacritics kept.
- **Test plan:** studio rtl tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (claim level); repo `packages/core/src/knowledge-space`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
