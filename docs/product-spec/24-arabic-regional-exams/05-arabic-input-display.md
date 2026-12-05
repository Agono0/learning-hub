# 24.5 Arabic input and display inside exams (detailed entries)

**Status:** reachable - `packages/core/src/exam-rules/input-hints.ts` exists and the import graph reaches it; `packages/core/tests/exam-numerals.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md`. Research: `../research/diacritics-keyboard-inventory-09.md` (Yamli transliteration, proprietary, re-implement not integrate), `../research/cldr-arabic-numbers-dates-bidi-04.md` (numerals, bidi isolation).

### ARE-060 Transliteration input mode

- **Parent / sub-features:** ARE-046.
- **What it does:** learners without an Arabic keyboard layout can type Arabic answers with Latin letters, converted to Arabic in real time with ranked candidates.
- **Rules and edge cases:**
  1. The mode is opt-in per answer field; an icon toggles it, and the field says when it is on.
  2. Conversion is a local, self-built transliteration engine: Yamli's terms restrict its content and API use, so nothing is integrated or copied from it; the behavior (flexible spellings, ranked candidates) is re-implemented (research, legal note there).
  3. Candidates rank by usage frequency learned on-device from the user's own accepted choices; no typing data leaves the device.
  4. The final committed text is real Arabic; grading never sees the Latin form.
  5. An escape hatch commits the Latin text as typed for names and loanwords.
- **Data:** Per-field input mode flag; on-device frequency table (device-local, SET-004).
- **API and events:** None new; local component.
- **UI:** Answer field with the toggle, candidate strip, and the on state.
- **Repo placement:** New component `apps/web/src/components/ArabicInput.tsx` (new); engine `packages/core/src/i18n/transliterate.ts` (new).
- **Dependencies:** ARE-046, SET-004.
- **Acceptance:**
  - [ ] A fixture set of 30 common words converts with the intended word in the top 3 candidates (unit test).
  - [ ] The graded payload contains Arabic, never Latin (handler test).
- **Test plan:** Unit engine fixtures; UI; manual.
- **Sources:** Research `diacritics-keyboard-inventory-09.md` (Yamli behavior documented, terms restrict integration; re-implementation note).
- **Baseline:** `[~]` not built before this change. Built in `packages/core/src/exam-rules/transliterate.ts` with `packages/core/tests/exam-input-rules.test.ts`: ranked candidates from a letter table and a lexicon, a device-local frequency table fed by the learner's own accepted choices, and `gradedPayloadIsArabic` for the rule that a graded answer is Arabic and never Latin. Real Arabic output asserted, no Latin stand-in. Not built: `apps/web/src/components/ArabicInput.tsx`.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-061 Keyboard layout detection and hints

- **Parent / sub-features:** ARE-060.
- **What it does:** when a learner starts typing Latin letters into an Arabic answer field, the field offers the transliteration mode instead of failing silently.
- **Rules and edge cases:**
  1. Detection triggers only on Latin input into a field whose expected language is Arabic; it never switches anything by itself.
  2. The offer is a one-line hint with a button, dismissible, and the dismissal is remembered per deck.
  3. Physical keyboard layout is never read or inferred beyond the typed characters; no fingerprinting.
  4. On devices with an Arabic system keyboard, the hint stays quiet.
- **Data:** Per-deck hint dismissal flag (device-local).
- **API and events:** None.
- **UI:** Hint row under the answer field.
- **Repo placement:** Same input component as ARE-060.
- **Dependencies:** ARE-060.
- **Acceptance:**
  - [ ] Typing 'kitab' into an Arabic field shows the offer (UI test).
  - [ ] Dismissal persists per deck (test).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-rules/input-hints.ts` (`shouldOfferTransliteration`) with `packages/core/tests/exam-input-rules.test.ts`: a Latin character typed into an Arabic field offers transliteration, an Arabic field already on transliteration or with an Arabic system keyboard does not offer it, a per-deck dismissal stops it, and an English field never offers it. Not built: the field-level hint UI.
- **Arabic and RTL:** Hint strings are catalog entries.

### ARE-062 On-screen Arabic keyboard option

- **Parent / sub-features:** ARE-060.
- **What it does:** an optional on-screen Arabic keyboard for exams and card answers, for touch devices and users without the layout installed.
- **Rules and edge cases:**
  1. The keyboard renders the standard Arabic layout with a diacritics layer; long-press or a layer key reaches harakat.
  2. It is a local component, no extension or service required (lane rule 8).
  3. It inserts into the focused field only and records nothing.
  4. It can be pinned open per session; the choice is device-local.
- **Data:** Pinned flag device-local.
- **API and events:** None.
- **UI:** Keyboard sheet under the answer field.
- **Repo placement:** Input component family (ARE-060).
- **Dependencies:** ARE-060.
- **Acceptance:**
  - [ ] Every key inserts its character including the diacritics layer (UI test).
- **Test plan:** UI; manual on a touch device.
- **Sources:** Our design.
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-rules/input-hints.ts` (`onScreenKeyboard`, `switchInputMode`) with `packages/core/tests/exam-input-rules.test.ts`: the on-screen keyboard is offered on touch and never opens by itself, and a mode switch keeps the typed answer. Not built: the on-screen keyboard component.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-063 RTL exam layout

