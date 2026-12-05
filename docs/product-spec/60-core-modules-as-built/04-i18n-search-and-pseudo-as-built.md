# 60.4 i18n search support and the pseudo-locale as built (AS-BUILT)

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/core/src/i18n/normalize.ts`, `settings-search.ts` and `pseudo.ts`. The planned side lives in `13-settings-i18n/` (ARB-001, SET-002, I18N-008); those boxes stay with that lane. Nothing here was run: rules were read in code; tests named were read, not executed.

### IAB-201 The shared search normalizer for Arabic and Latin text

- **Parent / sub-features:** IAB. Sibling: IAB-202.
- **What it does:** `packages/core/src/i18n/normalize.ts` is the one normalizer every user-facing find box uses (ARB-001). The file header names settings search (SET-002) and preset search (AMB-103) as consumers, and `annotations/search.ts` and `settings-search.ts` import it directly (both verified).
- **Rules and edge cases:**
  1. Latin text is NFKD decomposed, stripped of combining marks U+0300 to U+036F, and lowercased, so "resume" matches "résumé".
  2. Arabic diacritics and marks are removed: tanween, harakat, shadda, sukun, superscript alef (U+064B to U+065F, U+0670) and tatweel (U+0640), so a query without harakat matches text that has them and justification elongation is ignored.
  3. Alef variants أ إ آ ٱ fold to bare alef; teh marbuta ة folds to ه; alef maqsura ى folds to ي. The file header calls these the standard search folds for Egyptian and MSA text.
  4. Whitespace runs collapse to one space and the result is trimmed.
  5. The fold is lossy by design: it is for matching, never for storage or display.
- **Data:** none.
- **API and events:** `normalizeForSearch(input: string): string`. No events.
- **UI:** none.
- **Repo placement:** `packages/core/src/i18n/normalize.ts` (verified, 30 lines); tests under "Arabic search normalizer (ARB-001)" in `packages/core/tests/i18n-catalog.test.ts` (read). Consumers: `packages/core/src/i18n/settings-search.ts` and `packages/core/src/annotations/search.ts` (both verified to import it).
- **Dependencies:** none.
- **Acceptance:**
  - [x] Diacritics, alef variants, teh marbuta and alef maqsura fold (test read).
  - [x] Latin case and accents fold (test read).
- **Test plan:** the two named normalizer tests cover both scripts (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described. The 46-folder note that some engine "is not using" this helper (`46-self-regulation-and-sleep/07-incidental-gloss-and-audio-tools.md`, read) stays accurate: adoption per feature is that lane's to track.
- **Arabic and RTL:** this is the Arabic search correctness layer; the folds match how Egyptian users actually type queries (no harakat, bare alef).

### IAB-202 The settings search index: all locales at index time, local matching

- **Parent / sub-features:** IAB. Depends on: IAB-201.
- **What it does:** `packages/core/src/i18n/settings-search.ts` builds a search index over the settings registry declarations and answers queries against it (SET-002 core). Search runs fully locally.
- **Rules and edge cases:**
  1. The index is built from registry declarations, never from rendered DOM (the header cites SET-002 rule 1), so hidden or lazy sections still match.
  2. For each setting, the haystack is the label, the description and the declared keywords in every shipped locale (en and ar), looked up in the catalogs at index time. A query then matches any locale regardless of the active one (rule 2/3 in the header).
  3. Haystacks and queries both go through `normalizeForSearch`, so an Arabic query without diacritics matches a label that has them.
  4. Matching is normalized substring. Results come back in registry order as `{ id, section }` pairs; there is no ranking.
  5. An empty or whitespace-only query returns every entry; the header notes the caller renders the section list rather than a result list in that case.
  6. A label or description key missing from a catalog contributes nothing (no error); keywords come from the registry's per-locale keyword lists.
- **Data:** the built index is in memory: `SettingsSearchEntry { id, section, haystack }`.
- **API and events:** `buildSettingsSearchIndex(defs, catalogs?)`, `searchSettings(index, query)`; types `SettingsSearchEntry`, `SettingsSearchResult`. No events.
- **UI:** the settings page search box; none in this package.
- **Repo placement:** `packages/core/src/i18n/settings-search.ts` (verified, 68 lines); registry type from `packages/core/src/settings/registry.ts` (verified to exist); test "finds settings by English and Arabic keywords" under "settings search (SET-002)" in i18n-catalog (read).
- **Dependencies:** IAB-201 normalizer, IAB-101 catalogs and locale list.
- **Acceptance:**
  - [x] English and Arabic keywords both find their setting (test read).
  - [x] An empty query returns everything in registry order (read in code).
- **Test plan:** the named settings search test (read); no dedicated test file exists for this module on this checkout.
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** Arabic queries match through the shared folds; results carry ids and section keys, not display strings, so direction rendering stays with the UI.

### IAB-203 The pseudo-locale for layout checks

- **Parent / sub-features:** IAB. Sibling: IAB-202.
- **What it does:** `packages/core/src/i18n/pseudo.ts` turns a string into a pseudo-localized form for layout testing (I18N-008): ASCII letters become accented lookalikes, the string is padded about 30 percent, and the whole thing is wrapped in brackets so truncation and hardcoded literals show up. Dev and test only; it is not a shipped locale.
- **Rules and edge cases:**
  1. Every ASCII letter maps to a fixed accented variant (`a` to `à`, `Z` to `Ž`, one-to-one for all 52 letters).
  2. Padding is `~` repeated `ceil(letters * 0.3)`, appended after a space inside the brackets; a string with no ASCII letters gets no pad.
  3. Anything inside braces is passed through untouched at any nesting depth, so `{params}` and plural block syntax survive and a pseudo-localized template still renders through the formatter (test read).
  4. Non-ASCII characters (Arabic text, existing accents) pass through unchanged and do not count toward padding.
- **Data:** none.
- **API and events:** `pseudoLocalize(input: string): string`. No events.
- **UI:** dev tooling; nothing user-facing.
- **Repo placement:** `packages/core/src/i18n/pseudo.ts` (verified, 78 lines); tests under "pseudo-locale (I18N-008)" in `packages/core/tests/i18n-pseudo-fallback.test.ts` (read).
- **Dependencies:** none.
- **Acceptance:**
  - [x] Letters are accented, padding is added, params and plural syntax survive (test read).
- **Test plan:** the named pseudo-locale tests (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** Arabic characters pass through unchanged, so the pseudo-locale checks Latin-chrome expansion without mangling Arabic content strings.
