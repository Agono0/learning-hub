# 29.09 Content sets, norms and persistence

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/prototype-exemplar/content.ts`, `packages/db/src/repos/prototype-exemplar.ts` and `docs/prototype-exemplar.md`'s schema section.

### CAT-901 A set declares everything the engine needs

- **Parent / sub-features:** area 29. Children CAT-902 to CAT-905 (the five sets).
- **What it does:** A category set carries an id, a title, a domain, a difficulty, a structure kind, dimension labels, category labels, framing text, a study list, a test list and an optional decision rule.
- **Rules and edge cases:**
  - 1. Both item lists are required and must hold at least one item, so a set with no study items or no test items cannot exist.
  - 2. Dimension labels must match the items' feature vectors, and the engine takes the longest vector as the dimension count rather than the label count.
  - 3. Category labels are the two human names for A and B, which is what the cards and the interface display instead of the letters.
  - 4. The framing text is the only place the phenomenon is explained before practice, so a set without it would leave the learner without a reason to rate typicality.
  - 5. The decision rule is optional and only a rule boundary set carries one.
  - 6. Difficulty is one of three named levels and is descriptive; nothing in the engine reads it.
- **Data:** the set record.
- **API and events:** returned by GET.
- **UI:** the set picker and the framing panel.
- **Repo placement:** the set schema and the content module.
- **Dependencies:** CAT-102.
- **Acceptance:**
  - [ ] A set with an empty test list is rejected.
  - [ ] The dimension count comes from the longest feature vector.
  - [ ] Difficulty changes no computation.
- **Test plan:** schema tests on the required lists.
- **Sources:** repo verified at e248f30: the set schema.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** framing text is English content.

### CAT-902 The bird set carries the published norms

- **Parent / sub-features:** CAT-901, CAT-202.
- **What it does:** The introductory set uses ten binary bird attributes, nine study items and nine test items, five of which are never studied.
- **Rules and edge cases:**
  - 1. The ten attributes are feathers, flight, song, perching, small body, swimming, waddling, long legs, farmyard and large body, each zero or one.
  - 2. The study list holds eight birds and one non-bird, the bat, which flies and perches but is not a bird.
  - 3. The test list repeats four studied items with an old label and adds five transfer items: eagle, dove, kiwi, butterfly and moth.
  - 4. Eight items carry published norms from 1.18 for the robin and sparrow to 5.76 for the ostrich, and the remaining items carry none.
  - 5. The framing text names the bat case explicitly, which is what makes characteristic-versus-defining features visible.
  - 6. Because the set has ten dimensions, the exemplar fit uses uniform attention weights on it.
- **Data:** the set definition.
- **API and events:** read with the set.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's bird set.
- **Dependencies:** CAT-202.
- **Acceptance:**
  - [ ] The set has ten dimensions and nine study items.
  - [ ] The test list holds four old and five transfer items.
  - [ ] The robin's norm is 1.18 and the ostrich's 5.76.
- **Test plan:** content tests pinning the counts and the two norms.
- **Sources:** repo verified at e248f30: the bird set definition.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** item labels are English content.

### CAT-903 The distortion set studies distortions and tests the centres

- **Parent / sub-features:** CAT-901, CAT-304.
- **What it does:** The second set uses two continuous dimensions, ten distorted patterns across two families, and a test list whose four transfer probes are the never-shown family centres.
- **Rules and edge cases:**
  - 1. The dimensions are two normalized pattern positions, and the families are described as a low-low centre and a high-high centre.
  - 2. The study items are labelled by distortion level, so the content distinguishes a near-centre distortion from a far one.
  - 3. The framing text states that neither centre is ever shown in study, which is the manipulation the set depends on.
  - 4. The test list holds eight items, four of them transfer probes that are the centres.
  - 5. Because the set has two dimensions, the exemplar fit searches attention weights on it.
  - 6. The set carries no published norms, so its typicality metric is model-predicted.
- **Data:** the set definition.
- **API and events:** read with the set.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's distortion set.
- **Dependencies:** CAT-304.
- **Acceptance:**
  - [ ] The set has two dimensions.
  - [ ] The study list holds ten distortions.
  - [ ] Four test items are transfer probes.
- **Test plan:** content tests on the counts.
- **Sources:** repo verified at e248f30: the distortion set definition.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-904 The five-four set is four binary features and nine studied items

- **Parent / sub-features:** CAT-901, CAT-309.
- **What it does:** The third set studies nine items on four binary dimensions in the five-four arrangement, and its transfer list adds the unseen centre of one category plus novel combinations.
- **Rules and edge cases:**
  - 1. The four dimensions are named as shape, size, colour and texture examples, so the labels are illustrative rather than binding.
  - 2. The categories are named K1 and K2 and are not described as prototypes, because a prototype is exactly what the set is testing for.
  - 3. The transfer list holds four items, including the unseen centre of the larger category and combinations that no studied item covers.
  - 4. The framing text states that no single feature defines either category, which is the property that makes the structure informative.
  - 5. The set is the most difficult of the five by its declared difficulty.
  - 6. Because the features are binary, the canonical metric is city-block.
- **Data:** the set definition.
- **API and events:** read with the set.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's five-four set.
- **Dependencies:** CAT-309.
- **Acceptance:**
  - [ ] The set has four binary dimensions.
  - [ ] The study list holds nine items.
  - [ ] The unseen centre appears in the transfer list.
- **Test plan:** content tests on the structure.
- **Sources:** repo verified at e248f30: the five-four set definition.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-905 The attention and rule sets close the sequence

- **Parent / sub-features:** CAT-901, CAT-604.
- **What it does:** The fourth set probes attention across two dimensions, and the fifth is a rule boundary set whose categories are separated by a stated threshold on the first dimension.
- **Rules and edge cases:**
  - 1. The attention set holds eight study items and eight test items, four of them transfer, on a size dimension and a brightness dimension.
  - 2. The rule set holds ten study items and seven test items, four of them transfer, on a criterion dimension and a noise dimension.
  - 3. The rule set's decision rule is a threshold of one half on the first dimension: values at or above it belong to the first category.
  - 4. The rule's description is a short generated sentence naming the dimension and the threshold, and it is shown to the learner.
  - 5. Because the rule is on one dimension and the second is noise, a learner who finds the rule can ignore half the input, which is what makes the set's fit interpretable.
  - 6. The rule set is the only one of the five that produces a rule fit in an evaluation.
- **Data:** the two set definitions.
- **API and events:** read with the sets.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's last two sets.
- **Dependencies:** CAT-509.
- **Acceptance:**
  - [ ] The attention set has eight study and eight test items.
  - [ ] The rule set's threshold is one half on the first dimension.
  - [ ] Only the rule set declares a decision rule.
- **Test plan:** content tests on both sets.
- **Sources:** repo verified at e248f30: both set definitions.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the rule description is English content.

### CAT-906 Items are built through one helper with defaults

- **Parent / sub-features:** CAT-901.
- **What it does:** Every stimulus in the corpus is created through a single builder that fills the transfer flag with false and leaves the normative typicality absent unless it is passed.
- **Rules and edge cases:**
  - 1. The builder takes an id, a label, a feature vector, a category and an optional object carrying the norm and the transfer flag.
  - 2. The transfer flag therefore defaults to studied, so an item is only a probe when the content says so explicitly.
  - 3. A norm is only present when it is passed, which is why most items have none.
  - 4. The builder is exported, so a new set can be written without repeating the object shape.
  - 5. Ids are strings and are used as the keys in a submission, so two items with the same id would collide in a learner's answer map.
  - 6. The builder does not validate the feature length against the set's dimensions, so a mismatch is only caught by the engine's longest-vector rule.
- **Data:** the built items.
- **API and events:** read with the set.
- **UI:** none directly.
- **Repo placement:** the content module's builder.
- **Dependencies:** CAT-901.
- **Acceptance:**
  - [ ] An item built without the flag is treated as studied.
  - [ ] An item built without a norm reports none.
  - [ ] The builder is exported from the content module.
- **Test plan:** unit tests on the builder's defaults.
- **Sources:** repo verified at e248f30: the builder function.
- **Baseline:** `[x]` implemented; the missing length check is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-907 Sessions are appended to one table and never changed

- **Parent / sub-features:** area 29. Children CAT-908 (repo functions), CAT-909 (gaps).
- **What it does:** A completed session is one row in the prototype-exemplar sessions table, written once and never updated or deleted.
- **Rules and edge cases:**
  - 1. The table holds an integer primary key, the set id, a phase column always written as complete today, the raw submission as JSON, the evaluation as JSON, the accuracy hoisted into its own column and an ISO creation timestamp.
  - 2. The accuracy column exists so day-level statistics can be computed without parsing the JSON.
  - 3. The table is append-only by rule, and a structural test in the database package enforces that no update or delete path exists.
  - 4. A session is a completed event: there is no resume, no partial save and no edit.
  - 5. The creation timestamp is indexed, which is what makes the newest-first listing cheap.
  - 6. The migration that creates the table is numbered twenty-nine.
- **Data:** the session table.
- **API and events:** the save and list actions.
- **UI:** the history section.
- **Repo placement:** the schema, the migration and the repo.
- **Dependencies:** CAT-106.
- **Acceptance:**
  - [ ] A saved session writes exactly one row.
  - [ ] No update or delete path exists for the table.
  - [ ] The creation timestamp is indexed.
- **Test plan:** repo tests plus the structural rules guard.
- **Sources:** repo verified at e248f30: the table definition and the repo.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-908 Five repo functions serve every host

- **Parent / sub-features:** CAT-907.
- **What it does:** The repo exposes save, list, last-session, day statistics, count and a mapper onto the planner's session shape, so the web, the headless server and the command line all read the same facts.
- **Rules and edge cases:**
  - 1. Save validates the submission and the evaluation against their schemas before writing, so a malformed record cannot enter the table.
  - 2. List is newest first with a limit clamped between one and one hundred, and a tie on the timestamp breaks by descending row id.
  - 3. Day statistics bucket by the first ten characters of the creation timestamp, which is the UTC day, and zero-fill every day in the window.
  - 4. The day window is clamped between one and thirty days and defaults to seven.
  - 5. The planner mapper converts stored rows into the planner's session shape, and invalid rows are skipped so the plan never lies.
  - 6. The count is used for the history header and is an honest total, not a capped list length.
- **Data:** reads and one append.
- **API and events:** save, list and GET.
- **UI:** the history section and the widget.
- **Repo placement:** the repo module.
- **Dependencies:** CAT-907.
- **Acceptance:**
  - [ ] A limit of zero is clamped to one.
  - [ ] Day statistics zero-fill days without sessions.
  - [ ] A corrupt row is skipped rather than guessed.
- **Test plan:** repo tests on the clamps and the zero fill.
- **Sources:** repo verified at e248f30: the repo's exported functions.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** day keys are ISO dates.

### CAT-909 There is no export, no delete and no retention window

- **Parent / sub-features:** CAT-907, CAT-908.
- **What it does:** Sessions cannot be exported, deleted or aged out. The ledger grows without a retention policy, and a corrupt row stays in place, skipped on read.
- **Rules and edge cases:**
  - 1. No export action exists in the handler's five actions and no export function exists in the repo.
  - 2. No delete path exists, and the structural test enforces its absence, so a learner cannot remove a session even by mistake.
  - 3. There is no retention window and no purge job, so the table grows with every completed session.
  - 4. A corrupt row is skipped on read and left in the table, which keeps the history honest but means a bad row persists.
  - 5. A deletion request would need an operator acting on the database directly, which the product does not provide for.
  - 6. These absences are recorded as gaps rather than as policy decisions documented anywhere in the repo.
- **Data:** the session table over time.
- **API and events:** the absence list.
- **UI:** no export or delete control.
- **Repo placement:** the handler's action union and the repo's exports.
- **Dependencies:** CAT-908.
- **Acceptance:**
  - [ ] No export action exists.
  - [ ] No delete function exists.
  - [ ] A corrupt row remains in the table and is skipped on read.
- **Test plan:** static checks on the action union and the repo exports.
- **Sources:** repo verified at e248f30: the handler and the repo.
- **Baseline:** `[~]` partial: an `exportSessions` action and a History export button exist. There is still no delete and no retention window, by design of the append-only ledger (rule 8).
- **Arabic and RTL:** no direction-specific behaviour.
