# 07.38 Design marketplace: listing language and translation

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and the locale handling in `apps/web/app`. Everything below is our design unless a Sources line says otherwise.

### MKT-3700 What language a listing is written in

- **Parent / sub-features:** child of MKT-200, children MKT-3700.1 (declared), MKT-3700.2 (fallback), MKT-3700.3 (limits)
- **What it does:** Records the language a listing was written in, so a reader is never shown a machine translated description as if the author wrote it.
- **Rules and edge cases:**
  - 1. A submission declares one primary language for its name and description, from the app's supported list.
  - 2. A listing is shown in the reader's language only when a translation in that language exists and is marked as a translation.
  - 3. Where no translation exists, the listing is shown in its primary language with a one line marker naming that language.
  - 4. The marker is shown in the reader's language, so it can be understood even when the listing cannot.
  - 5. A listing is never machine translated at display time.
  - 6. The primary language is fixed at submission and changing it requires a new submission.
  - 7. A test asserts a listing with no translation shows the marker and the original text.
- **Data:** primary language per listing, translations.
- **API and events:** none.
- **UI:** a language marker on listings.
- **Repo placement:** marketplace pages, submission.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] One declared primary language.
  - [ ] Translations marked as translations.
  - [ ] Marker in the reader's language.
  - [ ] No display time machine translation.
- **Test plan:** unit (fallback rendering), integration (submit in each supported language).
- **Sources:** our design.
- **Baseline:** `[ ]` no language field.
- **Arabic and RTL:** The marker is translated; the listing's own direction follows its primary language.

### MKT-3701 Adding a translation to a listing

- **Parent / sub-features:** child of MKT-3700, children MKT-3701.1 (route), MKT-3701.2 (review), MKT-3701.3 (limits)
- **What it does:** Lets a publisher add translations without letting them change the item's facts between languages.
- **Rules and edge cases:**
  - 1. A publisher can add a translation of the name and description for any supported language.
  - 2. A translation is reviewed only for the language it is in, and a refusal names the language.
  - 3. A translation may not state a different size, version, data kind or licence than the primary listing, and a check refuses a mismatch.
  - 4. A translation may not add claims the primary listing does not make.
  - 5. Removing a translation leaves the primary listing unchanged.
  - 6. A listing with a missing translation for a language the reader uses shows the marker (MKT-3700 rule 3), never a partial mix.
  - 7. A test asserts a translation with a different declared size is refused.
- **Data:** translations per listing.
- **API and events:** none.
- **UI:** a translations section in the publisher console.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-3700.
- **Acceptance:**
  - [ ] Translations per supported language.
  - [ ] Reviewed per language.
  - [ ] Facts must match the primary listing.
  - [ ] No new claims in a translation.
- **Test plan:** unit (mismatch refusal), integration (add and remove a translation).
- **Sources:** our design.
- **Baseline:** `[ ]` no translations.
- **Arabic and RTL:** Each translation carries its own direction; numbers use its locale digits.

### MKT-3702 The app's own strings on listing pages

- **Parent / sub-features:** child of MKT-3700, children MKT-3702.1 (scope), MKT-3702.2 (missing), MKT-3702.3 (limits)
- **What it does:** Keeps the marketplace's own labels translated, separate from whatever the listing itself says.
- **Rules and edge cases:**
  - 1. Every label, button, empty state and error in the marketplace has a translated string for each supported language.
  - 2. A missing string falls back to English and is logged for translation, and the fallback is visible in development builds only.
  - 3. Strings are never built by concatenating translated fragments, since word order differs between Arabic and English.
  - 4. Plurals use the language's own plural rules, including Arabic's dual and plural forms.
  - 5. Dates, sizes and counts use the reader's locale formatting (MKT-3601 rule 1 sizes, MKT-3700 counts).
  - 6. A test asserts every marketplace string key exists in every supported language.
  - 7. A test asserts no string is composed from two translated parts at render time.
- **Data:** string catalogue.
- **API and events:** none.
- **UI:** all marketplace chrome.
- **Repo placement:** strings, marketplace pages.
- **Dependencies:** MKT-3700.
- **Acceptance:**
  - [ ] Full string coverage per language.
  - [ ] English fallback logged.
  - [ ] No concatenated fragments.
  - [ ] Arabic plural forms handled.
