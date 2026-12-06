# 13.8 Arabic text handling (detailed entries)

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `apps/web/tests/speech-text.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Upgrades the short ARB entries from `01-settings-rtl-arabic-calendars.md`. Anchors: `packages/core/src/tasks/search.ts` (verified, task-local Arabic folding), `apps/web/src/lib/speech-text.ts` (verified to exist). Research: `../research/diacritics-keyboard-inventory-09.md` (per-deck diacritics policy), `../research/cldr-arabic-numbers-dates-bidi-04.md` (numeral families, bidi), `../research/gap3-rtl-arabic-locale.md` (corpus behavior, docs only).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### ARB-001 Shared Arabic normalizer

- **Parent / sub-features:** ARB (Arabic text). Children: ARB-002 highlighting, ARB-003 answer checking.
- **What it does:** one normalization module in `packages/core` used by every search, matcher and sorter, replacing per-feature folding like the one in `tasks/search.ts` (verified).
- **Rules and edge cases:**
  1. Folds alef variants (أ إ آ ٱ) to bare alef for matching.
  2. Folds ya and alef maqsura (ي ى) for matching.
  3. Ta marbuta and ha (ة ه) folding is an option, off by default, because it changes meaning (`[unverified]` default, carried from the baseline note).
  4. Strips tashkeel (diacritics) and tatweel (kashida) for matching, never from stored text.
  5. Maps Arabic-Indic (٠-٩) and Eastern Arabic-Indic (۰-۹) digits to Western for matching, per the numeral families in CLDR research.
  6. Normalization applies to the index key and the query, never to the stored or displayed string.
- **Data:** No storage change; index keys are derived.
- **API and events:** `normalizeArabic(text, options)` and `arabicEquals(a, b, options)` in core.
- **UI:** None directly; consumers are search, settings search (SET-002), sort (LAN-007) and answer checking (ARB-003).
- **Repo placement:** `packages/core/src/i18n/arabic-normalize.ts` (new; the I18N-007 note suggested `packages/i18n`, pick one home in the decision record); tests `packages/core/tests/arabic-normalize.test.ts` (new).
- **Dependencies:** I18N-007, SET-002, LAN-007, ARB-003.
- **Acceptance:**
  - [ ] A table test of at least 40 pairs passes, covering each fold and each option.
  - [ ] Stored text is byte-identical before and after indexing (test).
  - [ ] Task search uses the shared module (code check).
- **Test plan:** Unit table; integration on task search; manual mixed-script queries.
- **Sources:** Research `diacritics-keyboard-inventory-09.md` (policy), `cldr-arabic-numbers-dates-bidi-04.md` (digit families, W3C ranges).
- **Baseline:** [~] at 68a0b66a `packages/core` exists; `packages/core/src/i18n/arabic-normalize.ts`, `packages/i18n`, `packages/core/tests/arabic-normalize.test.ts` missing. (kept from the 37105ab pass)
- **Arabic and RTL:** This entry is the core Arabic requirement.

### ARB-002 Highlight mapping after folding

- **Parent / sub-features:** ARB-001.
- **What it does:** search hit highlights land on the right characters in the original text even though matching ran on a folded form.
- **Rules and edge cases:**
  1. The normalizer returns an index map from folded positions to original positions, and the highlighter uses it.
  2. A match spanning a tatweel or diacritic highlights the visible letters, not the stripped marks.
  3. Grapheme clusters are the unit: a highlight never splits a base letter from its diacritic.
- **Data:** Index map returned alongside the folded string.
- **API and events:** Same module as ARB-001.
- **UI:** Search results, in-page find, settings search.
- **Repo placement:** Same module; consumers in search UI.
- **Dependencies:** ARB-001.
- **Acceptance:**
  - [ ] Highlight offsets match the original string in a 20-case test including tatweel and shadda.
- **Test plan:** Unit; visual test on a fully vowelled fixture.
- **Sources:** Our design.
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Core Arabic requirement.

### ARB-003 Typed-answer checking strictness

- **Parent / sub-features:** ARB-001. Related: ARE-041 grading policy.
- **What it does:** typed flashcard answers check against the answer key under a per-deck strictness: strict, ignore diacritics, or ignore diacritics and hamza.
- **Rules and edge cases:**
  1. Strict: exact match after trimming and whitespace folding only.
  2. Ignore diacritics: tashkeel and tatweel ignored; alef and hamza forms still distinct.
  3. Ignore diacritics and hamza: alef variants fold too; ta marbuta versus ha stays distinct unless the deck opts in (ARB-001 option).
  4. The setting is per deck and visible on the deck's settings, not global.
  5. Decks whose task is diacritics itself (mark, spelling, vocalization) must run strict; the exam policy entry ARE-041 enforces the same rule for grading.
- **Data:** Deck settings gain answerStrictness enum.
- **API and events:** Review answer route applies the deck's level.
- **UI:** Deck settings picker with the three levels explained in one line each.
- **Repo placement:** Answer checking in core review code (`unknown`: locate the typed-answer grader); uses ARB-001.
- **Dependencies:** ARB-001, ARE-041.
- **Acceptance:**
  - [ ] Each level has a grading table test of 10 answer pairs.
  - [ ] A vocalization deck grades a missing shadda as wrong (test).
- **Test plan:** Unit per level; handler.
- **Sources:** Research `diacritics-keyboard-inventory-09.md` (per-deck policy, design-only from the problem space).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Core Arabic requirement; level descriptions are catalog entries.

### ARB-004 Arabic font stack and rendering checks

- **Parent / sub-features:** ARB-001. Related: I18N-003.
- **What it does:** a font stack with real Arabic coverage loads when Arabic content or UI is present, with rendering verified, not assumed.
- **Rules and edge cases:**
  1. The current fonts (Sora headings, Inter body, verified in layout.tsx) are not known to cover Arabic; the stack adds an Arabic-capable family for Arabic text.
  2. The Arabic font loads only when needed (locale Arabic or Arabic content detected), so English pages pay no cost.
  3. Line height for Arabic text is larger than the Latin default; letter spacing is never applied to Arabic (it breaks joining); no italic or uppercase transforms on Arabic (I18N-003).
  4. A visual test renders fully vowelled text at every editor line height and checks for clipped marks.
- **Data:** None.
- **API and events:** None.
- **UI:** All Arabic text surfaces.
- **Repo placement:** `apps/web/app/layout.tsx`, `apps/web/app/globals.css` tokens (existing).
- **Dependencies:** I18N-003.
- **Acceptance:**
  - [ ] Visual test: no clipped diacritics in the fixture.
  - [ ] English page loads do not fetch the Arabic font (network check).
- **Test plan:** Visual; network waterfall check.
- **Sources:** Repo code (fonts verified); typography rules per I18N-003.
- **Baseline:** [~] at 68a0b66a `apps/web/app/layout.tsx`, `apps/web/app/globals.css` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Core Arabic requirement.

### ARB-005 Language-aware spell check

- **Parent / sub-features:** ARB-001.
- **What it does:** spell check and autocorrect follow the block's language and can be turned off per block.
- **Rules and edge cases:**
  1. A block marked Arabic uses Arabic spell checking where the platform offers it; platform support is `[unverified]` and the feature degrades to no-checking with no error.
  2. Autocorrect never alters fully vowelled text aggressively; diacritic suggestions are offered, never auto-applied.
  3. The per-block off switch is one tap from the block menu.
  4. Code, math and URL spans are never spell-checked.
- **Data:** Block-level flag in the editor document model (`unknown`: editor schema location).
- **API and events:** None new.
- **UI:** Block menu toggle; suggestion UI per platform.
- **Repo placement:** Editor (folder 02 owns the block model; this entry sets the language policy).
- **Dependencies:** ARB-001.
- **Acceptance:**
  - [ ] Toggling off stops suggestions for that block (UI test).
- **Test plan:** UI; manual on one desktop and one mobile platform.
- **Sources:** Our design; platform support unverified.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Core Arabic requirement.

### ARB-006 Bidi caret and selection behavior

- **Parent / sub-features:** ARB-001.
- **What it does:** text selection and caret movement in mixed-direction text follow the platform; the app does not reimplement them, and a manual test script locks the behavior.
- **Rules and edge cases:**
  1. Editor blocks set `dir='auto'` so the platform computes base direction per block (extends the review-card rule, verified in `review-bidi.test.ts`).
  2. A manual test script covers: caret across a direction boundary, shift-selection across an embedded English phrase, and home and end keys in RTL lines.
  3. Any custom caret layer is forbidden for bidi text; if the editor needs one, it must defer to the platform for mixed-direction blocks.
  4. Failures found by the script file as bugs against the editor, not worked around in app code.
- **Data:** None.
- **API and events:** None.
- **UI:** Editor and all text inputs.
- **Repo placement:** Editor block rendering (folder 02 owns); test script in `apps/web/tests/` (new).
- **Dependencies:** LAN-002, LAN-003.
- **Acceptance:**
  - [ ] The manual script exists and has run once per platform before release (release checklist).
  - [ ] `dir='auto'` on blocks is covered by a test like the review-bidi one.
- **Test plan:** Manual script; unit for the dir attribute.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (W3C bidi basics); repo test verified.
- **Baseline:** [~] at 68a0b66a `apps/web/tests` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Core Arabic requirement.
