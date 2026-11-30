# 16.60 Plain language and terminology

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the wording rules that keep the interface readable. Core accessibility is 16.1.

### TRM-001 Glossary of product terms

- **Parent / sub-features:** TRM-000 plain language. Children TRM-002 to TRM-008.
- **What it does:** One glossary fixes the names for capture, inbox, course, note, highlight and review.
- **Rules and edge cases:**
  1. One term per concept.
  2. Both languages.
  3. Used in code keys and help.
  4. Change needs review.
  5. Table in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/glossary.ts` (new), tests `packages/core/tests/glossary.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] No second term for a concept.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-002 Reading level target

- **Parent / sub-features:** TRM-001.
- **What it does:** Interface text targets a plain reading level, about grade 8 (proposal).
- **Rules and edge cases:**
  1. Short sentences.
  2. Active voice.
  3. No jargon.
  4. Checked by script on English.
  5. Arabic reviewed by a person.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/level.ts` (new), tests `packages/core/tests/level.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Script passes on English.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-003 Error message style

- **Parent / sub-features:** TRM-001.
- **What it does:** Errors say what happened, why and what to do.
- **Rules and edge cases:**
  1. Three parts.
  2. No codes alone.
  3. No blame.
  4. Links to fixes.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Three parts present.
- **Test plan:** Copy review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-004 Button and menu labels

- **Parent / sub-features:** TRM-001.
- **What it does:** Labels start with a verb and avoid vague words.
- **Rules and edge cases:**
  1. Verb first.
  2. No OK or Submit alone.
  3. Same label same action.
  4. Length limits.
  5. Review table.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/labels.ts` (new), tests `packages/core/tests/labels.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Lint finds no vague labels.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-005 Dates, numbers and units in text

- **Parent / sub-features:** TRM-001.
- **What it does:** Text uses locale formats and avoids ambiguous short dates.
- **Rules and edge cases:**
  1. Month names in text.
  2. Relative plus absolute.
  3. Unit names written.
  4. Arabic Indic digit option.
  5. Test locales.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/formats.ts` (new), tests `packages/core/tests/formats.test.ts` (new)
- **Dependencies:** DTP-001
- **Acceptance:**
  - [ ] Month names used.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-006 Inclusive wording

- **Parent / sub-features:** TRM-001.
- **What it does:** Wording avoids assumptions about ability, gender and background.
- **Rules and edge cases:**
  1. Word list.
  2. Neutral forms in Arabic where possible.
  3. Reviewed per release.
  4. No idioms.
  5. Examples.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/inclusive.ts` (new), tests `packages/core/tests/inclusive.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Word list applied.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-007 Translation workflow

- **Parent / sub-features:** TRM-001.
- **What it does:** Strings live in files with context notes and a missing key check.
- **Rules and edge cases:**
  1. Context per string.
  2. Plural rules.
  3. Gender forms for Arabic.
  4. Missing key lint.
  5. Pseudo locale for tests.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/translation.ts` (new), tests `packages/core/tests/translation.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Missing key lint passes.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRM-008 Language tests

- **Parent / sub-features:** TRM-001.
- **What it does:** Tests with a pseudo locale and long strings.
- **Rules and edge cases:**
  1. Expansion 40 percent.
  2. RTL pseudo.
  3. No clipping.
  4. Plural cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/language/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] No clipping at 140 percent.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