- **Test plan:** unit (key coverage, no concatenation), manual pass in Arabic.
- **Sources:** our design.
- **Baseline:** `[ ]` partial strings.
- **Arabic and RTL:** Arabic strings are written, not machine translated; the layout mirrors.

### MKT-3703 Right to left layout on listing pages

- **Parent / sub-features:** child of MKT-3700, children MKT-3703.1 (mirroring), MKT-3703.2 (mixed), MKT-3703.3 (limits)
- **What it does:** Makes the marketplace read correctly in Arabic without flipping things that must not flip.
- **Rules and edge cases:**
  - 1. Layout mirrors for Arabic: row order, icons with direction, back arrows and the item page's column order.
  - 2. Things that do not mirror: numbers, version strings, file names, code, and the play triangle on any audio preview.
  - 3. A Latin item name inside an Arabic page keeps its own direction, and a mixed line uses the platform's bidi handling rather than manual ordering.
  - 4. Version numbers and sizes render left to right even in an Arabic sentence.
  - 5. The item's primary language decides the direction of its description, not the reader's language.
  - 6. Screenshots or artwork are never mirrored, since that would falsify the item.
  - 7. A test asserts version strings and sizes keep left to right order in an Arabic page.
- **Data:** direction handling per element.
- **API and events:** none.
- **UI:** mirrored marketplace layout.
- **Repo placement:** styles, marketplace pages.
- **Dependencies:** MKT-3702.
- **Acceptance:**
  - [ ] Layout mirrors, listed elements do not.
  - [ ] Description direction from the listing's language.
  - [ ] Artwork never mirrored.
  - [ ] Bidi handled by the platform.
- **Test plan:** visual check of an Arabic item page with a Latin name, unit (bidi attributes).
- **Sources:** our design.
- **Baseline:** `[ ]` no RTL handling.
- **Arabic and RTL:** This entry is the RTL rule set; the visual check runs in Arabic.

### MKT-3704 A name that is the same in every language

- **Parent / sub-features:** child of MKT-3700, children MKT-3704.1 (names), MKT-3704.2 (search), MKT-3704.3 (limits)
- **What it does:** Decides when an item's name may stay untranslated, since a name is not a description.
- **Rules and edge cases:**
  - 1. An item's name may stay in its original language when it is a proper name, a coined word or a short label the author uses everywhere.
  - 2. A name is never transliterated automatically, and a publisher may supply a transliteration as a translation.
  - 3. Search matches both the original name and any supplied translation (MKT-3602).
  - 4. A name is not translated into a descriptive phrase, so an item called a coined word does not become a sentence in Arabic.
  - 5. The listing shows the name as the author supplied it, in the direction of the language it is written in.
  - 6. A name longer than 60 characters is refused at submission.
  - 7. A test asserts search finds an item by either its original or its translated name.
- **Data:** name, optional translated names.
- **API and events:** none.
- **UI:** names shown as supplied.
- **Repo placement:** marketplace pages, submission.
- **Dependencies:** MKT-3701.
- **Acceptance:**
  - [ ] Untranslated names allowed.
  - [ ] No automatic transliteration.
  - [ ] Search matches both forms.
  - [ ] 60 character limit.
- **Test plan:** unit (search both forms), integration (submit a long name).
- **Sources:** our design.
- **Baseline:** `[ ]` no name rules.
- **Arabic and RTL:** Names keep their own script and direction; search accepts both.

### MKT-3705 What translation does not promise

- **Parent / sub-features:** child of MKT-3700, children MKT-3705.1 (no completeness), MKT-3705.2 (wording), MKT-3705.3 (limits)
- **What it does:** States that not every listing is translated and that a translation is a courtesy, not a guarantee.
- **Rules and edge cases:**
  - 1. No copy says the marketplace is available in every language or that all listings are translated.
  - 2. No copy offers automatic translation or a translate button.
  - 3. The help page says a listing is written by its author and may not be translated into your language.
  - 4. No copy describes a machine translation as accurate or reviewed.
  - 5. The supported language list is stated once in help, not implied per page.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no marketplace string mentions automatic translation.
- **Data:** help text.
- **API and events:** none.
- **UI:** one paragraph in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-3700.
- **Acceptance:**
  - [ ] No all languages claim.
  - [ ] No translate button.
  - [ ] Author written, stated.
  - [ ] Supported list stated once.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The paragraph is written in Arabic as well as English.
