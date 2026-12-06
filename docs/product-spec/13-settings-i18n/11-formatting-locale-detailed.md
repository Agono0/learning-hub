# 13.11 Number, date and message formatting contracts (detailed entries)

**Status:** reachable - `packages/core/src/i18n/locale-negotiation.ts` exists and the import graph reaches it; `packages/core/tests/locale-negotiation.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `../research/icu-cldr-plurals-inventory-l10n-03.md` (ICU MessageFormat 1.0 contract, MF2 draft status, Arabic plural table) and `../research/cldr-arabic-numbers-dates-bidi-04.md` (numbering systems, Islamic calendar variants, ICU locale fallback, bidi). These entries turn those official contracts into our formatting module. Numbers shown are our own `proposal` values; CLDR data values are cited, not invented.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### FMT-001 Single number formatting entry point

- **Parent / sub-features:** I18N-005.
- **What it does:** one formatter for the whole app: locale, numbering system and style (decimal, percent, currency, compact) in, a string out. Ad hoc `Intl` calls in components are replaced.
- **Rules and edge cases:**
  1. Signature: formatNumber(value, {locale, numberingSystem, style, currency?}); components never construct Intl.NumberFormat themselves after migration.
  2. Ad hoc formatting exists today in dashboard and study components (verified: TimerWidget, TodayHero, MaxFocusSessionHistory); they migrate one by one with a lint rule blocking new direct uses.
  3. The user's numeral setting (LAN-006) maps to the numberingSystem option; locale default applies when the setting says 'locale'.
  4. NaN and Infinity render as a plain dash with a tooltip, never as 'NaN' in the UI.
  5. The formatter is shared by web, server emails and notifications, so a number reads the same everywhere.
- **Data:** None.
- **API and events:** Helper module; a debug route GET /api/format/number returns the formatted value for QA (`proposal`, dev only).
- **UI:** All numeric surfaces.
- **Repo placement:** `packages/i18n/src/format.ts` (new); lint rule in scripts (new).
- **Dependencies:** I18N-005, LAN-006.
- **Acceptance:**
  - [ ] Lint fails on a new direct Intl.NumberFormat in a component (test).
  - [ ] ar renders 1234.5 as '1,234.5' and ar-EG as the Arabic-Indic form with U+066C and U+066B separators (unit test per CLDR chart).
- **Test plan:** Unit table per style and locale; lint test.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (CLDR 50 ar chart: latn default, arab native, separators; verified quotes).
- **Baseline:** [~] at 68a0b66a the cited path is missing; `apps/web/src/lib/format.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Core requirement: digit family and separators follow CLDR data.

### FMT-002 Compact Arabic number forms

- **Parent / sub-features:** FMT-001.
- **What it does:** compact notation (1.2 thousand, 3 million) uses CLDR's Arabic compact data, which inflects by plural category, never string concatenation of number and noun.
- **Rules and edge cases:**
  1. Compact long and compact short both come from CLDR data: for example the chart shows 3 long-form as '3 آلاف' and 3000000 long as '3 ملايين' while short stays '3 مليون' (research quotes).
  2. Concatenating a formatted number with a hardcoded noun is a lint error.
  3. Compact currency keeps the direction marks CLDR ships around the number and symbol (research shows the marks in the chart).
  4. Compact forms render inside RTL and LTR paragraphs in the visual suite because the digit family changes bidi behavior (AN versus EN, research).
- **Data:** None.
- **API and events:** Same formatter with style compact.
- **UI:** Dashboards, stats, counts over 10000.
- **Repo placement:** Format module.
- **Dependencies:** FMT-001, LAN-006.
- **Acceptance:**
  - [ ] Unit test: 1, 3, 11 and 1000000 produce the CLDR-charted long forms in ar.
  - [ ] No concatenation pattern in components (lint).
- **Test plan:** Unit; visual bidi fixtures.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (compact chart rows, verified quotes).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Core requirement.

### FMT-003 Date and time formatting per calendar