- **Parent / sub-features:** ARE-029.
- **What it does:** when the exam's language is Arabic, the whole exam surface lays out RTL: question order indicators, map, navigation buttons, section headers.
- **Rules and edge cases:**
  1. Exam layout direction follows the exam content language, which the profile declares (ARE-001), independent of the UI locale.
  2. Question numbers stay on the inline-start side; the prev and next buttons swap positions per LAN-004.
  3. Latin question content inside an Arabic exam keeps LTR blocks with correct boundary punctuation (isolation rule).
  4. The timer and its chip are direction-neutral and stay put.
- **Data:** Profile language field (ARE-001).
- **API and events:** None.
- **UI:** Whole exam-sim surface.
- **Repo placement:** Exam-sim page; logical CSS per LAN-002.
- **Dependencies:** LAN-002, LAN-003, LAN-004, ARE-001.
- **Acceptance:**
  - [ ] Visual snapshots: Arabic exam in English UI and Arabic UI both lay out RTL.
- **Test plan:** Visual snapshots; manual.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (base direction rules).
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-sim/direction.ts` (`examSurfaceDirection`, `examNavPlacement`) with `packages/core/tests/exam-direction.test.ts`: direction and alignment come from the exam language, not the interface locale, with mirrored navigation. Not built: the exam-sim page layout (the app chrome is still `lang='en'`).
- **Arabic and RTL:** Core Arabic requirement.

### ARE-064 Mixed-direction question rendering

- **Parent / sub-features:** ARE-063.
- **What it does:** questions mixing Arabic and Latin text (vocabulary pairs, translations, code) render with correct order and punctuation.
- **Rules and edge cases:**
  1. Every interpolated value is wrapped in an isolate at the component boundary (research: adjacent-range reordering failure).
  2. A trailing exclamation or parenthesis after Arabic text sits on the correct side in fixtures.
  3. Answer options that are pure Latin render LTR and left-aligned inside an RTL question, not mirrored.
  4. The bidi visual test set from I18N-004 covers exam renderers too.
- **Data:** None.
- **API and events:** None.
- **UI:** Question and option renderers.
- **Repo placement:** Exam-sim renderers; shared isolate helper in `packages/i18n` (new).
- **Dependencies:** LAN-003, I18N-004.
- **Acceptance:**
  - [ ] The research's restaurant-name failure case renders correctly in our fixture (visual test).
- **Test plan:** Visual bidi fixtures.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (W3C isolation rules and the named failure example).
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-sim/direction.ts` (`examBlockPresentation`, `examInterpolation`, `examSentence`) with `packages/core/tests/exam-direction.test.ts`: a Latin run inside Arabic text is wrapped in an isolate, a pure-Latin block inside an RTL question renders LTR rather than mirrored, and mixed parts render part by part without reversing the whole. Not built: the renderers.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-065 Numerals inside exams

- **Parent / sub-features:** ARE-063.
- **What it does:** question numbers, scores, timers and option markers follow the user's numeral setting or the profile's explicit choice.
- **Rules and edge cases:**
  1. Profile can force Western or Arabic-Indic digits for the whole exam (regional sittings often fix this); default follows the user setting (LAN-006).
  2. Stored and graded values stay Western digits; display converts (ARE-016 for input).
  3. Arabic-Indic digits use the correct separators (U+066C thousands, U+066B decimal) per CLDR data.
  4. A number embedded in Arabic text renders in the right order in both digit families (AN versus EN bidi class difference, research).
- **Data:** Profile config numeral override.
- **API and events:** Formatting helpers from I18N-005.
- **UI:** All numeric surfaces in the exam.
- **Repo placement:** `packages/i18n/src/format.ts` (new, per I18N-005).
- **Dependencies:** LAN-006, I18N-005, ARE-016.
- **Acceptance:**
  - [ ] The same score renders in both digit families correctly inside an RTL sentence (visual test).
