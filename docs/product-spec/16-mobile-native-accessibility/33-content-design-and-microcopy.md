# 16.33 Content design and microcopy

**Status:** reachable - `packages/core/src/content/rules.ts` exists and the import graph reaches it; `packages/core/tests/capture-rules.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover copy rules, glossary, empty states, dialogs, tone, help links, names and review. Core accessibility is 16.1.

### LBL-001 Microcopy rules

- **Parent / sub-features:** LBL-000 content design. Children LBL-002 to LBL-008.
- **What it does:** A short rule set governs button labels, errors and empty states in English and Arabic.
- **Rules and edge cases:**
  1. Buttons start with a verb.
  2. No blame wording.
  3. One idea per sentence, under 20 words (proposal).
  4. Terms are fixed in a glossary.
  5. No emdash and no slang.
  6. Every string has a translator note when ambiguous.
- **Data:** strings.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/content/rules.ts` (built), tests `packages/core/tests/rules.test.ts` (built)
- **Dependencies:** HFB-005, TZN-006
- **Acceptance:**
  - [x] Rules written (`COPY_RULES`, one sentence each).
  - [ ] Glossary exists.
  - [ ] Notes for ambiguous.
  - [x] Lint checks length (twenty words per sentence, with a caller override).
- **Test plan:** lint.
- **Sources:** our design
- **Baseline:** `[~]` the rules and the length check are built in `packages/core/src/content/rules.ts` with `packages/core/tests/rules.test.ts` (21 cases, verified by running). `COPY_RULES` states each rule in one sentence, and `lintCopy` reports a sentence over twenty words, a blaming word (invalid, forbidden, you must), an emdash, slang, a button label whose first word is not a known verb, and a button label that ends like a sentence. Blame and slang findings are warnings a writer weighs; the length, emdash and button punctuation findings block. Wording only: template syntax and plural categories stay with the existing owner `packages/core/src/i18n/message-lint.ts`, and a caller that wants both runs both. Still open: the glossary (LBL-002), translator notes for ambiguous strings, and a gate that runs the check over the shipped catalogs, which would fail today on the emdashes already in them.
- **Arabic and RTL:** Arabic copy follows its own rules written by a native reviewer.

### LBL-002 Product glossary

- **Parent / sub-features:** LBL-001.
- **What it does:** A glossary fixes names for core objects such as capture, deck, note, session and prompt.
- **Rules and edge cases:**
  1. One name per concept.
  2. Arabic equivalents are agreed once.
  3. Banned synonyms are listed.
  4. The glossary is a data file used by lint.
  5. Changes need review.
  6. Terms appear in help in the same form.
- **Data:** markdown or JSON.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/content/glossary.ts` (new), tests `packages/core/tests/glossary.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] One name per concept.
  - [ ] Arabic agreed.
  - [ ] Lint uses it.
  - [ ] Review required.
- **Test plan:** lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBL-003 Empty state library

- **Parent / sub-features:** LBL-001.
- **What it does:** A catalog of empty states with the copy and next action for each screen.
- **Rules and edge cases:**
  1. Each states what is missing and what to do.
  2. No jokes in error contexts.
  3. Illustrations are optional and have alt text.
  4. Copy is translated.
  5. The catalog is a table.
  6. A test finds screens without an empty state.
- **Data:** strings.
- **API and events:** none.
- **UI:** empty states.
- **Repo placement:** `packages/core/src/content/empty.ts` (new), tests `packages/core/tests/empty.test.ts` (new)
- **Dependencies:** CHR-002
- **Acceptance:**
  - [ ] Catalog complete.
  - [ ] Next action stated.
  - [ ] Alt text on art.
  - [ ] Test finds gaps.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBL-004 Confirmation dialogs

- **Parent / sub-features:** LBL-001.
- **What it does:** Dialogs name the action and its effect, and use specific button labels.
- **Rules and edge cases:**
  1. Title says the action.
  2. Body states the effect and whether it can be undone.
  3. Buttons say Delete and Cancel, not Yes and No.
  4. Destructive default is Cancel.
  5. Focus starts on the safest control.
  6. Escape cancels.
- **Data:** none.
- **API and events:** none.
- **UI:** dialogs.
- **Repo placement:** `packages/core/src/content/dialogs.ts` (new), tests `packages/core/tests/dialogs.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Specific labels.
  - [ ] Safe default.
  - [ ] Escape cancels.
  - [ ] Undo stated.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBL-005 Tone for study pressure

- **Parent / sub-features:** LBL-001.
- **What it does:** Copy avoids pressure: no streak loss, no shame, no countdown threats.
- **Rules and edge cases:**
  1. Tone is calm and plain.
  2. A banned phrase list is kept.
  3. Reminders say what is due, not what was missed.
  4. Progress messages state facts.
  5. New copy is checked against the list.
  6. Exam copy stays neutral.
- **Data:** list file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/content/tone.ts` (new), tests `packages/core/tests/tone.test.ts` (new)
- **Dependencies:** HFB-004
- **Acceptance:**
  - [ ] Banned list exists.
  - [ ] Reminders neutral.
  - [ ] Review step.
  - [ ] Exam neutral.
- **Test plan:** lint.
- **Sources:** LANES.md tone notes (read).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBL-006 Onboarding copy and help links

- **Parent / sub-features:** LBL-001.
- **What it does:** Onboarding copy is short and every screen has a help link to a page that works offline.
- **Rules and edge cases:**
  1. Each step has one sentence and one action.
  2. Help links are stable ids.
  3. Help pages are available offline.
  4. Skip is always available.
  5. Both languages ship together.
  6. A test finds dead help links.
- **Data:** static pages.
- **API and events:** none.
- **UI:** help links.
- **Repo placement:** `packages/core/src/content/help-links.ts` (new), tests `packages/core/tests/help-links.test.ts` (new)
- **Dependencies:** CHR-001, CHR-008
- **Acceptance:**
  - [ ] One sentence per step.
  - [ ] Offline help.
  - [ ] Dead link test.
  - [ ] Both languages.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBL-007 Accessible names and tooltips

- **Parent / sub-features:** LBL-001.
- **What it does:** Names and tooltips are written to be heard, not only seen.
- **Rules and edge cases:**
  1. No abbreviations in names.
  2. Tooltips repeat the visible label and add shortcuts.
  3. Names do not include the role word.
  4. State is in the name only when needed.
  5. Tooltips reachable by focus.
  6. A lint checks names against the glossary.
- **Data:** strings.
- **API and events:** none.
- **UI:** tooltips.
- **Repo placement:** `packages/core/src/content/names.ts` (new), tests `packages/core/tests/names.test.ts` (new)
- **Dependencies:** VCT-001, LBL-002
- **Acceptance:**
  - [ ] No abbreviations.
  - [ ] Shortcut in tooltip.
  - [ ] Focus reachable.
  - [ ] Lint.
- **Test plan:** lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBL-008 Copy review process

- **Parent / sub-features:** LBL-001.
- **What it does:** New strings are reviewed for tone, glossary and translation before release.
- **Rules and edge cases:**
  1. A checklist of six items.
  2. A native Arabic reviewer role signs off.
  3. Findings are listed.
  4. Stale strings are flagged.
  5. No machine translation ships unreviewed.
  6. Records stay in the release file.
- **Data:** records.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/content/review.ts` (new), tests `packages/core/tests/review.test.ts` (new)
- **Dependencies:** TZN-008
- **Acceptance:**
  - [ ] Checklist.
  - [ ] Arabic review.
  - [ ] Stale flagged.
  - [ ] Records kept.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
