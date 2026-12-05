> ORIGINAL IDEAS (proposals, separate count). Dialect (for example Egyptian) is a product decision, never inferred from location. Feeds the i18n requirements in 13-settings-i18n/04.

# Original idea lane, chunk 6: product bilingual and localization mechanics

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Scope: the product itself is bilingual, English source strings with Arabic translations. This is not a bilingual document deliverable and does not propose translation of any research artifact.
- Every entry is labeled **original idea**.
- i18n claims are cited with a full URL or marked UNCERTAIN.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-I1 (original idea) A message contract with six Arabic plural categories and grammatical gender

**Problem.** Most apps localize by swapping strings. Arabic breaks that approach immediately: a source string like "3 items" needs a different noun form for zero, one, two, three to ten, eleven to ninety-nine, and the hundreds, and the verb and adjective around it agree in gender and number too. A translator handed a bare string cannot fix this, and a developer who concatenates "you have " plus a number plus " items" has made it unfixable.

**Proposed behavior.**

- All user-facing text goes through message patterns with plural and select arguments, never string concatenation. The pattern carries the full sentence, so the translator sees the grammar around the number.
- Arabic plural handling uses the CLDR categories, which for Arabic cardinal numbers are zero, one, two, few, many, and other, keyed to rules like n = 0, n = 1, n = 2, n % 100 = 3..10, n % 100 = 11..99 (https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html).
- Gender is a select argument on the same pattern, because Arabic verbs and adjectives agree with the subject's gender, and a neutral English source sentence gives the translator nothing to work with.
- The build fails if a message has a plural argument without all required categories for a shipped locale, or if a translated message drops an argument the source uses.
- A lint rule blocks string concatenation in UI code paths, with a documented escape hatch for numbers formatted alone.

**Data.**

- `message(key, locale, pattern, placeholders[], status, translator, reviewed_at)`.
- `message_usage(key, screen, first_seen_release)` so dead messages can be retired.

**UI.**

- A translation workbench that shows the source sentence, the target sentence, and a live preview with three sample numbers and both genders.
- A "grammar note" field per message for the translator to leave context for the next person.

**API.**

- `GET /i18n/messages?locale=&since=` for the workbench and the app bundle.
- `POST /i18n/render` with `{key, locale, args}` for previews and tests.

**Risks and unresolved choices.**

- Translators must understand the message syntax. A plain-text translator will break patterns. Unresolved: constrain editing to a form UI with slots, or accept raw patterns only from trained translators.
- Arabic has formal and colloquial registers. A product aimed at students may want a lighter register than a formal one, and the choice must be made per string family, not once globally.
- Dual forms mean some counts read better rephrased ("both" instead of "2"). The workbench should allow a rewrite suggestion, not only a translation.
- Numbers themselves have two common digit sets. The product must choose a default and allow a per-user preference.

**Grounding.**

- Arabic cardinal plural categories and their rules: https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html
- Plural and select arguments inside one message pattern, kept together for translation: https://unicode-org.github.io/icu/userguide/format_parse/messages/

---

## OI-I2 (original idea) A root-aware glossary so Arabic terminology stays consistent through inflection

**Problem.** Terminology drifts. "Deck" becomes مجموعة in one screen and رزمة in another, and "review" becomes مراجعة in the UI but استذكار in the help text. A normal glossary catches exact string matches, which fails in Arabic because the same term appears inflected: مراجعة, مراجعات, راجع, يراجع. A translator searching the glossary for the exact form finds nothing and invents a new term.

**Proposed behavior.**

- The glossary stores a term with its English source, its approved Arabic rendering, a part of speech, and a set of inflected forms or a root, so lookups match any inflected occurrence.
- Matching runs on a normalized key plus a root/lemma key, using the same normalization policy as the study engine, so diacritic and alef variants do not hide a hit.
- A translation that uses a different rendering of an approved term is flagged in review, with the approved term and the closest inflected match shown.
- A do-not-translate list covers code identifiers, formulas, and product names, so they survive translation unchanged.
- Each glossary term carries a one-line rationale, because the next translator needs to know why it was chosen, not only what it is.

