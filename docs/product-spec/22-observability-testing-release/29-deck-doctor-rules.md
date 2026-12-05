# 22.29 Deck doctor rules and score

**Status:** reachable - `packages/core/src/doctor.ts` exists and the import graph reaches it; `packages/core/tests/doctor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/doctor.ts` (406 lines): `DoctorAction` kinds delete-card, suspend-card, rename-deck, regenerate-cloze and manual (line 14); `LEECH_LAPSE_THRESHOLD` 8 (line 85); manual hints for rules W1 minimum information, W2 avoid sets, W3 answer length, W9 source missing, W10 imagery, W14 context cue, W18 date stamp and W19 priority stamp; `calculateHealthScore` at line 121 (start 100, minus 5 per error, 2 per warning, 0.5 per info, 4 per leech, clamped 0 to 100 and rounded, an empty deck is 100); `diagnoseDeck` at line 137; `applyDoctorAction` at line 309; `suggestGenerationLadderForCard` at line 357. The doctor is pure and does no I/O. This file states test and release rules for the doctor, and the learner-facing behaviour sits in other lanes.

### REL-2631 The health score formula

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** The score is one formula with five terms and a clamp, and tests pin it.
- **Rules and edge cases:**
  - 1. The score starts at 100.
  - 2. Errors cost 5, warnings 2, infos 0.5 and leeches 4 each.
  - 3. The result is rounded and clamped to 0 to 100.
  - 4. An empty deck scores 100.
  - 5. Total cards of 0 returns 100 even if counts are given.
  - 6. The score is explained in words on the screen.
  - 7. The score is a deck property and is never a grade of the learner.
  - 8. A test with 1 error, 2 warnings, 2 infos and 1 leech asserts 100 minus 5 minus 4 minus 1 minus 4, which is 86.
- **Data:** none.
- **API and events:** none.
- **UI:** a score line.
- **Repo placement:** `packages/core/src/doctor.ts:121`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] The formula is exact.
  - [ ] Empty is 100.
- **Test plan:** an 86 test; an empty test; a clamp test.
- **Sources:** `packages/core/src/doctor.ts:109` to `:127`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The score uses the user's numerals.

### REL-2632 Leeches

- **Parent / sub-features:** REL-2631.
- **What it does:** A card with 8 lapses is a leech and is treated as one finding.
- **Rules and edge cases:**
  - 1. The threshold is `LEECH_LAPSE_THRESHOLD`, 8.
  - 2. A card at 8 lapses is a leech.
  - 3. A card at 7 is not.
  - 4. A leech costs 4 points.
  - 5. The fix is a suspend action or a manual rewrite hint.
  - 6. A leech is never deleted by the doctor on its own.
  - 7. The learner can ignore a leech and the choice is kept.
  - 8. A test uses lapses 7 and 8 and asserts the difference.
- **Data:** lapses on the card, existing.
- **API and events:** none.
- **UI:** a leech list.
- **Repo placement:** `packages/core/src/doctor.ts:85`.
- **Dependencies:** REL-2631.
- **Acceptance:**
  - [ ] Eight is the line.
  - [ ] Delete is never automatic.
- **Test plan:** a boundary test; a no-delete test; an ignore test.
- **Sources:** `packages/core/src/doctor.ts:85`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The list mirrors.

### REL-2633 Five action kinds

- **Parent / sub-features:** REL-2631.
- **What it does:** Every fix is one of five kinds and each says why.
- **Rules and edge cases:**
  - 1. delete-card carries a card id, a rule and a reason.
  - 2. suspend-card carries a card id and a rule.
  - 3. rename-deck carries a deck id and a new name.
  - 4. regenerate-cloze carries a card id.
  - 5. manual carries rule, card ids and a hint, and changes nothing.
  - 6. Nothing runs without the learner choosing it.
  - 7. A delete is shown with the card text before it is applied.
  - 8. A test builds one of each action and asserts the fields.
