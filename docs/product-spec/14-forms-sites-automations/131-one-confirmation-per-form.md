# 14.131 One confirmation per form

Header: repo read at branch head `5a76cb5a` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a boundary a branching form runs into: when different answers lead down different paths, the owner expects different parting words per path, and this file states where those words live. Branching is `126-branching-by-section.md` (SCB-001); the confirmation page is `26-the-confirmation-page-after-submit.md` (THX-001's family); the scored form's own result content is `33-a-scored-form-with-an-answer-key.md` (QZK-001's family).

- SCB-001 routes forward to a section or to submit, so every path ends at the same submit; this entry states the consequence for the confirmation instead of leaving it to be discovered.
- The research file `../research/google-forms-inventory-02.md` (chunk 02, features 2 and 5; docs only, nothing executed) documents section routing with a submit terminal and one customizable confirmation message; no source in the tree shows per-branch confirmation pages, and this file takes no feature from a competitor's absence either.

### END-001 A form has one confirmation page, and a branch's parting words live in its final section

- **Parent / sub-features:** THX-001's family. Children END-001.1 (the single confirmation), END-001.2 (the final-section pattern).
- **What it does:** Whatever path a respondent walked, the submit lands on the form's one confirmation under THX-001's rules; a branch that needs its own farewell carries it as a content block in the final section of that branch, shown before the submit, never after it.
- **Rules and edge cases:**
  - 1. The confirmation is one per form: its facts (FRS-006) and its custom message (THX-002) are the same for every path, because the confirmation is the record of an act, and an act has one receipt.
  - 2. Branch-specific parting words are written as a text block in the branch's final section; the builder's branching view names this pattern where destinations are set, so the owner learns it at the moment of wanting it.
  - 3. A scored form is the stated exception in content only: the score shown after submit follows QZK-001's family, and the confirmation still carries THX-002's one message around it.
  - 4. A redirect (THX-003) is one per form for the same reason: a respondent's path changes what they saw, never where the receipt points.
- **Data:** none; this entry binds existing surfaces.
- **API and events:** none.
- **UI:** the branching view's hint line at the destination picker; the final-section text block is the ordinary content block of FFM-001's family.
- **Repo placement:** builder copy (`new`); no engine work.
- **Dependencies:** SCB-001; THX-001's family; FRS-006; QZK-001's family.
- **Acceptance:**
  - [ ] One confirmation and one redirect per form, regardless of path.
  - [ ] The destination picker names the final-section pattern.
- **Test plan:** a two-branch submit test asserting the same confirmation; a builder copy test.
- **Sources:** our design; SCB-001's route model read in the tree; the research file's feature 2 and 5 models (docs only) agree with the single-confirmation shape and nothing else was taken from them.
- **Baseline:** `[x]` by construction - one confirmation exists; the builder hint is `[ ]` new copy.
- **Arabic and RTL:** Parting words in a final section follow the section's own direction; the confirmation page follows THX-001's mirroring.

### END-002 No per-path confirmation pages, and the builder says why

- **Parent / sub-features:** END-001. Children: none.
- **What it does:** The builder does not offer a per-branch confirmation message or a per-branch redirect, and where an owner would look for one it states the single-confirmation rule and the final-section pattern, because a stated boundary costs one line and an unstated one costs a support thread.
- **Rules and edge cases:**
  - 1. No setting exists that varies the confirmation by path; a request for one is answered by END-001 rule 2's pattern, stated at the destination picker and in the confirmation's settings.
  - 2. The refusal is honest about the reason: the confirmation is the response's receipt (FRS-006), and a receipt that varies by path tempts it into carrying answers, which RSP-001's rule 3 forbids at any door.
- **Data:** none.
- **API and events:** none.
- **UI:** the two stated lines (destination picker, confirmation settings).
- **Repo placement:** builder copy (`new`).
- **Dependencies:** THX-001's family; RSP-001 rule 3.
- **Acceptance:**
  - [ ] No per-path confirmation or redirect setting exists.
  - [ ] The two hint lines are present.
- **Test plan:** a settings inspection test.
- **Sources:** our design; the receipt discipline of FRS-006 and RSP-001 applied to the confirmation surface.
- **Baseline:** `[x]` by construction today; the copy is `[ ]` new.
- **Arabic and RTL:** The hint lines are translated like every other builder string.