**Data.**

- `glossary_term(id, source_term, pos, approved_ar, alternatives[], rationale, owner, status)`.
- `term_form(term_id, surface, normalized, root, lemma)`.
- `glossary_hit(message_id, term_id, matched_form, verdict)`.

**UI.**

- A side panel in the workbench showing the terms present in the source string with their approved renderings.
- A conflict view listing messages that use a non-approved rendering.

**API.**

- `GET /glossary/lookup?text=&locale=ar` returning term hits with the matched form and confidence.
- `POST /glossary/terms` for additions, with a review state.

**Risks and unresolved choices.**

- Root-based matching over-matches: a term sharing a root with an unrelated word will produce false flags. Unresolved: require lemma match for flags, and use root match only for suggestions.
- Who owns terminology is a process question. Without a named owner, the glossary becomes a list of opinions.
- Some terms are genuinely context-dependent (a "card" in the study UI versus a "card" in billing). The glossary needs sense ids, not one row per word.
- Importing an existing translation memory may conflict with the glossary. A merge policy is needed before either is trusted.

**Grounding.**

- Root and lemma as available analyzer features, usable to build inflected forms: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html
- Normalization rules the matching key must follow: https://www.unicode.org/reports/tr15/

---

## OI-I3 (original idea) A locale fallback chain with visible provenance and a pseudo-locale for layout testing

**Problem.** Arabic ships late, partially, or regionally. A learner with an Arabic phone expects Arabic UI, but some screens are only in English. Silent fallback produces a half-Arabic screen with no explanation, and mixed-direction fallback text (an English sentence inside an Arabic layout) is where bidi bugs appear. Meanwhile, layout bugs from longer Arabic strings and mirrored icons are only found after release.

**Proposed behavior.**

- Every locale resolves through an explicit chain, for example ar-EG, then ar, then en, with the resolved locale recorded for each rendered string.
- Fallback content is marked in the UI with a small badge and a "help translate this" link, so a missing translation is visible to the team and honest to the learner, rather than silent.
- A pseudo-locale (an RTL pseudo-translation that lengthens strings and adds brackets) can be enabled in internal builds to test layout, truncation, and mirroring before real translations exist.
- A direction resolver decides paragraph direction per string, not per app, and the layout uses logical CSS properties so mirroring is automatic.
- Screenshot diffing runs against the pseudo-locale in CI, so a layout regression from translation length fails the build, not the review.

**Data.**

- `locale_chain(locale, ordered_parents[])`.
- `string_provenance(message_key, requested_locale, resolved_locale, is_fallback)`.
- `pseudo_locale_config(name, expansion_factor, brackets, direction)`.

**UI.**

- A developer panel listing the current screen's strings by resolved locale and flagging fallbacks.
- A badge in the learner UI only when a fallback string is user-visible and important, not for every label.

**API.**

- `GET /i18n/resolve?locale=ar-EG` returning the chain and per-key provenance.
- `GET /i18n/bundle?locale=&pseudo=` for internal builds.

**Risks and unresolved choices.**

- Badges everywhere look broken. The product needs a rule for which strings deserve one, probably onboarding, errors, and anything with legal or financial meaning.
- Pseudo-localization is only as good as the expansion factor. Arabic strings are not uniformly longer than English; some are shorter, so the test should include both expansion and contraction.
- Regional variants (ar-EG versus ar-SA) differ in vocabulary and sometimes in expected numerals. The chain handles region, but the content may still be wrong for the region.
- Whether the app should ever fall back to English for a learner who cannot read English is a product values question.

**Grounding.**

- Locale identifiers and fallback are a CLDR concern; the plural data above is one part of it: https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html

---

## OI-I4 (original idea) Separate the UI language from the content language

**Problem.** A learner may want the interface in Arabic and study English vocabulary, or the interface in English and study Arabic. A single language setting forces a bad choice: either the study content is filtered out, or the interface is unreadable. Search makes it worse, because a query in one language should find content in the other when the glossary knows the term.

