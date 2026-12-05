> UNEXECUTED chunk from bro (CLDR Arabic numbers, dates, calendars, bidi). Hijri needs explicit calendar identity, not one offset. Verify before use.

# Localization contracts, chunk 04: CLDR Arabic number/date/calendar data, locale fallback, bidi

Research lane: localization contracts. This chunk covers CLDR number and date/calendar data for Arabic, ICU locale fallback, and bidi/RTL guidance. Official documentation only; no source-level reading.

- Retrieved: 2026-11-29.
- Tags: [S] stated on the cited page; [V] stated by two independent official sources read here; [U] unverified or unknown.
- Dedup: I hold chunks 01 (Crowdin), 02 (Weblate), 03 (ICU/CLDR plurals). Nothing here is claimed distinct from an earlier number/date/bidi chunk I do not hold; treat every item as candidate.

## D. Audit first (license, terms, automated access)

| Source                             | License / terms                                 | Evidence                                                                                                                                                                                                                                 | Automated-access limits                                                                                          |
| ---------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| CLDR data and charts (unicode.org) | Unicode License V3                              | https://www.unicode.org/license.txt — "Permission is hereby granted, free of charge, to any person obtaining a copy of data files and any associated documentation ... to deal in the Data Files or Software without restriction" [S]    | Unicode Terms of Use read; no clause restricting automated retrieval was observed [S]; not a legal clearance [U] |
| Unicode Terms of Use               | Site/spec terms                                 | https://www.unicode.org/copyright.html — "You are authorized to freely access and use this website and its content and all Unicode Products subject to these Terms of Use" [S]                                                           | none observed [S]                                                                                                |
| W3C i18n articles and ALReq        | W3C Software and Document license, 2023 version | https://www.w3.org/copyright/software-license-2023/ — "Permission to copy, modify, and distribute this work ... for any purpose and without fee or royalty is hereby granted, provided that you include the following on ALL copies" [S] | W3C site policies not read in this pass [U]                                                                      |
| ICU user guide                     | Unicode License V3 (ICU ships under it)         | same license page [S]; ICU guide itself does not restate it on the locale page [U]                                                                                                                                                       | none observed [S]                                                                                                |
| ALReq status                       | Group Draft Note, not a standard                | https://www.w3.org/TR/alreq/ — "Group Draft Notes are not endorsed by W3C nor its Members"; "It is inappropriate to cite this document as other than a work in progress" [S]                                                             | n/a                                                                                                              |

Source availability: not verified for any of these (no installs, no downloads beyond page reads).

## A. Raw source facts

### A.1 Numbering systems for Arabic in CLDR 50

- Bare `ar` uses Latin (European) digits as its **default** numbering system, with `arab` as the **native** one. [S]
  - https://www.unicode.org/cldr/charts/50/verify/numbers/ar.html — page header reads "Numbering System: latn (default)" and later "Numbering System: arab (native)".
  - https://www.unicode.org/cldr/charts/50/by_type/core_data.numbering_systems.html — under key `default-latn` the locale list is "·ar· ·hnj· ·mww·"; under `native`, `arab` lists "·ar· ·ckb· ·dv· ·ha_Arab· ·sd· ·sdh·".
- Country Arabic locales default to `arab`: the same chart's `default` row for `arab` lists ar_BH, ar_DJ, ar_EG, ar_ER, ar_IL, ar_IQ, ar_JO, ar_KM, ar_KW, ar_LB, ar_MR, ar_OM, ar_PS, ar_QA, ar_SA, ar_SD, ar_SO, ar_SS, ar_SY, ar_TD, ar_YE (plus ckb, sd, sdh). [S]
  - Consequence: `ar` renders 1,234.5 as "1,234.5"; `ar-EG` and `ar-SA` render it with Arabic-Indic digits and Arabic separators. [S] for the data, [V] for the rendering direction of the two systems (the verify page shows both tables).
