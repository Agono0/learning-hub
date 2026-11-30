# 14.125 Branching is two rules

Header: repo read at branch head `3822e561` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the deliberate absence of if-then-else inside one automation, and the pattern that replaces it. The rule model is `05-automation-engine.md` (AUE-001, conditions gate the whole rule); conditions' vocabulary is AUE-003; the index is `119-the-automation-index.md` (AIX-001).

Read in the tree before writing:

- AUE-003's operators (the negations an else-rule needs)

### BRN-001 A rule has one path; an "else" is a second rule the builder offers to make

- **Parent / sub-features:** AUE-001's family.
- **What it does:** When the owner needs different actions for the matching and non-matching cases, the builder offers "add the else rule": a clone with the same trigger, the negated condition and empty actions, named as the original's else.
- **Rules and edge cases:**
  - 1. In-rule branching is refused because a rule's run history (AUE-008) reads one outcome per run; a branched rule's history would need a path dimension, and every later tool - dry runs, quotas, failure mail - would inherit that complexity for a need two rules already meet.
  - 2. The negation is mechanical: the builder negates the top condition group (all-of becomes any-negated, per De Morgan on AUE-003's operators), and the generated rule's description says "the else of <name>," because a hand-negated condition is where owners produce overlaps and gaps without noticing.
  - 3. The two rules are independent afterward: editing one never edits the other, and the index (AIX-001) shows them as ordinary neighbors, because a hidden linkage is a constraint that outlives its reason.
  - 4. Overlap between the two is not an error: both rules firing on one response is two sends the owner configured, and the dry run (AUE-007) shows it, because the engine runs rules, not intentions.
  - 5. The gap case - a response matching neither - is visible in each rule's conditions and in the dry run, stated here so "nothing happened" is debuggable with the tools that exist.
  - 6. A test covers the mechanical negation for each operator and the independence of the pair after creation.
- **Data:** none; both are ordinary rules.
- **API and events:** none; the clone is the builder composing existing calls.
- **UI:** the "add the else rule" action in the builder's condition panel.
- **Repo placement:** the builder (`apps/web`, `edit`), the negation as a pure function with tests (`packages/core/src/`, `new`).
- **Dependencies:** AUE-001; AUE-003; AUE-007; AIX-001.
- **Acceptance:**
  - [ ] The else rule is generated with a correct negation; the pair is independent afterward.
- **Test plan:** the operator table test; the independence test.
- **Sources:** `../research/airtable-inventory-01-views-automations-interfaces.md` section 2 (conditional branches in action sets; the pattern refused) and our design.
- **Baseline:** [ ] no branching or else-offer exists.
- **Arabic and RTL:** the generated description localizes; operator names keep their forms.

### BRN-002 When the owner truly needs a decision tree, the answer is named rules, not nesting

- **Parent / sub-features:** BRN-001.
- **What it does:** A multi-way split (three or more paths) is built as one rule per path with mutually exclusive conditions, and the builder's condition panel states this pattern in one line when the owner adds a third condition group.
- **Rules and edge cases:**
  - 1. The line names the exit: "for three or more paths, use one rule per path; conditions make them exclusive," because discovering the pattern by trial is how owners end up with double-sends.
  - 2. Mutual exclusivity is the owner's responsibility, checked with the dry run, never enforced by the engine, because an exclusivity proof over AUE-003's operators is a solver, not a form feature.
  - 3. A test covers the line appearing at the third group.
- **Data:** none.
- **API and events:** none.
- **UI:** the pattern line.
- **Repo placement:** with BRN-001.
- **Dependencies:** BRN-001; AUE-003.
- **Acceptance:**
  - [ ] The line appears; no exclusivity enforcement pretends to exist.
- **Test plan:** the copy test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the line localizes.
