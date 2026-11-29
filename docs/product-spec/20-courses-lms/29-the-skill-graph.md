# 20.29 The skill graph

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/course-path/graph.ts`: `GraphAnalysis` at line 13 with `cycle` (slugs along one cycle with the first repeated at the end, or null), `ancestors` (every skill a skill needs, directly or not), `dependants` and `depth` (length of the longest requirement chain ending at the skill, 0 when none); a private `closure` walk; `analyzeGraph(model)` at line 37; `isMastered` at line 77; `rootBlockers` at line 88. `model.ts` `buildCourseModel` at line 49 maps skill slugs to numeric ids starting at 1.

### LMS-259 Finding a cycle

- **Parent / sub-features:** LMS-247 area 20.
- **What it does:** A circular requirement is found and shown as a path.
- **Rules and edge cases:**
  - 1. 1. `analyzeGraph` returns `cycle` as slugs with the first repeated at the end, or null.
  - 2. 2. Only one cycle is returned, and the rest appear after the first is fixed.
  - 3. 3. The path is shown in order with arrows.
  - 4. 4. A self-requirement is a cycle of one.
  - 5. 5. A course with a cycle is not published, `proposal`, until fixed.
  - 6. 6. A learner on a course with a cycle is not locked by it, since soft-lock is not hard.
  - 7. 7. The walk is iterative, so a long chain cannot overflow the stack.
  - 8. 8. A test builds a three-skill cycle and asserts the path with the first repeated.
- **Data:** none.
- **API and events:** none.
- **UI:** a cycle path in the editor.
- **Repo placement:** `packages/core/src/course-path/graph.ts:37`.
- **Dependencies:** LMS-247.
- **Acceptance:**
  - [ ] The path is shown.
  - [ ] A long chain does not overflow.
- **Test plan:** a three-cycle test; a self-cycle test; a long-chain test.
- **Sources:** `packages/core/src/course-path/graph.ts:13`.
- **Baseline:** `[x]` exists, publish gate is a proposal.
- **Arabic and RTL:** Arrows follow the reading direction.

### LMS-260 Ancestors and dependants

- **Parent / sub-features:** LMS-259.
- **What it does:** The graph gives every skill's full set of needs and users.
- **Rules and edge cases:**
  - 1. 1. `ancestors` holds every skill needed directly or not.
  - 2. 2. `dependants` holds every skill that needs it.
  - 3. 3. A skill never contains itself, since the walk removes the start.
  - 4. 4. Sets are by id and shown by slug.
  - 5. 5. A skill with none has empty sets.
  - 6. 6. The two maps are consistent: if A is an ancestor of B, B is a dependant of A.
  - 7. 7. A large graph of 1000 skills is built within 1 second, `proposal`.
  - 8. 8. A test asserts the consistency rule over a ten-skill graph.
- **Data:** none.
- **API and events:** none.
- **UI:** a skill detail view.
- **Repo placement:** `packages/core/src/course-path/graph.ts:20`.
- **Dependencies:** LMS-259.
- **Acceptance:**
  - [ ] The two maps agree.
  - [ ] A skill never holds itself.
- **Test plan:** a consistency test; an empty test; a 1000-skill test.
- **Sources:** `packages/core/src/course-path/graph.ts:13` and `:25`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Skill names keep their language.

### LMS-261 Depth of a chain

- **Parent / sub-features:** LMS-259.
- **What it does:** Depth tells how long the longest requirement chain to a skill is.
- **Rules and edge cases:**
  - 1. 1. Depth is 0 for a skill with no prerequisites.
  - 2. 2. Depth is the longest chain ending at the skill.
  - 3. 3. The lint warns above 5 by default.
  - 4. 4. Depth is shown to authors only.
  - 5. 5. A cycle makes depth undefined and the function handles it without looping, `[unverified]` how.
  - 6. 6. Depth is computed once per analysis.
  - 7. 7. Equal depths are ordered by slug when listed.
  - 8. 8. A test builds chains of 1, 3 and 6 and asserts depth.
- **Data:** none.
- **API and events:** none.
- **UI:** a depth number.
- **Repo placement:** `packages/core/src/course-path/graph.ts:13`.
- **Dependencies:** LMS-259.
- **Acceptance:**
  - [ ] Depth 0 for roots.
  - [ ] A cycle does not hang.
- **Test plan:** a chain test; a cycle-depth test; a list-order test.
- **Sources:** `packages/core/src/course-path/graph.ts:13`.
- **Baseline:** `[x]` exists, cycle handling `[unverified]`.
- **Arabic and RTL:** Numbers use the user's numerals.

### LMS-262 Mastered, and the root blockers

- **Parent / sub-features:** LMS-259.
- **What it does:** A skill is mastered by one rule and a blocked skill is traced to its root.
- **Rules and edge cases:**
  - 1. 1. `isMastered` compares the learner's mastery to the bar.
  - 2. 2. `rootBlockers` finds the deepest unmastered prerequisites.
  - 3. 3. A mastered prerequisite is skipped and its own prerequisites are not searched.
  - 4. 4. The result is a list of ids and is shown as names.
  - 5. 5. A skill with no unmastered prerequisite has no blockers.
  - 6. 6. Blockers feed `fixFirst` in the frontier.
  - 7. 7. The search stops at the first unmastered skill on each path, `[unverified]`.
  - 8. 8. A test builds A needs B needs C with C unmastered and asserts C as the root.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/course-path/graph.ts:77` and `:88`.