- **Data:** none.
- **API and events:** none. Events: `doctor.action.applied` (`new`).
- **UI:** an action list with a preview.
- **Repo placement:** `packages/core/src/doctor.ts:14`.
- **Dependencies:** REL-2631.
- **Acceptance:**
  - [ ] Nothing runs unasked.
  - [ ] A delete is previewed.
- **Test plan:** a five-kind test; a no-run test; a preview test.
- **Sources:** `packages/core/src/doctor.ts:14`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The preview shows card text in its own direction.

### REL-2634 Applying an action safely

- **Parent / sub-features:** REL-2631.
- **What it does:** Applying an action is one step that can be undone.
- **Rules and edge cases:**
  - 1. `applyDoctorAction` returns the operation to perform and does no I/O itself.
  - 2. A delete is held for 30 seconds in a trash before it is final, `proposal`.
  - 3. A suspend is reversible.
  - 4. A rename keeps the old name in history.
  - 5. A batch of actions is one transaction.
  - 6. A failed action leaves the deck as it was.
  - 7. The result states how many cards changed.
  - 8. A test applies a batch with one failing action and asserts nothing changed.
- **Data:** none new.
- **API and events:** none.
- **UI:** an undo toast.
- **Repo placement:** `packages/core/src/doctor.ts:309`.
- **Dependencies:** REL-2631.
- **Acceptance:**
  - [ ] A batch is atomic.
  - [ ] A delete can be undone.
- **Test plan:** an atomic test; an undo test; a count test.
- **Sources:** `packages/core/src/doctor.ts:78` and `:309`.
- **Baseline:** `[~]` the function exists, undo is `[ ]`.
- **Arabic and RTL:** The toast mirrors.

### REL-2635 Rule hints

- **Parent / sub-features:** REL-2631.
- **What it does:** Eight rules have hints that name the idea and the fix.
- **Rules and edge cases:**
  - 1. W1, W2, W3, W9, W10, W14, W18 and W19 each have a hint.
  - 2. A hint names the principle and the fix.
  - 3. A hint cites its source by name only, with no link.
  - 4. A rule with no hint is a build error, `proposal`.
  - 5. Hints are English in code, Arabic hints are a gap.
  - 6. A hint is advice, not a verdict.
  - 7. The doctor never changes a card because of a hint.
  - 8. A test asserts every rule id the linter can emit has a hint or an automatic fix.
- **Data:** none.
- **API and events:** none.
- **UI:** a hint line.
- **Repo placement:** `packages/core/src/doctor.ts:89`.
- **Dependencies:** REL-2631.
- **Acceptance:**
  - [ ] Every rule has a hint or fix.
  - [ ] A hint never edits.
- **Test plan:** a coverage test; a no-edit test; a source-name test.
- **Sources:** `packages/core/src/doctor.ts:89` to `:108`.
- **Baseline:** `[~]` eight hints exist, coverage is `[unverified]`.
- **Arabic and RTL:** Arabic hints are required for release of an Arabic UI.

### REL-2636 Doctor determinism

- **Parent / sub-features:** REL-2631.
- **What it does:** The same deck gives the same diagnosis in the same order.
- **Rules and edge cases:**
  - 1. `diagnoseDeck` is pure.
  - 2. Findings are ordered by rule id and then card id.
  - 3. Actions are ordered the same way.
  - 4. The deck is not changed by diagnosis.
  - 5. A deck of 10000 cards is diagnosed within 2 seconds, `proposal`.
  - 6. Duplicate pairs are listed once, not twice.
  - 7. No randomness is used.
  - 8. A test diagnoses a deck twice and asserts equal output.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/doctor.ts:137`.
- **Dependencies:** REL-2631.
- **Acceptance:**
  - [ ] Output is equal across runs.
  - [ ] Duplicates are listed once.
- **Test plan:** an equality test; a 10000-card test; a duplicate test.
- **Sources:** `packages/core/src/doctor.ts:137`.
- **Baseline:** `[x]` pure by header, bounds are proposals.
- **Arabic and RTL:** Not applicable.