**Proposed behavior.**

- Two independent settings: interface language and content languages (a set). The interface never filters content; the content set filters decks and search results.
- A deck declares its content language and, where relevant, its script and register. The study screen shows the content language on the card, so the learner always knows which language they are being tested in.
- Search queries both content languages and labels results by language, with a glossary-based cross-language expansion that can be turned off.
- When a deck has mixed-language cards, the card itself declares per-field language, and direction follows the field, not the app.

**Data.**

- `user_language_prefs(user_id, ui_locale, content_locales[], cross_language_search)`.
- `deck_language(deck_id, content_locale, script, register)`.
- `card_field_language(field_id, locale, dir)`.

**UI.**

- A settings page with two clearly separate sections, and a preview showing "interface in Arabic, content in English".
- Search results grouped by language with a count per group.

**API.**

- `PUT /users/{id}/language-prefs`; `GET /search?q=&content_locales=`.

**Risks and unresolved choices.**

- Cross-language search can produce confident nonsense when the glossary is thin. The expansion should be off by default and shown as a separate result group, never merged silently.
- Content language detection for user-created decks is unreliable; a deck may mix MSA, dialect, and English glosses. The deck should let the author declare, with a suggestion.
- Interface language and content language both affect direction, and mixing them creates the hardest bidi cases. The layout must be tested with the two settings crossed.
- Right-to-left interface with left-to-right content is common for language learners, and the card layout must not assume one direction for the whole screen.

**Grounding.**

- Bidi resolution is per paragraph, and paragraph direction is a property of the text, not the app: https://www.unicode.org/reports/tr9/

---

## OI-I5 (original idea) Localization QA that lints the Arabic strings, not only the screens

**Problem.** Translation review catches wrong words. It does not catch a translated string that breaks the layout, a translation with unbalanced brackets that flips in an RTL context, a placeholder that got translated, or a string that is fine alone and wrong when concatenated with another. These defects reach learners and look like bugs in the product, not in the translation.

**Proposed behavior.**

- Every translated string passes an automated lint: placeholder and argument parity with the source, unbalanced brackets or quotes, stray direction controls, mixed digit sets inside one number, trailing spaces, and a length delta outside a per-locale band.
- The lint result is attached to the message, and a message with a blocking finding cannot be marked reviewed.
- A rendering test renders each message in the app shell at three widths and captures a screenshot, so truncation and clipping are caught before release.
- A "grammar smoke test" renders each plural message with a sample set of numbers (0, 1, 2, 3, 11, 100, 1.5) and shows the Arabic output to a reviewer, because a plural rule that exists but reads badly is still a defect.
- Findings feed back to the translator with the exact rule and a suggested fix, not just a red mark.

**Data.**

- `lint_rule(rule_id, severity, description, applies_to)`.
- `message_lint(message_id, rule_id, severity, evidence, created_at)`.
- `render_capture(message_id, width, screenshot_ref)`.

**UI.**

- A review queue sorted by severity, with the rendered preview beside each finding.
- A per-release localization report: messages shipped, messages with findings, fallback count.

**API.**

- `POST /i18n/lint` with `{messages[]}` returning findings; `GET /i18n/reports/{release}`.

**Risks and unresolved choices.**

- Automated grammar checks for Arabic are limited; the smoke test is a human review aid, not a validator. The product should not claim automated grammatical correctness.
- Length bands are guesses until measured. Start with observed distributions per string family, not one global rule.
- Screenshot diffing is noisy on dynamic content. The harness needs deterministic fixtures.
- Lint rules will produce false positives that translators learn to ignore. Each rule needs an owner and a periodic false-positive review, or the whole check loses credibility.

**Grounding.**

- Arabic plural categories and their numeric rules, which the smoke test sample set should exercise: https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html
- Message arguments and their nesting, which the parity lint must understand: https://unicode-org.github.io/icu/userguide/format_parse/messages/