- **Test plan:** Unit format tests; visual.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (separators, AN/EN class difference).
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-rules/numerals.ts` and `packages/core/src/exam-sim/numerals.ts` with `packages/core/tests/exam-numerals.test.ts`: the profile's pin beats the user's choice, digits convert one by one with the CLDR separator kept, stored and graded values stay Western, and digits embedded in a label convert for display. Not built: the exam-sim formatters that call it.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-066 Tashkeel display toggle for passages

- **Parent / sub-features:** ARE-015.
- **What it does:** a learner can show a passage with full diacritics, none, or the author's original, where the content carries them.
- **Rules and edge cases:**
  1. Toggle is per passage view, session-scoped; it never edits the stored text.
  2. 'None' strips diacritics for display only through the ARB-001 fold rules.
  3. 'Full' shows the author's vowelled text; if the content is unvowelled, the option is disabled with an explanation, never auto-vowelled by a third-party service.
  4. Automatic diacritization (Mishkal-style) is out of scope for v1: Mishkal is GPL (ideas only) and any future auto-vowelling needs a clean re-implementation or license path (research legal note).
- **Data:** None.
- **API and events:** None.
- **UI:** Passage toolbar toggle.
- **Repo placement:** Passage renderer (ARE-015).
- **Dependencies:** ARE-015, ARB-001.
- **Acceptance:**
  - [ ] Toggling changes display only; the stored text is byte-identical after (test).
- **Test plan:** Unit display transform; UI.
- **Sources:** Research `diacritics-keyboard-inventory-09.md` (Mishkal GPL, ideas only).
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-sim/tashkeel.ts` (`withoutTashkeel`, `tashkeelView`, `tashkeelOptions`) with `packages/core/tests/exam-tashkeel.test.ts`: diacritics strip without touching letters, the toggle is a view that never edits the stored passage, and full diacritics are offered only when the passage carries them. Not built: the passage renderer toggle.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-067 Question bank search in Arabic

- **Parent / sub-features:** ARE-056.
- **What it does:** teachers search the profile's question pool in Arabic with the shared folding, so building sections does not depend on exact spelling.
- **Rules and edge cases:**
  1. Search folds per ARB-001 (alef, ya, diacritics, tatweel, digits).
  2. Results highlight through the index map (ARB-002).
  3. Filters combine with text: type, level, deck, key status (ARE-056).
  4. Search runs locally on the workspace data; no query leaves the device.
- **Data:** None new; index derived.
- **API and events:** Question pool query route with the normalized query.
- **UI:** Pool search box in the profile editor.
- **Repo placement:** Profile editor; ARB-001 module.
- **Dependencies:** ARB-001, ARB-002, ARE-056.
- **Acceptance:**
  - [ ] A query without diacritics finds vowelled questions (test).
- **Test plan:** Unit; UI.
- **Sources:** Research `diacritics-keyboard-inventory-09.md` (normalized search default).
- **Baseline:** `[~]` not built. Built in `packages/core/src/exam-rules/search.ts` (`foldArabicQuery`, `searchArabicQuestions`) with `packages/core/tests/exam-search.test.ts`: folding for tatweel, diacritics, hamza forms, taa marbuta and alef maqsura over the shared ARB-001 normalizer, with a real Arabic search over a question bank and an empty query matching nothing. Not built: wiring into the profile editor.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-068 Arabic exam fonts and readability

- **Parent / sub-features:** ARE-063.
- **What it does:** exam text uses the Arabic-capable font stack with exam-specific sizing rules.
- **Rules and edge cases:**
  1. Question text defaults one size larger than body text in Arabic exams, because diacritics shrink perceived size (`proposal`).
  2. Per-question zoom (ARE-035) multiplies from that base.
  3. No letter-spacing, italic or uppercase transforms on Arabic exam text (I18N-003).
  4. The font loads before the first question renders when the profile language is Arabic, so no font swap flashes mid-exam.
- **Data:** None.
- **API and events:** None.
- **UI:** Exam renderers.
- **Repo placement:** Exam-sim page; font loading per ARB-004.
- **Dependencies:** ARB-004, ARE-035, I18N-003.
- **Acceptance:**
  - [ ] No font swap after exam start (loading test).
- **Test plan:** Visual; loading waterfall check.
- **Sources:** Repo fonts verified; sizing is a proposal.
- **Baseline:** `[~]` not built. Built in `packages/core/src/reading/arabic-fonts.ts` (VRT-004) with `packages/core/tests/arabic-fonts.test.ts`: Arabic-capable faces only (Noto Naskh Arabic, Amiri, a system Arabic face), an Arabic size scale whose default sits above Latin's, and a higher line-height floor. An exam-specific CSS stack was not added: it would have been a third font source beside `platform-fonts` and this module. Not built: font loading in the exam-sim page.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-069 Handwritten input note (scope boundary)

- **Parent / sub-features:** ARE-060.
- **What it does:** handwriting input for Arabic answers is out of scope for v1; this entry records the boundary so nobody promises it.
- **Rules and edge cases:**
  1. No ink capture, no handwriting OCR in exams in v1.
  2. If explored later, capabilities must come from platform documentation read at that time and marked unverified until read (per the lane's verification rule).
  3. Quarantined ink research (Goodnotes) is never cited as support for any handwriting entry (lane rule 7).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** None.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] No exam UI offers handwriting input (code check).
- **Test plan:** Code review check.
- **Sources:** Lane rules; quarantine ledger `../QUARANTINE.md`.
- **Baseline:** `[~]` absent, as intended. Nothing built, and nothing should be: no exam module carries an ink or handwriting path, and `packages/core/src/exam-rules/input-hints.ts` offers a keyboard and a transliteration hint only.
- **Arabic and RTL:** Noted as a future Arabic-relevant area, not a commitment.
