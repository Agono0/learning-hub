# 10.42 The skill-map view

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns looking at a course's skill graph: a readable map of skills and their state, used for orientation and for choosing what to study. Courses and mastery are `08-courses-and-mastery.md` (CRS entries); exercises link to the skill graph per `11-practice-exercises-and-grading.md`; readiness is `12-readiness-forecast-and-stats.md` (RDY entries).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `skillId`; the skill graph itself lives in `packages/core/src/` course code, and no map-view state exists, so the view rows here are `[ ]` new where stored state is needed.
- CRS entries own what mastery means and how it is computed; the map renders those computations, and this file never recomputes or redefines them.
- `11-practice-exercises-and-grading.md` owns exercises per skill; the map links to them, and this file states the link rather than the exercise.

### SKM-001 The map renders the real graph with the real states, never a curated poster

- **Parent / sub-features:** root of 10.42. Children SKM-002 (choosing what to study), SKM-003 (the honesty rules).
- **What it does:** The skill map shows the course's skills as a connected map with each skill's current mastery state, computed from the same data CRS uses, laid out to be read.
- **Rules and edge cases:**
  - 1. The map's nodes and edges come from the course's actual skill graph, and each node's state comes from the same mastery computation CRS defines, so the map can never drift from the numbers the rest of the app shows.
  - 2. Each skill shows its state in a stated small set, such as not started, learning, and mastered, with the state's meaning in a legend, and the set is the same one CRS reports, never a map-only vocabulary.
  - 3. The layout is deterministic from the graph, so the same course renders the same map on every device; a skill keeps its place as its state changes, because a map that rearranges itself teaches nothing.
  - 4. A course too large for one readable map groups its skills by the course's own units, with the grouping shown and expandable, and the grouping rule is stated rather than a silent clustering.
  - 5. The map loads from one stated read of the graph and the states, and a course of any stated size renders within a stated time budget, because the map is a study tool, not a demo.
  - 6. A test renders a course and asserts the nodes, edges and states equal the CRS data.
  - 7. A test changes a skill's state and asserts the layout is unchanged.
  - 8. A test renders a large course and asserts the grouping and the budget.
- **Data:** a layout cache per course (`new`), migration number placeholder.
- **API and events:** `GET /api/courses/:id/skill-map` (`new`). No new events.
- **UI:** the map view with its legend.
- **Repo placement:** core `packages/core/src/courses/skill-map.ts` (`new`), web view (`new`), tests (`new`).
- **Dependencies:** CRS-001, RDY-001.
- **Acceptance:**
  - [ ] Nodes, edges and states equal the real data.
  - [ ] The state vocabulary matches CRS with a legend.
  - [ ] The layout is deterministic and stable under change.
  - [ ] Large courses group by the course's own units.
  - [ ] One stated read within a stated budget.
- **Test plan:** a data-parity test; a stability test; a grouping test; a budget test.
- **Sources:** our design; the skill graph and `cards.skillId` were read in the tree.
- **Baseline:** `[ ]` no map view exists.
- **Arabic and RTL:** The legend and skill names keep their own scripts; the map mirrors its reading order.

### SKM-002 The map is a study control: choosing a skill starts the right work

- **Parent / sub-features:** SKM-001. Children SKM-002.1 (the action), SKM-002.2 (the scope).
- **What it does:** Choosing a skill on the map offers the stated ways to work on it, a practice set or the cards that carry it, and the choice lands in the existing flows, not a special session type.
- **Rules and edge cases:**
  - 1. A chosen skill offers its stated actions: practice exercises for the skill per the practice catalog, and a custom session over the cards carrying the `skillId`, each landing in its existing flow with the skill pre-selected.
  - 2. A skill with no available work, such as one whose cards are all suspended, says so with the reason, and the action is disabled with the reason named, never a dead button.
  - 3. Choosing a unit group offers the same actions over the unit's skills together, with the count of cards and exercises stated before starting.
  - 4. The actions never change the skill's state directly: working a skill moves the numbers through the ordinary grading and practice paths, and the map says so in one line, because a map that lets you paint progress is a lying map.
  - 5. A test chooses a skill and asserts the actions land in the existing flows with the skill set.
  - 6. A test chooses an empty skill and asserts the disabled action with the reason.
  - 7. A test works a skill and asserts the state moved only through the ordinary paths.
- **Data:** none new.
- **API and events:** part of the map route. No new events.
- **UI:** the skill's action sheet.
- **Repo placement:** core `packages/core/src/courses/skill-map.ts` (`new`), tests (`new`).
- **Dependencies:** SKM-001, CRS-001, SES-001.
- **Acceptance:**
  - [ ] The stated actions land in the existing flows pre-selected.
  - [ ] Empty skills disable with the reason named.
  - [ ] Units offer the same actions with counts stated.
  - [ ] The map never moves a state directly, and says so.
- **Test plan:** a landing test; an empty-skill test; a no-painting test.
- **Sources:** our design.
- **Baseline:** `[ ]` no map actions exist.
- **Arabic and RTL:** The action sheet is translated.

### SKM-003 The map says what it cannot show, and a stale state is marked

- **Parent / sub-features:** SKM-001. Children SKM-003.1 (the limits), SKM-003.2 (staleness).
- **What it does:** The map states its limits on its own surface: mastery is an estimate, a skill with little data shows that, and a state computed from old data carries its age.
- **Rules and edge cases:**
  - 1. A skill below the useful-evidence floor (RDY entries' own minimum) shows its state as low-confidence with the evidence count, never as a confident master or a confident zero.
  - 2. A state older than a stated age carries its as-of date, because a map checked after a month away is a memory, not a reading.
  - 3. The map carries one stated line about what mastery means and where the number comes from, linking the readiness report (RDY-001), so the picture never floats free of its definition.
  - 4. Skills the learner cannot reach yet, by the course's own ordering rules, are shown as locked with the rule, not hidden, because an invisible prerequisite is a surprise later.
  - 5. A test renders a low-evidence skill and asserts the low-confidence mark with the count.
  - 6. A test renders an old state and asserts the as-of date.
  - 7. A test asserts the definition line and the lock marks with their rules.
- **Data:** none new.
- **API and events:** part of the map route. No new events.
- **UI:** the marks and the definition line.
- **Repo placement:** core `packages/core/src/courses/skill-map.ts` (`new`), tests (`new`).
- **Dependencies:** SKM-001, RDY-001, CRS-001.
- **Acceptance:**
  - [ ] Low evidence is marked with its count.
  - [ ] Old states carry their as-of date.
  - [ ] The definition line links the readiness report.
  - [ ] Locked skills show with their rule.
- **Test plan:** a low-confidence test; a staleness test; a lock test.
- **Sources:** our design.
- **Baseline:** `[ ]` no honesty marks exist.
- **Arabic and RTL:** The marks and lines are translated; dates use the locale's format.
