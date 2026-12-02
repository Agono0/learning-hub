# 24.104 Exam question numeric tolerance grading depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-732+). Anchors: grading ARE-360, editor ARE-419, question types ARE-247, forms FRM block.

### ARE-732 Numeric answer model

- **Parent / sub-features:** ARE-360.
- **What it does:** numeric questions define an expected value with a tolerance (absolute or percent) and unit rules; the model documents how matches compute.
- **Rules and edge cases:**
  1. The author sets the expected value, tolerance type (absolute or percent) and tolerance value; all three render in the editor summary.
  2. The match rule documents: the learner's answer parses to a number, then compares within tolerance; the parsing rules (decimal separator per locale) document.
  3. Unit requirements are per question: unitless, unit-required (with accepted unit list), or unit-ignored, stated on the question.
  4. The model never rounds the learner's answer before comparing; rounding behavior states in help.
  5. The expected value and tolerance version with the question (ARE-378).
- **Data:** Numeric answer config per question version.
- **API and events:** Exam routes.
- **UI:** Numeric answer editor.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-247, ARE-360, ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tolerance computation (unit tests with fixtures).
  - [ ] Locale parsing (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic-Indic digit input parses per FRM-004 rules.

### ARE-733 Unit handling and conversion honesty

- **Parent / sub-features:** ARE-732.
- **What it does:** unit-required questions match against the accepted unit list only; the app performs no unit conversion, stated plainly to authors and learners.
- **Rules and edge cases:**
  1. The accepted unit list authors per question with canonical spellings; synonyms list explicitly per unit.
  2. No conversion happens: an answer in a non-listed unit marks wrong, and the docs tell authors to list all accepted units.
  3. The learner-facing question states the expected unit where the author chooses to show it (default shown).
  4. Unit matching is case-insensitive per documented normalization.
  5. The editor warns when no units are listed on a unit-required question, as authoring guidance.
- **Data:** Unit lists per question version.
- **API and events:** Exam routes.
- **UI:** Unit editor; question display.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-419, ARE-732.
- **Acceptance:**
  - [ ] No conversion (code review check).
  - [ ] Normalization rules (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Unit synonyms can include Arabic unit names, author-supplied.

### ARE-734 Partial credit for near answers

- **Parent / sub-features:** ARE-732.
- **What it does:** numeric questions can award partial credit bands (for example, half credit within doubled tolerance); bands author per question and state in the review.
- **Rules and edge cases:**
  1. Bands author as (multiplier, credit) pairs, ordered, validated for overlap.
  2. The review shows which band the answer hit with the computed value, factual.
  3. Bands version with the question.
  4. The grading log records the band computation for audit (ARE-570).
  5. The docs state partial credit is an authoring choice, not a default.
- **Data:** Band config per question version.
- **API and events:** Exam routes.
- **UI:** Band editor; review display.
- **Repo placement:** Exam editor; results.
- **Dependencies:** ARE-360, ARE-570, ARE-732.
- **Acceptance:**
  - [ ] Band computation (unit tests).
  - [ ] Overlap validation (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-735 Expression entry and simplification

- **Parent / sub-features:** ARE-732.
- **What it does:** where enabled per question, learners enter simple expressions (for example, 3/4 or 2+5); the parser evaluates documented operations only, listed to the learner.
- **Rules and edge cases:**
  1. The supported operation set (arithmetic, parentheses, fractions) lists on the input affordance.
  2. Unsupported input rejects with a plain message, never silent truncation.
  3. The parser's behavior documents with examples; it is a fixed implementation, not a computer-algebra system, stated.
  4. Evaluation happens once at submit; the evaluated value shows in review with the original text.
  5. The entry surface follows FRM-004 input rules.
- **Data:** Answer text plus evaluated value.
- **API and events:** Exam routes.
- **UI:** Expression input.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-732, FRM-004.
- **Acceptance:**
  - [ ] Fixed operation set (unit tests).
  - [ ] Rejection messaging (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Input accepts Arabic-Indic digits per FRM-004.

### ARE-736 Numeric grading in review and disputes

- **Parent / sub-features:** ARE-732.
- **What it does:** review surfaces show numeric grading transparently: expected value, tolerance, the learner's parsed value, and the match result.
- **Rules and edge cases:**
  1. The review renders all four elements per numeric question, per locale formatting (FMT rules).
  2. Disputes on parsing (for example, separator confusion) route through appeals (ARE-468) with the parse display as evidence.
  3. The teacher sees the same transparency view per attempt in grading.
  4. Regrades of numeric questions follow ARE-618 with key corrections.
  5. The docs state the transparency view exists so numeric grading is explainable.
- **Data:** Grading detail rows.
- **API and events:** Exam routes.
- **UI:** Review surfaces.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-468, ARE-618, ARE-732, FMT-002.
- **Acceptance:**
  - [ ] Four-element rendering (UI test).
  - [ ] Locale formatting (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals render per SET-013 in review.

### ARE-737 Numeric answers in paper hybrid flow

- **Parent / sub-features:** ARE-732.
- **What it does:** paper-entered numeric answers (ARE-685) apply the same tolerance rules; entry ambiguities (unclear digits) route to the ambiguity queue, never guessed.
- **Rules and edge cases:**
  1. The entry surface shows the parsed value at entry time for confirmation.
  2. Ambiguous entries queue for teacher resolution (ARE-685 rules), with the scanned context where available.
  3. Resolved entries grade per the same tolerance model.
  4. The audit package (ARE-689) lists numeric entry amendments with before and after values.
  5. The docs state paper numeric grading matches digital grading exactly.
- **Data:** Entry rows with parse confirmations.
- **API and events:** Exam routes.
- **UI:** Entry surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-685, ARE-689, ARE-732.
- **Acceptance:**
  - [ ] Same-model grading (unit test).
  - [ ] Amendment listing (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Entry surfaces render RTL.
