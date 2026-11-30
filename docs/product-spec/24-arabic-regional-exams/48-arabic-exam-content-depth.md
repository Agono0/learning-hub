# 24.48 Arabic exam content depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Anchors: Arabic handling ARB block, language module (verified `language.ts`: checkOneT, chunkDigits), dictionary research (arabic-dictionaries-inventory-08), typography TYP block. Continues the id registry in `00-index.md` (block ARE-393+).

### ARE-393 Vocalized text support in questions

- **Parent / sub-features:** ARE-190.
- **What it does:** questions and options fully support vocalized Arabic (tashkeel) with rendering that never clips marks, per TYP-003.
- **Rules and edge cases:**
  1. The editor offers a diacritic palette for authors (research: diacritics-keyboard-inventory-09).
  2. Answer matching defaults to diacritic-insensitive unless the teacher marks the question as vocalization-tested (ARE-355 modes).
  3. Vocalization-tested questions state their strictness on the question itself.
  4. Line height follows TYP-003 so marks never clip.
  5. Read-aloud (ARE-322) pronounces vocalized text as written where the voice supports it.
- **Data:** Per-question strictness flag.
- **API and events:** Exam routes; speech module.
- **UI:** Editor palette; question render.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-190, ARE-322, ARE-355, TYP-003.
- **Acceptance:**
  - [ ] Insensitive matching ignores marks (unit test).
  - [ ] No clipping on vocalized fixtures (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Research (diacritics keyboard); repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Core Arabic pedagogy entry.

### ARE-394 Mixed-script question rendering

- **Parent / sub-features:** ARE-393.
- **What it does:** questions mixing Arabic with Latin terms, formulas or numbers render with correct bidi ordering, tested against a fixture corpus.
- **Rules and edge cases:**
  1. The corpus includes numbers in Arabic text, Latin abbreviations, formulas and URLs; every case has a snapshot test.
  2. Neutral characters at boundaries follow the bidi algorithm, never manual hacks.
  3. The editor preview shows the exact render the learner will see.
  4. chunkDigits (verified) handles digit grouping where enabled per the FMT block.
  5. Failures in the corpus block release.
- **Data:** Fixture corpus in repo.
- **API and events:** Local rendering.
- **UI:** Question render; editor preview.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-393, FMT-001, LPK-003.
- **Acceptance:**
  - [ ] Corpus snapshots green (CI test).
  - [ ] Preview matches render (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (language verified); research (cldr bidi).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bidi correctness is the entry's core.

### ARE-395 Arabic word-count and length display

- **Parent / sub-features:** ARE-358.
- **What it does:** essay and short-answer length hints count words by Arabic-aware tokenization, not space-splitting alone.
- **Rules and edge cases:**
  1. The counter follows the same tokenization as the language module (verified language.ts behavior).
  2. The hint shows live count versus target range.
  3. Counts never block submit; they are advisory (ARE-358 rules).
  4. The counter handles Arabic-Indic digits and mixed content correctly.
  5. The teacher sees the same count in grading.
- **Data:** None beyond answer rows.
- **API and events:** Language module.
- **UI:** Live counter.
- **Repo placement:** Exam-sim; grading.
- **Dependencies:** ARE-358, ARE-360.
- **Acceptance:**
  - [ ] Counts match module output (unit test).
  - [ ] Submit never blocked (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic tokenization is the point.

### ARE-396 Dictionary lookup during practice review

- **Parent / sub-features:** ARE-318.
- **What it does:** in practice review and result review (never during attempts), selecting a word offers dictionary lookup per DIC settings.
- **Rules and edge cases:**
  1. Lookup is disabled during attempts and the disabled state explains why.
  2. The lookup panel uses the learner's dictionary priority (LPK-002, DIC-001).
  3. Selected text passes exactly as selected; no context sentences send anywhere (DIC privacy rules).
  4. Lookup results can create a card in one action (ARE-314 link).
  5. The feature works offline where the dictionary is local.
- **Data:** None.
- **API and events:** Dictionary module.
- **UI:** Selection popup.
- **Repo placement:** Exams area; review.
- **Dependencies:** ARE-196, ARE-318, DIC-001, LPK-002.
- **Acceptance:**
  - [ ] Disabled during attempts (UI test).
  - [ ] Selection-only payload (unit test).
- **Test plan:** UI; unit.
- **Sources:** Research (arabic dictionaries).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic dictionary entries render bidi-safe.

### ARE-397 Arabic grammar question helpers

- **Parent / sub-features:** ARE-393.
- **What it does:** grammar-focused question authoring gets helpers: harakat insertion, common grammar-term autocomplete from a local glossary.
- **Rules and edge cases:**
  1. The glossary ships as data, editable per workspace (ARE-298 terminology rules).
  2. Autocomplete is author-side only; learners never see suggestions in answers.
  3. The helpers build on the language module's grammar support (verified buildGrammarCard context).
  4. Glossary terms cite no authority; teachers treat them as starting points, stated in the flow.
  5. The helpers work offline.
- **Data:** Glossary data rows.
- **API and events:** Editor module; language module.
- **UI:** Authoring helpers.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-190, ARE-298, ARE-393.
- **Acceptance:**
  - [ ] Autocomplete never in learner surfaces (UI test).
  - [ ] Offline operation (manual check).
- **Test plan:** UI; manual.
- **Sources:** Repo code (language verified); glossary data our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Glossary is Arabic-first.

### ARE-398 Right-to-left answer input affordances

- **Parent / sub-features:** ARE-394.
- **What it does:** answer fields show direction indicators, support direction-switch shortcuts, and preserve caret behavior across mixed content.
- **Rules and edge cases:**
  1. The field shows its current paragraph direction with a subtle marker.
  2. A keyboard shortcut (KBD block) toggles paragraph direction; the choice persists per question.
  3. Caret movement follows platform bidi conventions; no custom caret logic exists.
  4. Placeholder text renders in the field's direction.
  5. These affordances exist in practice, attempts and grading comments (ARE-274) identically.
- **Data:** Direction choice per field.
- **API and events:** Local.
- **UI:** Answer fields.
- **Repo placement:** Exam-sim; grading.
- **Dependencies:** ARE-274, ARE-394, KBD-001.
- **Acceptance:**
  - [ ] Direction persists per question (unit test).
  - [ ] Marker reflects actual direction (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; platform bidi conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL input is the primary case.

### ARE-399 Arabic numeracy contexts in exams

- **Parent / sub-features:** ARE-394.
- **What it does:** math-adjacent questions choose digit presentation per question: Arabic-Indic or Latin digits, teacher-set, defaulting to the exam's locale setting.
- **Rules and edge cases:**
  1. The learner's digit preference (ARB block) never rewrites question digits; questions render as authored.
  2. Answer fields accept both digit forms and normalize for matching (ARE-355).
  3. The question shows its digit convention in the header where non-default.
  4. Timers and counts outside questions follow the learner's setting, never the question's.
  5. chunkDigits grouping applies per the FMT block to large numbers.
- **Data:** Digit convention per question.
- **API and events:** Local rendering; language module.
- **UI:** Question header note.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-355, ARE-394, ARB-001, FMT-001.
- **Acceptance:**
  - [ ] Both digit forms match (unit test).
  - [ ] Learner setting never rewrites question (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (language verified); research (cldr numbers).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digit handling is explicit and tested.
