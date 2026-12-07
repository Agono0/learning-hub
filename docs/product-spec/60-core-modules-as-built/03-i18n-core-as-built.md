# 60.3 i18n core as built: catalogs, translator, direction, formatting, plurals (AS-BUILT)

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/core/src/i18n/index.ts`, `catalogs/en.ts`, `catalogs/ar.ts`, `fallback.ts`, `plural.ts`, `format-options.ts`, `compact.ts`, `collation.ts` and `isolate.ts`. The planned side of this area lives in `13-settings-i18n/` (I18N, LAN, FMT entries); those boxes stay with that lane. Note for the integrator: `16-mobile-native-accessibility/30-dates-numbers-and-localization.md` lists `packages/core/src/i18n/collation.ts` and a `plurals.ts` as new; `collation.ts` already exists (15 lines, read) and the plural engine exists as `plural.ts` (166 lines, read). Nothing here was run: rules were read in code; tests named were read, not executed.

### IAB-101 Message catalogs and the translator with its fallback chain

- **Parent / sub-features:** IAB (core i18n as built). Children: none.
- **What it does:** `packages/core/src/i18n/index.ts` plus `catalogs/en.ts` and `catalogs/ar.ts` are the message layer (I18N-001 core). The catalog is a flat map of message keys to strings per locale; `createTranslator` resolves keys for a locale.
- **Rules and edge cases:**
  1. Shipped locales are exactly `en` and `ar` (`SUPPORTED_LOCALES`); `DEFAULT_LOCALE` is `en`. `isSupportedLocale` is the type guard.
  2. Both catalogs hold the identical key set: 862 keys each (counted locally from the source on this checkout). Key namespaces by prefix: `database` 366, `focus` 137, `settings` 122, `habits` 116, `audio` 79, `breathing` 42. The catalog test asserts identical key sets across locales and that every registry label and description resolves in both (test names read in `packages/core/tests/i18n-catalog.test.ts`), and the en catalog header calls a missing key a build failure.
  3. The fallback chain for a lookup is `localeChain(tag)`: the full tag, its base language subtag lowercased, then `en`, deduplicated (`fallback.ts`, FMT-005). So `ar-EG` tries `ar-EG`, `ar`, `en`; a key missing everywhere resolves to the key itself, so a missing translation is visible in development, never blank.
  4. `createTranslator` picks the first chain tag that has a shipped catalog as the resolved locale; an unknown locale resolves to English entirely. The returned translator carries `locale`, `dir`, `t(key, params)` and `has(key)` (true when the key exists anywhere in the chain).
  5. `t` interpolates `{name}` params; a missing param leaves the `{name}` placeholder visible. When the template contains an ICU-style plural block the call goes through the plural engine (IAB-104) instead of simple replacement.
  6. Every user-facing label the ambient and settings code adds is a catalog key, never a literal (the file header cites the SET-003 rule "Registry labels are keys into the message catalog, not literals").
- **Data:** the two catalog modules; no storage.
- **API and events:** `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `CATALOGS`, `isSupportedLocale`, `createTranslator`, `baseLanguage`; type `Translator`, `MessageParams`, `SupportedLocale`. No events.
- **UI:** consumed by web components (databases UI imports verified in `apps/web/src/components/databases/`).
- **Repo placement:** `packages/core/src/i18n/index.ts` (verified, 156 lines), `catalogs/en.ts` (verified, 965 lines), `catalogs/ar.ts` (verified, 941 lines); tests `packages/core/tests/i18n-catalog.test.ts`, `i18n-pseudo-fallback.test.ts` (read).
- **Dependencies:** `fallback.ts`, `plural.ts`, `format-options.ts`; the settings registry in `packages/core/src/settings/registry.ts` (verified to exist) for label keys.
- **Acceptance:**
  - [x] `ar-EG` resolves Arabic when the key exists and English when it does not (chain test read).
  - [x] A key missing in both catalogs renders as the key itself (fallback test read).
- **Test plan:** i18n-catalog and i18n-pseudo-fallback describes cover key parity, resolution and params (read).
- **Sources:** the files named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** Arabic is a first-class shipped catalog, not an overlay; the key set parity is enforced by test.

### IAB-102 Direction is derived from the locale