- **Parent / sub-features:** I18N-006.
- **What it does:** dates format through one helper with the user's calendar choice: Gregorian, Hijri (Umm al-Qura default) or both.
- **Rules and edge cases:**
  1. The calendar is a formatting option with its own era and year mapping, not arithmetic on Gregorian (research: Islamic calendars are separate systems).
  2. Supported calendar values: gregory, islamic-umalqura, islamic-civil, islamic-tbla; islamic-rgsa (sighting) is listed but disabled with a note, because sighting dates are not calculable (research classification).
  3. Skeletons, not hand-written patterns: translators never edit pattern strings (ICU guidance in research).
  4. Ranges use the locale's range formatting (en dash with spaces in ar, per the chart); Arabic plural-range data is absent from CLDR (research: 'n/a'), so range messages fall back to 'other' or avoid ranges.
  5. Day periods (ص/م versus AM/PM) come from CLDR through Intl; the exact Arabic set is an open research item and stays `[unverified]` until read.
- **Data:** None.
- **API and events:** formatDate helper; calendar option from CAL-003.
- **UI:** All date surfaces.
- **Repo placement:** `packages/i18n/src/calendar.ts` (new).
- **Dependencies:** CAL-003, I18N-006.
- **Acceptance:**
  - [ ] Same instant renders different year and month under gregory and islamic-umalqura, labeled (unit test).
  - [ ] A Hijri month boundary fixture passes.
- **Test plan:** Unit with Intl; visual dual-calendar.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (variant subtags, epochs, sighting classification; verified quotes) and `icu-cldr-plurals-inventory-l10n-03.md` (range data absent).
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/study-calendar/calendar.ts`, `packages/core/src/databases/calendar.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Core requirement.

### FMT-004 ICU message validation at save time

- **Parent / sub-features:** I18N-001.
- **What it does:** every catalog message validates when authored: syntax, argument types, required 'other', and quoting rules, so broken plurals never reach users.
- **Rules and edge cases:**
  1. An unknown argument type is a save-time error, not a silent toString at render (research names the Java behavior we guard against).
  2. A plural message without 'other' is a blocking error ('other' is mandatory, research quote).
  3. The validator checks the message's categories against the target locale's CLDR set and warns when a needed category is missing (for ar: zero, one, two, few, many).
  4. Apostrophe handling follows the ICU 4.8 rule: an apostrophe starts quoting only before a syntax character (research); the validator flags ambiguous cases.
  5. MF2 syntax pasted into an MF1 message fails validation pointing at the token; MF2 is a draft and not a target (research status).
  6. Explicit selectors (=0, =1) coexist with categories, and '#' renders the offset-adjusted value (research); validator and renderer both cover this.
- **Data:** Message records carry a format discriminator (icu-mf1) per the research's proposed model; validation results store with the message in dev tooling only.
- **API and events:** Validation endpoint for the authoring tool (dev), plus CI check.
- **UI:** Catalog authoring surface (dev tool); CI failure output.
- **Repo placement:** `packages/i18n/scripts/validate.ts` (new).
- **Dependencies:** I18N-001, I18N-005.
- **Acceptance:**
  - [ ] Each rule above has a validator test with a fixture message.
  - [ ] CI fails on an invalid message.
- **Test plan:** Unit fixture table; CI job.
- **Sources:** Research `icu-cldr-plurals-inventory-l10n-03.md` (grammar, other-mandatory, quoting, unknown-type behavior, MF2 draft status; verified quotes).
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/exam-attribution/validate.ts`, `packages/core/src/curriculum/lhcf/validate.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Arabic messages must cover all six categories or pass with a documented fallback to 'other'.

### FMT-005 Locale fallback chain

- **Parent / sub-features:** I18N-002.
- **What it does:** locale resolution follows the ICU chain: requested, valid, actual, with the four fallback steps, and the app reports which data it used.
- **Rules and edge cases:**
  1. Steps in order: drop variant, drop country, drop script, then the default locale (research order).
  2. Keywords (like numbering system) survive fallback until the default locale is reached (research rule).
  3. API responses in dev mode name the valid and actual locale so QA sees which data rendered (research proposal).
  4. A request for ar-EG-u-nu-latn keeps Egyptian date patterns with Latin digits (research acceptance example).
  5. Unsupported locales resolve to English with a log, never an error page.
- **Data:** None.
- **API and events:** Resolution helper; dev introspection fields.
- **UI:** None directly.
- **Repo placement:** `packages/i18n/src/locale.ts` (new); middleware (I18N-002).
- **Dependencies:** I18N-002, LAN-006.
- **Acceptance:**
  - [ ] The four-step chain resolves fixtures per the ICU doc order (unit test).
  - [ ] ar-EG-u-nu-latn keeps patterns and swaps digits (unit test).
- **Test plan:** Unit fixtures.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (ICU locale guide, verified quotes).
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/platform-locale/locale.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Resolution decides which Arabic data renders.