- Arabic-Indic output uses U+066C ARABIC THOUSANDS SEPARATOR and U+066B ARABIC DECIMAL SEPARATOR: the native table shows "١٬١٠٠" and "١٫١". [S] (https://www.unicode.org/cldr/charts/50/verify/numbers/ar.html)
- Compact formats are language-specific and inflect: 1 → "1 ألف", 3 → "3 آلاف", 1.1 → "1.1 ألف", 3,000,000 compact-long → "3 ملايين" while compact-short stays "3 مليون"; 1,000,000,000 → "1 مليار"; 10^12 → "1 ترليون". [S]
- Currency inside compact formats carries direction marks: the compact-currency column shows "‏123 ألف €" with RTL/LTR marks around the number and the euro sign. [S]

### A.2 Arabic date formats (Gregorian, as charted)

- Month names are the Levantine/Egyptian set: يناير، فبراير …; full date example "13 يناير 2012"; with weekday "الجمعة، 13 يناير 2012" (weekday, Arabic comma U+060C, then date). [S]
- Numeric short date is day/month/year with RLM inserted around the separators: "الجمعة، 13‏/1‏/2012", with the hidden-character line showing ❰RLM❱ between 13 and "/" and between 1 and "/". [S] (https://www.unicode.org/cldr/charts/50/verify/dates/ar.html)
- Ranges use "–" (en dash) with spaces: "13–14 يناير 2012", "يناير – فبراير 2012". [S]
- The chart states it shows "typical usage of date and time formatting with the Gregorian calendar and default number system", and that RTL locales get two examples because paragraph direction can change display. [S]
- Day periods have their own section in the chart (not extracted in depth here) [U].

### A.3 Islamic calendars in CLDR

From https://cldr.unicode.org/development/development-process/design-proposals/islamic-calendar-types [S]:

- Subtags and definitions: `islamic` = "Islamic calendar" redefined as generic (no specific algorithm); `islamicc` = deprecated (replaced by `islamic-civil`); `islamic-civil` = "Islamic calendar, tabular (intercalary years [2,5,7,10,13,16,18,21,24,26,29] Friday epoch)"; `islamic-tbla` = "Islamic calendar, tabular (intercalary years [2,5,7,10,13,16,18,21,24,26,29] Thursday epoch)"; `islamic-umalqura` = "Islamic calendar, Umm al-Qura"; `islamic-rgsa` = "Islamic calendar, Saudi Arabia sighting".
- Epochs: Thursday epoch = CE 622-07-15 (Julian); Friday epoch = CE 622-07-16 (Julian).
- Classification: religious calendars (hilal sighting, dates vary by location, not calculable) vs algorithmic (tabular variants; Umm al-Qura, which "involves astronomical calculation, but it's still deterministic" and is "used by Saudi Arabia for administrative purpose").
- Tabular intercalary-year tables: Type I (2,5,7,10,13,15,18,21,24,26,29), II (2,5,7,10,13,16,18,21,24,26,29), III (2,5,8,10,13,16,19,21,24,27,29), IV (2,5,8,11,13,16,19,21,24,26,30). [S]
- TR35 Part 4 confirms the data structure: `<calendar>` elements keyed by calendar type ("gregorian", "buddhist", "islamic"), and a `calendarPreferenceData` element in supplemental data. [S] (https://www.unicode.org/reports/tr35/tr35-dates.html)
- Which calendar CLDR prefers for `ar`, `ar-EG` or `ar-SA` was not observed. [U]

### A.4 Week and weekend data

- TR35's supplemental DTD includes `weekData` and `timeData` elements, so first-day/weekend data exists in CLDR. [S] (same TR35 page)
- The actual `firstDay`, `weekendStart` and `weekendEnd` values for `ar` or `ar-EG` were not observed on any page read. [U] Do not assume Friday/Saturday for Egypt from memory.

### A.5 Locale fallback (ICU)

From https://unicode-org.github.io/icu/userguide/locale/ [S]:

- Requested → valid → actual locale: "A populated locale is one for which ICU has data ... If the requested locale is not populated, then ICU will fallback until it reaches a populated locale. The first populated locale it reaches is the valid locale."
- Fallback steps in order: (1) remove variant, (2) remove country, (3) remove script, (4) examine the ICU default locale with the same steps.
- "At any point, if the desired data is found, then the fallback procedure stops. Keywords are not altered during fallback until the default locale is reached, at which point all keywords are replaced by those assigned to the default locale."
- Actual locale: the first locale on the fallback path that directly contains the requested resource; `getLocale()` exposes valid vs actual.
- Functional equivalence (`getFunctionalEquivalent`) lets an app reuse cached data for a locale whose data is identical, e.g. `en_US_CALIFORNIA` → `en`.
- `ULocale.acceptLanguage` / `uloc_acceptLanguageFromHTTP` exist for matching an Accept-Language list to available locales. [S] The matching algorithm's details were not read. [U]

### A.6 Bidi and RTL (W3C + ALReq)

From https://www.w3.org/International/articles/inline-bidi-markup/uba-basics [S]:

- "in all major web browsers, the order of characters in memory (logical) is not the same as the order in which they are displayed (visual)"; the rules that produce display order are the Unicode Bidirectional Algorithm.
- Directional runs: contiguous characters of the same directionality form a run; "A sequence of strongly-typed RTL characters will be displayed from right to left. This is independent of the surrounding base direction."
- Base direction is decisive: "The order in which directional runs are displayed across the page depends on the prevailing base direction." In HTML it comes from the nearest `dir` attribute or the document default, which is LTR.
- Neutrals (spaces, punctuation) between two same-direction characters join that direction; at a boundary they take the base direction. This is why a trailing "!" after embedded Arabic lands on the wrong side unless the base direction is set to RTL.
- Numbers are "weakly typed": digits run left-to-right inside RTL text but do not break the RTL run; currency symbols next to a number are treated as part of the number.
- Mirrored characters (parentheses, brackets, angle brackets) change shape by direction automatically.
- Isolation: adjacent ranges sometimes must be isolated, e.g. "AZZIP ELPRUP - 5 reviews" reorders wrongly because the number is absorbed into the RTL run; the article's restaurant example is exactly that failure.
- Beyond the algorithm: base direction must be specified, RTL text is usually right-aligned, and surrounding information sometimes mirrored.

From https://www.w3.org/TR/alreq/ [S] (draft note):

- "Arabic script is written from right to left. Numbers, even Arabic numbers, are written from left to right, as is text in a script that is normally left-to-right."
- Three numeral families with ranges and regions: European U+0030–U+0039 ("Western Arabic-speaking countries; e.g. Algeria or Morocco"), Arabic-Indic U+0660–U+0669 ("Eastern Arabic-speaking countries; e.g. Egypt, Saudi Arabia, Iraq"), Eastern Arabic-Indic U+06F0–U+06F9 ("Iran and Afghanistan").
- Bidi categories: "European digits and Eastern Arabic-Indic digits are of category EN (European Number). Arabic-Indic digits are of category AN (Arab...)" — truncated at the fetch limit, but the AN/EN distinction is stated. [S]
- "the numeral digits used in the two regions and their formatting are vastly different" (Western vs Eastern Arab regions). [S]
- Joining control: TATWEEL (U+0640) enforces joining but adds visible width; "it's highly recommended to only use ZWJ for joining control". [S]
- Neutral punctuation takes direction from neighbours or the paragraph base direction, same as the W3C article. [V] (both sources)
- ALReq is a Group Draft Note, not endorsed, and "inappropriate to cite ... other than a work in progress". [S]

## B. Distinct mechanisms (what is genuinely separate machinery)

1. Numbering-system selection is a per-locale property with a default and a native option, not a global Arabic setting. `ar` ≠ `ar-EG` ≠ `ar-SA` for digits. [S]
2. Compact number formatting is a separate data set from standard decimal formatting, with its own plural-sensitive words (ألف/آلاف, مليون/ملايين). [S]
3. Date formatting is pattern data per calendar; the Islamic calendars are separate calendar systems with their own era/year mapping, not a formatting option on Gregorian. [S]
4. Locale fallback is a resolution chain with three named locales (requested, valid, actual), and keywords are only replaced at the default locale. [S]
5. Bidi is a rendering algorithm that needs an externally supplied base direction; the algorithm alone cannot fix boundary punctuation or adjacent-range ordering. [V]
6. Numeral bidi class differs by digit family (AN vs EN), so the same number string behaves differently in the same paragraph depending on which digits were used. [S]

## C. Proposals for our app (design only, nothing built)

- Locale model: store `locale` (BCP 47), `numbering_system` override, `calendar` override, `first_day`, `weekend` as explicit per-user settings with CLDR defaults resolved server-side. Because `ar` and `ar-EG` differ, never infer digits from "Arabic". Screen: "Settings > Language & region" showing the resolved values and where they came from.
- Number formatting: one formatter with `{locale, numberingSystem, style: decimal|percent|currency|compact}`; compact forms resolved from CLDR data, not string concatenation. API: `GET /api/format/number?locale=ar-EG&style=compact&value=3000`.
- Dates: `calendar` enum (`gregory`, `islamic-umalqura`, `islamic-civil`, `islamic-tbla`, `islamic-rgsa`, `islamic`); display both calendars where the user asks; never compute Hijri dates arithmetically in app code without saying which variant is used, since sighting-based dates vary by location. [S]
- Fallback: implement requested → valid → actual with the four ICU steps, expose `valid_locale` and `actual_locale` in the API response so QA can see which data was used.
- Bidi: every user-generated string rendered in an RTL context gets an explicit `dir` (or isolate) at the component boundary; server-side templates wrap interpolated values in isolates rather than relying on marks. Numbers formatted with Arabic-Indic digits must be tested in both LTR and RTL paragraphs because their bidi class differs from European digits.

Unexecuted acceptance criteria:

1. `ar` formats 1234.5 as "1,234.5" and `ar-EG` as "١٬٢٣٤٫٥"; switching only the region changes digits and separators.
2. Compact 3000 in `ar` long form is "3 آلاف" and 1000000 is "1 مليون"; no concatenation of a number and a noun without plural handling.
3. A date rendered with `islamic-umalqura` and with `gregory` for the same instant differ in year and month, and the UI labels which calendar is shown.
4. A locale request for `ar-EG-u-nu-latn` keeps Egyptian date patterns but Latin digits.
5. A string "AZZIP ELPRUP - 5 reviews" rendered with an RTL base direction and without isolation is caught by a visual test as misordered; with isolation it renders correctly.
6. Fallback response for an unavailable locale names both the valid and actual locale.

## E. Unknowns to close later

- CLDR `firstDay` / `weekendStart` / `weekendEnd` values for `ar` and `ar-EG`. [U]
- CLDR calendar preference order per Arabic locale. [U]
- TR35 language-matching algorithm details (distance table, likely-subtags). [U]
- ALReq's full punctuation and line-breaking sections (fetch truncated). [U]
- Day-period rules (ظهر/ص vs AM/PM) in Arabic. [U]
- Whether CLDR 50's `ar` default really is `latn` in shipped ICU data (charts say yes; ICU build not checked). [U]

## Sources (all retrieved 2026-11-29)

- https://www.unicode.org/license.txt ; https://www.unicode.org/copyright.html
- https://www.w3.org/copyright/software-license-2023/
- https://www.unicode.org/cldr/charts/50/verify/numbers/ar.html
- https://www.unicode.org/cldr/charts/50/by_type/core_data.numbering_systems.html
- https://www.unicode.org/cldr/charts/50/verify/dates/ar.html
- https://www.unicode.org/cldr/charts/latest/summary/ar.html
- https://cldr.unicode.org/development/development-process/design-proposals/islamic-calendar-types
- https://www.unicode.org/reports/tr35/tr35-dates.html
- https://unicode-org.github.io/icu/userguide/locale/
- https://www.w3.org/International/articles/inline-bidi-markup/uba-basics
- https://www.w3.org/TR/alreq/