- **Parent / sub-features:** IAB. Sibling: IAB-101.
- **What it does:** `directionFor(locale)` returns `rtl` when the base language is `ar` and `ltr` otherwise (LAN-002).
- **Rules and edge cases:**
  1. Direction is derived from the locale, never stored, so a language switch flips layout without a second setting and the two can never drift apart.
  2. The base language is the subtag before the first dash, lowercased (`baseLanguage`), so `ar-EG` and `AR` both resolve to `rtl`.
  3. Every translator created by `createTranslator` carries its `dir` beside `locale`.
- **Data:** none.
- **API and events:** `directionFor`, `baseLanguage`. No events.
- **UI:** layout code reads `dir`; nothing in this package renders.
- **Repo placement:** `packages/core/src/i18n/index.ts` (verified); direction test "derives direction from the locale (LAN-002)" in i18n-catalog (read).
- **Dependencies:** none beyond the locale tag.
- **Acceptance:**
  - [x] `ar` and `ar-EG` give `rtl`; `en` gives `ltr`.
- **Test plan:** covered by the named test (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** this is the RTL entry point: one function every surface can call instead of keeping its own language list.

### IAB-103 Number, duration, date and time formatting with the numeral preference

- **Parent / sub-features:** IAB. Depends on: IAB-101.
- **What it does:** Locale-aware formatting helpers: `formatNumber`, `formatMinutes`, `formatDate`, `formatTime` in `index.ts`, and the numeral preference resolution in `format-options.ts` (LAN-006). `formatCompact` in `compact.ts` (FMT-002) had no call site and was removed in #3729.
- **Rules and edge cases:**
  1. UI chrome digits stay Latin in every locale (the file header cites spec 13.11: timers and stats keep Latin digits; Arabic content text keeps its own digits). Every helper appends the Unicode numbering-system extension `-u-nu-<system>` to the locale so the choice is deterministic across platforms.
  2. The preference options are `auto`, `latn` and `arab` (`NUMERAL_PREFERENCES`). `auto` and `latn` both resolve to Western digits, which is the behavior the app shipped with; `arab` renders Arabic-Indic digits. An unknown or missing preference resolves to `latn`.
  3. Formatters that receive no preference keep their previous output byte for byte (the format-options header says so, and the numerals test "keeps the output recorded from the previous formatters when no preference is given" was read).
  4. `formatMinutes` clamps negative input to 0, rounds to whole minutes, and renders `h:mm` with the minute part zero padded to two digits in the resolved digit set.
  5. `formatDate` defaults to a Gregorian full date (year, long month, day) with locale month names; `formatTime` defaults to two-digit hour and minute. Both accept `Intl.DateTimeFormatOptions` overrides.
  6. `formatCompact` used compact short notation with at most one fraction digit (1.2K style, Arabic short forms through the same Intl path). It had no call site and was removed in #3729.
  7. `isNumeralPreference` validates stored settings values; anything else is treated as no preference.
- **Data:** the numeral preference is a settings value (`auto` | `latn` | `arab`); nothing else stored.
- **API and events:** `formatNumber`, `formatMinutes`, `formatDate`, `formatTime`, `isNumeralPreference`, `resolveNumberingSystem`, `withNumberingSystem`; types `NumeralPreference`, `NumberingSystem`. No events.
- **UI:** timers, stats, headers; no rendering here.
- **Repo placement:** `packages/core/src/i18n/index.ts`, `compact.ts` (14 lines), `format-options.ts` (34 lines) (all verified); tests `packages/core/tests/i18n-format-numerals.test.ts` (read).
- **Dependencies:** `Intl.NumberFormat`, `Intl.DateTimeFormat`.
- **Acceptance:**
  - [x] `arab` renders Arabic-Indic digits for numbers, minutes and dates (test read).
  - [x] No preference keeps the byte-for-byte previous output (test read).
- **Test plan:** i18n-format-numerals covers resolution, compatibility, `arab` rendering and compact numbers (read).
- **Sources:** the files named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** this is where the Latin-digits-in-chrome rule is enforced; Hijri dates appear only through explicit date options, and the numerals test records an `arab` Hijri case (test name read).

### IAB-104 The plural engine: ICU-style blocks on flat catalog strings

- **Parent / sub-features:** IAB. Depends on: IAB-101.
- **What it does:** `packages/core/src/i18n/plural.ts` adds ICU-style plural blocks to flat catalog templates: `{n, plural, one {# item} other {# items}}`, with `#` standing for the counted number (FMT-004, FMT-007). No dependency: categories come from `Intl.PluralRules`.
- **Rules and edge cases:**
  1. `pluralCategory(locale, n)` returns the CLDR category (`zero`, `one`, `two`, `few`, `many`, `other`) from `Intl.PluralRules`.
  2. Case selection order inside a plural block: an exact match selector `=n` first, then the CLDR category for the locale, then `other`. A block with no applicable case renders an empty string.
  3. When the counted param is missing or not a finite number, the whole block renders as the literal `{name}` placeholder, so the gap is visible.
  4. Plural case bodies nest: a selected case is parsed and rendered recursively, and `#` inside it is replaced with the counted number (text pieces only).
  5. Syntax errors are strict in the parser: unbalanced braces, a plural case without a block, a duplicate case selector, or a placeholder that is neither a plain `\w+` name nor a plural block all raise `MessageSyntaxError` internally.
  6. `formatMessage` never throws: a template that fails to parse is returned unchanged.
  7. `validateMessage(locale, template)` returns the list of problems for a locale: `other` is required everywhere, unknown selectors are reported, and Arabic (`ar` base language) templates must carry all six categories. It reports syntax errors as a single message instead of throwing.
  8. `hasPlural` is the cheap regex gate the translator uses to decide between the plural path and plain replacement.
  9. Plain `{name}` args keep the translator's behavior: a missing param leaves the placeholder visible.
- **Data:** none stored; templates live in the catalogs (today's shipped catalogs contain no plural blocks, counted locally: zero `plural` occurrences in `catalogs/ar.ts`; the engine is covered by unit tests with synthetic templates).
- **API and events:** `pluralCategory`, `formatMessage`, `validateMessage`, `hasPlural`; type `PluralCategory`. No events.
- **UI:** none.
- **Repo placement:** `packages/core/src/i18n/plural.ts` (verified, 166 lines); tests `packages/core/tests/i18n-plural.test.ts` (read).
- **Dependencies:** `Intl.PluralRules`; called by the translator in `index.ts`.
- **Acceptance:**
  - [x] All six Arabic categories and exact matches render (test read).
  - [x] Missing params stay visible and bad templates come back unchanged (test read).
  - [x] `validateMessage` enforces `other` everywhere and all six categories for Arabic (test read).
- **Test plan:** i18n-plural covers category selection, rendering, validation and translator integration (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described; no shipped catalog key uses a plural block yet.
- **Arabic and RTL:** Arabic's six-category plural system is fully supported including `=n` exact forms, which is the case English-only plural helpers usually get wrong.

### IAB-105 Locale collation and bidi isolation helpers

- **Parent / sub-features:** IAB. Sibling: IAB-104.
- **What it does:** `collation.ts` orders text locale-sensitively (LAN-007); `isolate.ts` wraps user text in bidi isolates for display inside translated chrome (LAN-003).
- **Rules and edge cases:**
  1. `compareText(a, b, locale)` uses `Intl.Collator` with `numeric: true` (numeric runs compare by value, so "item 2" sorts before "item 10") and `sensitivity: 'accent'` (accents stay significant).
  2. `sortByText(items, key, locale)` returns a new array and is stable for equal text: it decorates with the original index and breaks collator ties by it, so the input order survives equal keys and the input array is never mutated.
  3. `isolate(text)` wraps in U+2068 FIRST STRONG ISOLATE and U+2069 POP DIRECTIONAL ISOLATE, so a user string of either direction sits inside opposite-direction chrome without leaking. `stripIsolates` removes both characters.
  4. Isolation is display only, never applied to stored data (the file header states the rule).
- **Data:** none.
- **API and events:** `compareText`, `sortByText`, `isolate`, `stripIsolates`. No events.
- **UI:** sorting and display surfaces consume these; no rendering here.
- **Repo placement:** `packages/core/src/i18n/collation.ts` (verified, 15 lines), `isolate.ts` (verified, 14 lines); tests `packages/core/tests/i18n-collation-isolate.test.ts` (read).
- **Dependencies:** `Intl.Collator`.
- **Acceptance:**
  - [x] Numeric runs order by value and equal text keeps input order (tests read).
  - [x] `stripIsolates(isolate(x))` returns `x` (test read).
- **Test plan:** i18n-collation-isolate covers numeric ordering, stability, deterministic Arabic sorting and the isolate round trip (read).
- **Sources:** the files named in the header (read).
- **Baseline:** [x] implemented as described. The 16-folder entry that lists `collation.ts` as new is stale; this is the as-built record.
- **Arabic and RTL:** `isolate` is the bidi safety net for Arabic user text inside English chrome and vice versa; collation gives deterministic Arabic ordering through the platform collator.
