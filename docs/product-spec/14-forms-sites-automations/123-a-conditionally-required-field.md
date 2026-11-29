# 14.123 A conditionally required field

Header: repo read at branch head `119e0b66` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the field that is required only when a condition holds: visible either way, demanding an answer only when another answer says it must. Conditional visibility is FFM-005 (`02-form-builder-and-fields.md`), whose operators and no-cycle rules this file reuses; validation at submit is `03-form-publishing-and-responses.md`'s family.

Read in the tree before writing:

- FFM-005's operator set and same-form-earlier-field rule (the condition vocabulary, reused verbatim)

### CRQ-001 A field's requiredness can depend on another answer, evaluated on the server like every rule

- **Parent / sub-features:** FFM-005's family.
- **What it does:** A field gains an optional required-when rule (one field, one operator, one value, from FFM-005's vocabulary); when the condition holds, the field behaves as required; when it does not, the field is optional.
- **Rules and edge cases:**
  - 1. Required-when and visibility are separate axes and never merge: a field can be always visible but conditionally required, and a hidden field is never required (FFM-005's rule, restated because the two interact here), because one axis deciding both is how respondents get trapped into unanswerable forms.
  - 2. The mark is honest in the browser: the field's required marker appears and disappears live as the trigger answer changes, with the same evaluation pass as visibility (FFM-005.2), because a marker that only appears at submit is a gotcha, not a rule.
  - 3. The server re-evaluates at submit (03's family): a crafted request that skips a conditionally required answer is refused with the field named, exactly as a plain required miss is, because client-side requiredness is a courtesy, never the rule.
  - 4. The condition follows FFM-005's ordering: the trigger field must be earlier on the form, and a rule pointing at a later field or itself is refused in the builder with the reason.
  - 5. A matrix (60's family) and an "Other" text (OTO-001) keep their own requiredness models and cannot carry this rule, because stacking two requiredness systems on one field is a contradiction the owner should not be offered.
  - 6. Editing the rule on a live form follows LFE-001's discipline: existing responses keep their validity as submitted, and the rule applies from its save onward.
  - 7. A test covers live marker flip, server refusal, ordering refusal and the live-form edit seam.
- **Data:** the field definition gains `requiredWhen` (field id, operator, value) in the form schema; a new migration `0114_field_required_when` for the column.
- **API and events:** none new; submit validation reads the rule.
- **UI:** the builder's required-when row beside the required toggle; the live marker on the respondent's form.
- **Repo placement:** the builder (`apps/web`, `edit`), the validator with 03's submit checks (`edit`), the migration with the others.
- **Dependencies:** FFM-005; 03's family; LFE-001; OTO-001; 60's family.
- **Acceptance:**
  - [ ] The marker follows the answer live; the server enforces; ordering and stacking refusals hold.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no required-when rule exists; only the static flag.
- **Arabic and RTL:** the marker and refusal messages localize and mirror.

### CRQ-002 The respondent is told why an answer is suddenly demanded

- **Parent / sub-features:** CRQ-001.
- **What it does:** When a submit fails on a conditionally required field, the message names the condition in words - "this is required because you answered X to Y" - so the demand reads as the form's logic, not its mood.
- **Rules and edge cases:**
  - 1. The message is generated from the rule itself, never owner-authored free text, because an owner's prose drifts from the rule and the rule is the truth (the same generated-copy discipline as the refusal messages in 11's family).
  - 2. The message names the triggering answer as the respondent gave it, in their language and direction, because "because you answered true to question 4" is no help to someone who answered in Arabic.
  - 3. A test covers the generated message against a rule and its localization.
- **Data:** none.
- **API and events:** none.
- **UI:** the generated refusal message under the field.
- **Repo placement:** with CRQ-001.
- **Dependencies:** CRQ-001.
- **Acceptance:**
  - [ ] The message names the condition and the answer, in the respondent's language.
- **Test plan:** the message test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the message localizes and mirrors.
