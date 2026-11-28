> Bro decomposition batch 1, stable-parent replacement (841 raw set). Raw lines only, no feature credit. Data only.

# Decomposition 02 — l10n-chunk-04 (CLDR Arabic numbers/dates, ICU fallback, bidi)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/l10n-chunk-04-cldr-arabic-numbers-dates-bidi-ba9b5661.md` (134 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token. That ID links the bullet to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block, which are stated once per row. Grouped per-block metadata is valid only through that link; a bullet is never read without its row context. Audit bullets carry `[AUDIT]`.

SOURCED rows keep the exact artifact, URL and retrieval date. Access disposition is never upgraded past what the source file holds: Unicode License V3 and Terms of Use held with the source file's own caveat "not a legal clearance [U]"; W3C Software and Document License 2023 held, W3C site policies not read [U]; ICU locale page does not restate its license [U]; ALReq is a Group Draft Note, "inappropriate to cite ... other than a work in progress" [S].

### D-L4-F1 — Numbering-system selection is per locale, with default and native

Class: SOURCED
Artifact: l10n-chunk-04 §A.1 | URLs: https://www.unicode.org/cldr/charts/50/verify/numbers/ar.html ; https://www.unicode.org/cldr/charts/50/by_type/core_data.numbering_systems.html | Retrieved: 2026-11-29
Access: Unicode License V3 (license.txt quoted in source file); clearance caveat [U] carried
Acceptance check (proposed, unexecuted): formatting 1234.5 under `ar` yields Latin digits, under `ar-EG` Arabic-Indic digits, with only the region changed.

- [D-L4-F1] (SOURCED) f: bare `ar` default numbering system is `latn` (page header "Numbering System: latn (default)")
- [D-L4-F1] (SOURCED) f: bare `ar` native numbering system is `arab`
- [D-L4-F1] (SOURCED) f: `default-latn` row lists locales ar, hnj, mww
- [D-L4-F1] (SOURCED) f: `native-arab` row lists ar, ckb, dv, ha_Arab, sd, sdh
- [D-L4-F1] (SOURCED) f: 21 country Arabic locales default to `arab`, including ar_EG and ar_SA (full list in source file)
- [D-L4-F1] (SOURCED) b: `ar` renders 1,234.5 as "1,234.5"; `ar-EG`/`ar-SA` render with Arabic-Indic digits and Arabic separators ([V] for rendering direction)
- [D-L4-F1] (SOURCED) f: Arabic-Indic formatting uses U+066C thousands separator and U+066B decimal separator (chart shows "١٬١٠٠" and "١٫١")

### D-L4-F2 — Compact number formatting is a separate plural-sensitive data set

Class: SOURCED
Artifact: l10n-chunk-04 §A.1 | URL: https://www.unicode.org/cldr/charts/50/verify/numbers/ar.html | Retrieved: 2026-11-29
Access: as D-L4-F1
Acceptance check (proposed, unexecuted): compact-long 3000 in `ar` is "3 آلاف" and 1000000 is "1 مليون", produced from data, not string concatenation.

- [D-L4-F2] (SOURCED) b: compact forms inflect: 1 → "1 ألف", 3 → "3 آلاف", 1.1 → "1.1 ألف"
- [D-L4-F2] (SOURCED) b: 3,000,000 compact-long is "3 ملايين" while compact-short is "3 مليون" (long and short inflect differently)
- [D-L4-F2] (SOURCED) b: 1,000,000,000 → "1 مليار"; 10^12 → "1 ترليون"
- [D-L4-F2] (SOURCED) f: compact-currency output embeds direction marks around the number and currency sign ("‏123 ألف €" with RTL/LTR marks)

### D-L4-F3 — Gregorian date pattern data for Arabic

Class: SOURCED
Artifact: l10n-chunk-04 §A.2 | URL: https://www.unicode.org/cldr/charts/50/verify/dates/ar.html | Retrieved: 2026-11-29
Access: as D-L4-F1
Acceptance check (proposed, unexecuted): a short numeric date under `ar` renders day/month/year with RLM marks preserved around the separators.