- **Dependencies:** LMS-259, LMS-247.
- **Acceptance:**
  - [ ] The root is found.
  - [ ] Mastered skills are skipped.
- **Test plan:** a root test; a skip test; a none test.
- **Sources:** `packages/core/src/course-path/graph.ts:77` and `:88`.
- **Baseline:** `[x]` exists, details `[unverified]`.
- **Arabic and RTL:** Names keep their language.

### LMS-263 Building the model from a course

- **Parent / sub-features:** LMS-259.
- **What it does:** A course becomes a model once, and the model is the only input to the graph.
- **Rules and edge cases:**
  - 1. 1. `buildCourseModel` takes modules and skills.
  - 2. 2. Skill ids start at 1 in input order, which the frontier uses as `skills[id - 1]`.
  - 3. 3. A lesson without a skill list has an empty list.
  - 4. 4. An unknown skill reference is dropped from the model and reported by the lint.
  - 5. 5. The model holds no learner data.
  - 6. 6. The same course gives the same model.
  - 7. 7. Reordering skills changes ids, so saved learner state is keyed by slug, not id, `[unverified]`.
  - 8. 8. A test builds a model twice and asserts equality.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/course-path/model.ts:49`.
- **Dependencies:** LMS-259.
- **Acceptance:**
  - [ ] Models are deterministic.
  - [ ] Learner state is keyed by slug.
- **Test plan:** an equality test; an unknown-ref test; a reorder test.
- **Sources:** `packages/core/src/course-path/model.ts:49`.
- **Baseline:** `[x]` exists, key rule `[unverified]`.
- **Arabic and RTL:** Not applicable.

### LMS-264 A skill graph picture

- **Parent / sub-features:** LMS-259.
- **What it does:** An author sees the graph as a picture with a text version.
- **Rules and edge cases:**
  - 1. 1. Nodes are skills and edges are requirements.
  - 2. 2. The picture has a list version in the same order.
  - 3. 3. Nodes are placed by depth in columns.
  - 4. 4. A cycle edge is drawn differently and labelled in words.
  - 5. 5. A graph over 200 skills shows a collapsed view first, `proposal`.
  - 6. 6. Focusing a node highlights its ancestors and dependants.
  - 7. 7. The picture is not shown to learners unless the author enables it.
  - 8. 8. A test renders a ten-skill graph and asserts the list and node counts match.
- **Data:** none.
- **API and events:** none.
- **UI:** a graph view.
- **Repo placement:** `apps/web/src/features/courses/skill-graph.tsx` (`new`).
- **Dependencies:** LMS-259.
- **Acceptance:**
  - [ ] A text version exists.
  - [ ] A cycle edge is labelled.
- **Test plan:** a count test; a cycle-label test; a collapse test.
- **Sources:** `packages/core/src/course-path/graph.ts:13`.
- **Baseline:** `[ ]` no view found.
- **Arabic and RTL:** Columns run right to left and the text list reads in order.
