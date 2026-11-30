# 28.02 Toulmin argument structure

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/dialectic/toulmin-engine.ts`: the node and relation enumerations, the node, edge and graph schemas, and `evaluateToulminGraph` with its scoring weights. The graph model is pure domain logic and is exported from the core package; nothing in this file needs a migration.

### DIA-201 The six node types

- **Parent / sub-features:** area 28. Children DIA-202 (relations), DIA-205 (vulnerabilities).
- **What it does:** An argument is built from six kinds of node, each with one job. A claim is the assertion. A ground is the evidence. A warrant is the rule that lets evidence support the claim. A backing supports the warrant itself. A qualifier states how strongly the claim holds. A rebuttal states where it fails.
- **Rules and edge cases:**
  - 1. The node type is one of exactly six values and nothing else is accepted.
  - 2. Every node carries text, so a type without content cannot exist.
  - 3. A graph may hold any number of each type, including zero. The evaluator treats an empty type as a missing element rather than an error.
  - 4. A qualifier is not a claim with weaker wording. It is its own node, so an argument can be checked for having one at all.
  - 5. A rebuttal is a boundary condition, not a counter-argument. It names where the claim stops holding, which is why it attaches to a claim or a warrant rather than replacing them.
  - 6. The six types are fixed in the schema. Adding a seventh type is a schema change and would break every stored graph, so it needs a versioned migration rather than an extension.
  - 7. Node text is free text with no length cap in the schema beyond non-empty, so the interface owns any display limit.
- **Data:** no table. Graphs are values validated by `toulminArgumentGraphSchema`.
- **API and events:** none today. The graph is built and evaluated in the core package.
- **UI:** not rendered today. The debate arena uses a flat turn transcript instead of a graph.
- **Repo placement:** `packages/core/src/dialectic/toulmin-engine.ts` (`toulminNodeTypeSchema`, exists).
- **Dependencies:** none.
- **Acceptance:**
  - [ ] An unknown node type is rejected by the schema.
  - [ ] A node with empty text is rejected.
  - [ ] A graph with no qualifier and no rebuttal still validates, and the evaluator reports the absence.
- **Test plan:** schema tests per type; a validation test for the empty text case.
- **Sources:** repo verified at e248f30: `toulminNodeTypeSchema` with its inline definitions.
- **Baseline:** `[x]` schema exists; `[ ]` no surface renders a graph.
- **Arabic and RTL:** node text may be Arabic; no direction is stored per node, so mixed-direction text depends on the renderer.

### DIA-202 The five relations and edge strength

- **Parent / sub-features:** DIA-201. Children DIA-205, DIA-206.
- **What it does:** Nodes are joined by directed edges that say what the connection means: supports, warrants, backs, qualifies or rebuts. An edge also carries a strength between zero and one, defaulting to full strength.
- **Rules and edge cases:**
  - 1. The relation is one of five values. An unknown relation is rejected.
  - 2. An edge names a source and a target node id, and both must exist in the graph for the edge to mean anything. The schema checks that both are non-empty strings; it does not check that they resolve.
  - 3. Edge strength defaults to one and is bounded between zero and one. It is advisory input to a reader, not a weight in the score.
  - 4. The evaluator's checks use only the relation and the endpoints, never the strength, so a weak edge counts exactly like a strong one.
  - 5. A claim with no incoming edge of relation supports or warrants is treated as floating, which is DIA-205.
  - 6. An edge pointing at a node id that does not exist is silently ignored by the evaluator rather than reported, so a broken graph can score as if the edge were absent.
- **Data:** edges live inside the graph value, not in a table.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** `toulminEdgeSchema`, `toulminRelationSchema`, `evaluateToulminGraph`.
- **Dependencies:** DIA-201.
- **Acceptance:**
  - [ ] An unknown relation is rejected.
  - [ ] An edge strength outside zero to one is rejected.
  - [ ] An edge with an unresolvable target does not change the score compared with omitting it.
- **Test plan:** schema tests for the bounds; an evaluator test that compares a dangling edge with no edge.
- **Sources:** repo verified at e248f30: `toulminEdgeSchema` and the incoming-edge check.
- **Baseline:** `[x]` schema and evaluator exist; the dangling-edge behaviour is a documented gap.
- **Arabic and RTL:** no direction-specific behaviour; edge labels are internal values.

### DIA-203 Node provenance: author role, confidence and verification

- **Parent / sub-features:** DIA-201.
- **What it does:** Every node records who asserted it, how confident that assertion is, and whether a human has verified it. This is what lets a reviewer separate the learner's own claims from the two agent sides.
- **Rules and edge cases:**
  - 1. The author role is one of thesis, antithesis, learner or neutral, and defaults to neutral.
  - 2. Confidence is a number between zero and one and defaults to 0.8.
  - 3. Verified is a boolean and defaults to false. Nothing in the engine sets it to true, so verification is an explicit human act.
  - 4. Confidence and verification do not enter the rigor score. They are metadata for a reviewer and for any future weighting.
  - 5. A node may carry arbitrary metadata as a record of unknown values, which is where a caller stores its own identifiers without a schema change.
  - 6. Because confidence defaults to 0.8 rather than to zero, a node created without an explicit value looks more than half confident. A surface that means to record low confidence must set it.
- **Data:** fields on the node value.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** `toulminNodeSchema`.
- **Dependencies:** DIA-201.
- **Acceptance:**
  - [ ] A node without an author role reads as neutral.
  - [ ] A node without confidence reads as 0.8, not zero.
  - [ ] A verified node is never produced by the evaluator.
- **Test plan:** default-value tests for the three fields.
- **Sources:** repo verified at e248f30: `toulminNodeSchema` defaults.
- **Baseline:** `[x]` schema exists; no surface sets verification.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-204 Graph identity and the primary claim

- **Parent / sub-features:** DIA-201.
- **What it does:** A graph carries its own id, its topic, a pointer to the primary claim, and optionally a creation time. The primary claim is what the overconfidence check reports against when a graph has claims but no qualifier and no rebuttal.
- **Rules and edge cases:**
  - 1. The graph id, the topic and the primary claim id are all required and non-empty.
  - 2. The primary claim id is not validated against the node list, so a graph can name a claim that does not exist. The vulnerability then reports against an id no node carries.
  - 3. The creation time is optional and is not written by the evaluator.
  - 4. Two graphs with the same id are not prevented, because graphs are values rather than rows.
  - 5. The topic is used in generated flashcard tags when a graph is converted, so it should be short and stable.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `toulminArgumentGraphSchema`.
- **Dependencies:** DIA-201.
- **Acceptance:**
  - [ ] A graph without a primary claim id is rejected.
  - [ ] A primary claim id that matches no node still validates, and the evaluator reports against that id.
  - [ ] The topic appears in generated flashcard tags.
- **Test plan:** schema tests; an evaluator test with a dangling primary claim id.
- **Sources:** repo verified at e248f30: `toulminArgumentGraphSchema`.
- **Baseline:** `[~]` schema exists; the primary claim id is unchecked.
- **Arabic and RTL:** the topic may be Arabic and appears in tags, which stay left-to-right and lower-cased.

### DIA-205 A claim with no support is a critical finding

- **Parent / sub-features:** DIA-202, DIA-204.
- **What it does:** For every claim, the evaluator checks whether any edge of relation supports or warrants points at it. A claim with none is reported as a floating claim at critical severity, with a recommendation to attach evidence.
- **Rules and edge cases:**
  - 1. Only the supports and warrants relations satisfy the check. An edge that only backs or qualifies a claim does not.
  - 2. The finding is reported per claim, so three unsupported claims produce three findings.
  - 3. The issue text quotes the first forty characters of the claim, which is what makes the finding readable in a list.
  - 4. Critical severity removes the five-point bonus in the score. It does not zero the score.
  - 5. A claim supported only by another claim passes the check, because the relation is what matters, not the source node type. A chain of claims with no ground still scores low through the grounding ratio.
  - 6. The finding carries a node id, so a surface can highlight the exact node.
- **Data:** derived, not stored.
- **API and events:** none.
- **UI:** none today; a future graph view highlights the node.
- **Repo placement:** `evaluateToulminGraph`, first check.
- **Dependencies:** DIA-202, DIA-204.
- **Acceptance:**
  - [ ] A claim with only a backing edge is still reported as floating.
  - [ ] Two unsupported claims produce two findings.
  - [ ] A graph with a critical finding loses the five-point bonus.
- **Test plan:** evaluator unit tests for each rule; a test on the exact bonus arithmetic.
- **Sources:** repo verified at e248f30: the floating-claim loop.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the quoted claim text renders in its own direction inside an interface-direction list.

### DIA-206 A warrant with no backing is a moderate finding

- **Parent / sub-features:** DIA-202.
- **What it does:** For every warrant, the evaluator checks whether a backing edge points at it. A warrant with none is reported at moderate severity with a recommendation to link a principle or a study.
- **Rules and edge cases:**
  - 1. Only the backs relation satisfies the check.
  - 2. The finding is per warrant, and each quotes the first forty characters of the warrant text.
  - 3. Moderate severity does not remove the bonus; only a critical finding does.
  - 4. The backing ratio counts backings against warrants, capped at one, so surplus backings do not lift the score above the cap.
  - 5. A graph with no warrants at all produces no finding of this kind and receives the fixed fifteen-point warrant component, which is a design choice worth knowing: the score rewards having a warrant, not the absence of one.
  - 6. A warrant with a backing of any strength passes, because strength is not consulted.
- **Data:** derived.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** `evaluateToulminGraph`, second check.
- **Dependencies:** DIA-202.
- **Acceptance:**
  - [ ] A warrant with a zero-strength backing edge passes the check.
  - [ ] Three unbacked warrants produce three findings.
  - [ ] A graph with no warrants still receives the fifteen-point component.
- **Test plan:** evaluator tests for the three cases, including the zero-strength edge.
- **Sources:** repo verified at e248f30: the unbacked-warrant loop and the score formula.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** as DIA-205.

### DIA-207 A claim with no qualifier and no rebuttal is overconfident

- **Parent / sub-features:** DIA-205, DIA-206.
- **What it does:** When a graph has at least one claim and neither a qualifier nor a rebuttal, the evaluator reports a moderate finding against the primary claim: the argument asserts unconditional certainty.
- **Rules and edge cases:**
  - 1. The finding appears only when both the qualifier list and the rebuttal list are empty. One of either is enough to suppress it.
  - 2. The finding is reported once per graph, against the primary claim id, not once per claim.
  - 3. A graph with no claims produces no finding, because the check is guarded on having at least one claim.
  - 4. The recommendation names the fix in the model's own vocabulary: add counter-conditions or a modal qualifier.
  - 5. Suppressing the finding does not by itself raise the score much, because the rebuttal integrity component values a qualifier at 0.4 of its 20 points.
  - 6. The check is independent of whether the claim is grounded, so an ungrounded and unqualified argument collects both findings.
- **Data:** derived.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** `evaluateToulminGraph`, third check.
- **Dependencies:** DIA-205.
- **Acceptance:**
  - [ ] Adding a qualifier alone suppresses the finding.
  - [ ] A graph with no claims produces no finding.
  - [ ] An ungrounded, unqualified graph collects both findings.
- **Test plan:** evaluator tests for each rule.
- **Sources:** repo verified at e248f30: the qualifier and rebuttal guard.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** as DIA-205.

### DIA-208 The rigor score and its weights

- **Parent / sub-features:** DIA-209 (sub-metrics). Children DIA-210 (Bloom flag).
- **What it does:** The evaluator returns a score from zero to one hundred, built from four weighted parts and one bonus: grounding at 35, warrant backing at 25, rebuttal integrity at 20, a flat 15 for having any warrant, and 5 when there is no critical finding.
- **Rules and edge cases:**
  - 1. The score is rounded to an integer and clamped between zero and one hundred.
  - 2. The flat 15 is awarded whenever the graph has at least one warrant, even if that warrant is unbacked.
  - 3. The 5-point bonus is removed when any finding is critical, and is unaffected by moderate findings.
  - 4. The maximum reachable score is 100 only when every ratio is at its cap, a warrant exists and no critical finding exists.
  - 5. A graph with no claims scores zero on grounding and can still collect the warrant and bonus points, so a graph about nothing can score in the twenties.
  - 6. The score is a structural measure of the argument as drawn. It is not a judgment of whether the claim is true, and the evaluator says nothing about truth.
- **Data:** derived.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** `evaluateToulminGraph`, the composite score block.
- **Dependencies:** DIA-205, DIA-206, DIA-209.
- **Acceptance:**
  - [ ] A fully grounded, backed, qualified and rebutted graph scores 100.
  - [ ] Removing the only warrant drops both the 15 and the backing component.
  - [ ] A moderate-only graph keeps the 5-point bonus.
- **Test plan:** arithmetic unit tests at the boundaries, plus one empty-graph test.
- **Sources:** repo verified at e248f30: the score formula.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the score is a number rendered with the reader's numerals.

### DIA-209 The three sub-metrics

- **Parent / sub-features:** DIA-208.
- **What it does:** Beside the score, the evaluator returns three ratios that explain it: the grounding ratio, the warrant backing ratio, and rebuttal integrity.
- **Rules and edge cases:**
  - 1. The grounding ratio is grounds divided by claims, capped at one, and is zero when there are no claims.
  - 2. The warrant backing ratio is backings divided by warrants, capped at one, and is 0.5 when there are no warrants. That 0.5 default is what gives a warrantless graph half of the 25-point component.
  - 3. Rebuttal integrity is 0.6 when any rebuttal exists plus 0.4 when any qualifier exists, so it can be 0, 0.4, 0.6 or 1.
  - 4. The ratios are returned as they are computed, not rounded, so a caller can display them at its own precision.
  - 5. Because the ratios are capped, extra grounds beyond one per claim add nothing to the score. Volume of evidence is not rewarded past parity.
  - 6. The 0.5 warrant default means a graph with claims and grounds but no warrant scores better on that component than a graph with an unbacked warrant. That asymmetry is worth stating in any surface that shows the numbers.
- **Data:** derived.
- **API and events:** none.
- **UI:** none today; a future inspector shows the three bars.
- **Repo placement:** the sub-metric block in `evaluateToulminGraph`.
- **Dependencies:** DIA-208.
- **Acceptance:**
  - [ ] The warrant backing ratio reads 0.5 when no warrant exists.
  - [ ] Five grounds for one claim do not raise the grounding ratio above one.
  - [ ] A rebuttal with no qualifier yields 0.6.
- **Test plan:** unit tests for each ratio at its edges.
- **Sources:** repo verified at e248f30: the sub-metric computations.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** ratios render as percentages with the reader's numerals.

### DIA-210 Strengths and the Bloom-6 synthesis flag

- **Parent / sub-features:** DIA-208, DIA-209.
- **What it does:** The evaluator also returns the argument's strengths and a flag saying whether the graph reaches what the code calls a Bloom level six synthesis: a score of at least 75, with at least one rebuttal and at least one backing.
- **Rules and edge cases:**
  - 1. A strength is recorded for two or more grounds, for any backing, and for any rebuttal. There is no strength recorded for a qualifier alone.
  - 2. The synthesis flag requires all three conditions at once: score at least 75, one rebuttal, one backing.
  - 3. A graph with a high score but no rebuttal is not flagged, which is the point: certainty without boundaries does not count as synthesis.
  - 4. The strengths list can be empty, and the flag false, on a valid graph.
  - 5. Neither the strengths nor the flag is stored. They are computed per call.
  - 6. The flag is the only place the evaluator makes a claim about the learner's level, and it is a structural threshold rather than an assessment of the person.
- **Data:** derived.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** the strengths block and the flag computation.
- **Dependencies:** DIA-208.
- **Acceptance:**
  - [ ] A 75-plus graph without a rebuttal is not flagged.
  - [ ] Two grounds produce a grounding strength.
  - [ ] A graph with no strengths returns an empty list and a false flag.
- **Test plan:** unit tests for each condition and one combined positive case.
- **Sources:** repo verified at e248f30: the strengths and flag logic.
- **Baseline:** `[x]` implemented; no surface displays it.
- **Arabic and RTL:** strength text is a translated string; the flag has no direction-specific behaviour.