### FMT-006 Accept-Language matching

- **Parent / sub-features:** FMT-005.
- **What it does:** anonymous and first-visit users get the best match from their Accept-Language header against supported locales.
- **Rules and edge cases:**
  1. Matching uses the ICU accept-language mechanism or an equivalent documented algorithm; the exact algorithm details were not read and stay `[unverified]` until implementation reads them.
  2. A supported-locale match wins over a closer-but-unsupported one per the chain (FMT-005).
  3. The header only sets the initial suggestion; the user's explicit choice (LAN-001) always wins afterward.
  4. The header never influences content direction of user-written text (LAN-003).
- **Data:** None.
- **API and events:** Middleware.
- **UI:** First-visit rendering.
- **Repo placement:** Web middleware (new).
- **Dependencies:** FMT-005, LAN-001.
- **Acceptance:**
  - [ ] A header listing ar first renders Arabic on first visit (e2e).
  - [ ] An explicit English choice beats an ar-first header on later visits (e2e).
- **Test plan:** E2e header fixtures.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (ULocale.acceptLanguage exists; algorithm unread).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** First-visit Arabic renders RTL server-side.

### FMT-007 Plural category test suite

- **Parent / sub-features:** I18N-005.
- **What it does:** a permanent test suite locks the Arabic plural implementation against the CLDR rule table, including the mod-100 behavior that naive implementations miss.
- **Rules and edge cases:**
  1. Test values cover every category boundary: 0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 110, 111, 199, 200 (per the correction note I18N-005a).
  2. 103 must classify as few and 111 as many (n mod 100 rule, research table).
  3. Fractions land in 'other'; 1.0 lands in 'one' (research examples).
  4. Arabic ordinal collapses to a single 'other' form; any ordinal message in ar has exactly one variant (research: one ordinal category).
  5. The suite runs in CI and on every CLDR data upgrade.
- **Data:** Test fixtures only.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/i18n/tests/plurals.test.ts` (new).
- **Dependencies:** I18N-005, FMT-004.
- **Acceptance:**
  - [ ] The full boundary table passes.
  - [ ] A deliberate regression (treating 103 as other) fails the suite.
- **Test plan:** Unit suite.
- **Sources:** Research `icu-cldr-plurals-inventory-l10n-03.md` (official rule table, verified quotes).
- **Baseline:** [ ] at 68a0b66a none of  exist.
- **Arabic and RTL:** Core requirement.

### FMT-008 Translation memory and review workflow for app strings

- **Parent / sub-features:** I18N-008.
- **What it does:** when Arabic translation scales beyond one person, the catalog workflow gains memory, suggestions and review states, modeled on documented behavior of existing tools without copying anything.
- **Rules and edge cases:**
  1. Translation memory scopes are explicit: personal, per-project and shared, with shared an explicit publication action (Weblate documents the same boundary, research); private strings never leak into shared suggestions.
  2. An exact source match scores as an exact suggestion regardless of context; context match ranks above it (documented behavior, research).
  3. Machine-suggested strings carry a flag until a person approves them (carried from I18N-008).
  4. Review states: translated, approved; approved-only can be required before a string ships (documented workflow, research).
  5. Crowdin and Weblate are proprietary and GPLv3 respectively: behavior ideas only, no code, no content, no integration required (lane rules 6 and 8).
- **Data:** Catalog tooling tables for suggestions and states (dev tooling, not runtime). New migration, number assigned at implementation.
- **API and events:** Catalog tooling endpoints (dev).
- **UI:** Translation workbench (dev surface).
- **Repo placement:** `packages/i18n/scripts/` and a dev workbench under `apps/web` (new, dev-only flag).
- **Dependencies:** I18N-001, I18N-008.
- **Acceptance:**
  - [ ] Scope rules hold in tests: a private string never appears in shared suggestions.
  - [ ] An unapproved machine suggestion cannot ship when approved-only is on.
- **Test plan:** Unit scope tests; workflow handler tests.
- **Sources:** Research `crowdin-inventory-l10n-01.md` (TM match classes, proprietary) and `weblate-inventory-l10n-02.md` (scopes, GPL ideas only), both verified quotes.
- **Baseline:** [~] at 68a0b66a `apps/web` exists; `packages/i18n/scripts` missing. (kept from the 37105ab pass)
- **Arabic and RTL:** The workbench itself renders bidi correctly (LAN-003).