- [D-L4-F3] (SOURCED) f: month name set is Levantine/Egyptian (يناير، فبراير …); full date example "13 يناير 2012"
- [D-L4-F3] (SOURCED) f: weekday-full form is weekday, Arabic comma U+060C, then date ("الجمعة، 13 يناير 2012")
- [D-L4-F3] (SOURCED) f: numeric short date is day/month/year with RLM inserted around each separator ("الجمعة، 13‏/1‏/2012" with ❰RLM❱ shown)
- [D-L4-F3] (SOURCED) b: date ranges use en dash with spaces ("13–14 يناير 2012", "يناير – فبراير 2012")
- [D-L4-F3] (SOURCED) b: the chart shows "typical usage ... with the Gregorian calendar and default number system" and gives RTL locales two examples because paragraph direction changes display
- [D-L4-F3] (SOURCED) u: day-period rules have their own chart section but were not extracted [U]

### D-L4-F4 — Islamic calendars are separate calendar systems, not a Gregorian option

Class: SOURCED
Artifact: l10n-chunk-04 §A.3 | URLs: https://cldr.unicode.org/development/development-process/design-proposals/islamic-calendar-types ; https://www.unicode.org/reports/tr35/tr35-dates.html | Retrieved: 2026-11-29
Access: Unicode Terms of Use held; caveat [U] carried
Acceptance check (proposed, unexecuted): the same instant rendered under `islamic-umalqura` and `gregory` differs in year and month, and the UI labels which calendar is shown.

- [D-L4-F4] (SOURCED) f: calendar subtags: `islamic` (generic, no specific algorithm), `islamicc` (deprecated, replaced by `islamic-civil`), `islamic-civil`, `islamic-tbla`, `islamic-umalqura`, `islamic-rgsa`
- [D-L4-F4] (SOURCED) f: `islamic-civil` and `islamic-tbla` share intercalary years [2,5,7,10,13,16,18,21,24,26,29] with Friday vs Thursday epoch
- [D-L4-F4] (SOURCED) f: epochs: Thursday = CE 622-07-15 Julian; Friday = CE 622-07-16 Julian
- [D-L4-F4] (SOURCED) f: tabular intercalary tables exist in four types (I–IV), differing at positions 15/16, 18/19, 26/27 and 29/30 (full lists in source file)
- [D-L4-F4] (SOURCED) b: classification splits religious (hilal sighting, dates vary by location, not calculable) from algorithmic (tabular; Umm al-Qura "deterministic", used by Saudi Arabia administratively)
- [D-L4-F4] (SOURCED) f: TR35 Part 4 structures `<calendar>` elements keyed by type and a `calendarPreferenceData` supplemental element
- [D-L4-F4] (SOURCED) u: which calendar CLDR prefers for `ar`, `ar-EG` or `ar-SA` was not observed [U]

### D-L4-F5 — Week and weekend data exists but Arabic values are unobserved

Class: SOURCED
Artifact: l10n-chunk-04 §A.4 | URL: https://www.unicode.org/reports/tr35/tr35-dates.html | Retrieved: 2026-11-29
Access: as D-L4-F4
Acceptance check (proposed, unexecuted): none proposed at row level; values must be sourced before any UI uses them.

- [D-L4-F5] (SOURCED) f: TR35 supplemental DTD includes `weekData` and `timeData` elements
- [D-L4-F5] (SOURCED) u: `firstDay`, `weekendStart`, `weekendEnd` for `ar`/`ar-EG` not observed; source file forbids assuming Friday/Saturday for Egypt from memory [U]

### D-L4-F6 — ICU locale fallback chain with three named locales

Class: SOURCED
Artifact: l10n-chunk-04 §A.5 | URL: https://unicode-org.github.io/icu/userguide/locale/ | Retrieved: 2026-11-29
Access: ICU ships under Unicode License V3 per source file; the locale page itself does not restate it [U]
Acceptance check (proposed, unexecuted): a request for an unpopulated locale returns a response naming both the valid and the actual locale.

- [D-L4-F6] (SOURCED) st: requested → valid → actual; valid is the first populated locale reached by fallback
- [D-L4-F6] (SOURCED) b: fallback steps in order: remove variant, remove country, remove script, then the ICU default locale with the same steps
- [D-L4-F6] (SOURCED) b: fallback stops at the first point the desired data is found; keywords are unaltered until the default locale, where all are replaced
- [D-L4-F6] (SOURCED) f: actual locale is the first fallback-path locale directly containing the requested resource; `getLocale()` exposes valid vs actual
- [D-L4-F6] (SOURCED) b: `getFunctionalEquivalent` lets an app reuse cached data of an identical-data locale (example en_US_CALIFORNIA → en)
- [D-L4-F6] (SOURCED) f: `ULocale.acceptLanguage` / `uloc_acceptLanguageFromHTTP` match an Accept-Language list to available locales
- [D-L4-F6] (SOURCED) u: the language-matching algorithm's details (distance table, likely-subtags) were not read [U]

### D-L4-F7 — Unicode Bidirectional Algorithm behavior and base direction

Class: SOURCED
Artifact: l10n-chunk-04 §A.6 | URL: https://www.w3.org/International/articles/inline-bidi-markup/uba-basics | Retrieved: 2026-11-29
Access: W3C Software and Document License 2023; W3C site policies not read [U]
Acceptance check (proposed, unexecuted): "AZZIP ELPRUP - 5 reviews" under an RTL base direction without isolation is caught as misordered by a visual check; with isolation it renders correctly.

- [D-L4-F7] (SOURCED) b: memory order (logical) differs from display order (visual) in all major web browsers; the UBA produces display order
- [D-L4-F7] (SOURCED) b: strongly-typed RTL runs display right-to-left independent of surrounding base direction
- [D-L4-F7] (SOURCED) b: the order of runs across the page depends on the prevailing base direction; in HTML it comes from the nearest `dir` attribute, default LTR
- [D-L4-F7] (SOURCED) b: neutral characters between same-direction characters join that direction; at a boundary they take the base direction (trailing "!" after Arabic lands wrong under LTR base)
- [D-L4-F7] (SOURCED) b: digits are weakly typed: they run LTR inside RTL text without breaking the RTL run; a currency symbol adjacent to a number is treated as part of the number
- [D-L4-F7] (SOURCED) b: mirrored characters (parentheses, brackets, angle brackets) change shape by direction automatically
- [D-L4-F7] (SOURCED) b: adjacent ranges sometimes must be isolated; the article's restaurant example shows a number absorbed into an RTL run reordering wrongly
- [D-L4-F7] (SOURCED) b: beyond the algorithm, base direction must be specified, RTL text is usually right-aligned, and surrounding information is sometimes mirrored

### D-L4-F8 — Arabic-script numeral families and joining control (ALReq, draft)

Class: SOURCED
Artifact: l10n-chunk-04 §A.6 | URL: https://www.w3.org/TR/alreq/ | Retrieved: 2026-11-29
Access: W3C license as D-L4-F7; document is a Group Draft Note, not endorsed, citable only as work in progress [S]
Acceptance check (proposed, unexecuted): a number string in Arabic-Indic digits (AN class) and the same number in European digits (EN class) are checked in both LTR and RTL paragraphs because their bidi behavior differs.

- [D-L4-F8] (SOURCED) b: Arabic script is RTL; numbers, including Arabic-Indic numbers, are written LTR, as is embedded LTR text
- [D-L4-F8] (SOURCED) f: three numeral families with regions: European U+0030–U+0039 (western Arab countries), Arabic-Indic U+0660–U+0669 (eastern, e.g. Egypt, Saudi Arabia, Iraq), Eastern Arabic-Indic U+06F0–U+06F9 (Iran, Afghanistan)
- [D-L4-F8] (SOURCED) f: bidi classes differ by family: European and Eastern Arabic-Indic digits are EN; Arabic-Indic digits are AN (fetch truncated; the AN/EN distinction itself is stated)
- [D-L4-F8] (SOURCED) b: "the numeral digits used in the two regions and their formatting are vastly different" (western vs eastern)
- [D-L4-F8] (SOURCED) b: TATWEEL (U+0640) enforces joining but adds visible width; ALReq recommends ZWJ for joining control
- [D-L4-F8] (SOURCED) b: neutral punctuation takes direction from neighbours or paragraph base direction [V] (both W3C sources)
- [D-L4-F8] (DUP) b: ALReq's neutral-punctuation rule restates D-L4-F7's boundary rule; counted once there, flagged here as corroboration [V], not a second line of evidence

### D-L4-P1 — Locale model as explicit per-user settings (proposal)

Class: PROPOSED
Artifact: l10n-chunk-04 §C | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): the settings screen shows resolved values and their source for each of the five settings.

- [D-L4-P1] (PROPOSED) s: store `locale` (BCP 47), `numbering_system` override, `calendar` override, `first_day`, `weekend` as explicit per-user settings
- [D-L4-P1] (PROPOSED) b: CLDR defaults resolved server-side; never infer digits from the string "Arabic" because `ar` and `ar-EG` differ
- [D-L4-P1] (PROPOSED) st: screen "Settings > Language & region" displays each resolved value and where it came from

### D-L4-P2 — Number and date formatting APIs (proposal)

Class: PROPOSED
Artifact: l10n-chunk-04 §C | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): `ar-EG-u-nu-latn` keeps Egyptian date patterns with Latin digits.

- [D-L4-P2] (PROPOSED) f: one formatter with `{locale, numberingSystem, style: decimal|percent|currency|compact}`; compact forms resolved from CLDR data
- [D-L4-P2] (PROPOSED) f: endpoint shape `GET /api/format/number?locale=ar-EG&style=compact&value=3000`
- [D-L4-P2] (PROPOSED) s: `calendar` enum (gregory, islamic-umalqura, islamic-civil, islamic-tbla, islamic-rgsa, islamic); dual-calendar display where the user asks
- [D-L4-P2] (PROPOSED) b: never compute Hijri dates arithmetically without naming the variant, since sighting-based dates vary by location

### D-L4-P3 — Fallback exposure and bidi isolation boundaries (proposal)

Class: PROPOSED
Artifact: l10n-chunk-04 §C | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): every user-generated string rendered in an RTL context carries an explicit `dir` or isolate at its component boundary.

- [D-L4-P3] (PROPOSED) b: implement requested → valid → actual with the four ICU steps; expose `valid_locale` and `actual_locale` in API responses for QA
- [D-L4-P3] (PROPOSED) b: server-side templates wrap interpolated values in isolates rather than relying on marks
- [D-L4-P3] (PROPOSED) b: Arabic-Indic digit output is checked in both LTR and RTL paragraphs because its bidi class differs from European digits

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: restating the source file's per-source license table rows as features — access metadata, not behavior; folded into each row's Access field
- [AUDIT] (AUDIT) x: the source file's six "distinct mechanisms" summary bullets — restatements of rows F1–F8, not new machinery
- [AUDIT] (AUDIT) x: the 13-type coverage matrix — orientation, no spec content
- [AUDIT] (AUDIT) x: acceptance criteria already attached above as row-level checks; not double-counted as separate lines
- [AUDIT] (AUDIT) x: "Unknowns to close later" items — gaps, carried as [U] lines on the rows they belong to, not separate rows

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED = count of `- (SOURCED)`; PROPOSED = `- (PROPOSED)`; DUP = `- (DUP)`; AUDIT = `- (AUDIT)`
- Spec lines carrying [U]: counted separately in the delivery report
- Cross-file flags: bidi/RTL subject matter also appears in research chunks 08/09/10 (protocol layer, no rendering); treated there as their own sourced statements, not duplicates of these UI-layer rows
