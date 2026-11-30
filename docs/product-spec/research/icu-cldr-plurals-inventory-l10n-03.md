> EVIDENCE: ICU and CLDR plurals, replacement, zero extra credit. Arabic many versus other depends on n mod 100 (103 few, 111 many). Use the exact rule table. MF2 is draft.

# Localization contracts, chunk 03: ICU MessageFormat and CLDR plural rules for Arabic

Research lane: localization contracts. This chunk covers ICU MessageFormat 1.0, MessageFormat 2.0 status, and CLDR plural rules with the Arabic data. Number/date/calendar data, locale fallback and bidi follow in chunk 04.

- Retrieved: 2026-11-29.
- Method: official Unicode/ICU and CLDR pages only, read as text. Nothing installed, nothing executed, no ICU build used, no code copied.
- Dedup: I hold chunks 01 (Crowdin) and 02 (Weblate). Nothing here is claimed distinct from an earlier ICU/CLDR chunk I do not hold; treat every item as candidate.
- [U] marks an unverified point.

## 1. License check (done before reading docs)

**ICU and CLDR: Unicode License V3 (permissive).**

- URL: https://www.unicode.org/license.txt
- Quoted line: "Permission is hereby granted, free of charge, to any person obtaining a copy of data files and any associated documentation (the "Data Files") or software and any associated documentation (the "Software") to deal in the Data Files or Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, and/or sell copies of the Data Files or Software".
- Condition: the copyright and permission notice must appear with copies, or in associated documentation.
- Scope note: the license permits reuse, but this lane still does not copy code. CLDR plural-rule strings and category names are data we can re-express ourselves from the published rules.
- Unicode Terms of Use (covers the site and specs): https://www.unicode.org/copyright.html — "You are authorized to freely access and use this website and its content and all Unicode Products subject to these Terms of Use".

## 2. ICU MessageFormat 1.0: the contract

### 2.1 Model

- A message is "a single unit, typically a string with placeholder syntax for the variable elements", because concatenating fragments prevents translators from reordering.
- Arguments are enclosed in `{curly braces}`; the pattern is a `MessageFormat` string. Argument types: `number`, `date`, `time`, `spellout`, `ordinal`, `duration`, plus the complex types.
- Grammar (ICU4J API docs, quoted structure): `argument = noneArg | simpleArg | complexArg`; `complexArg = choiceArg | pluralArg | selectArg | selectordinalArg`; `pluralArg = '{' argNameOrNumber ',' "plural" ',' pluralStyle '}'`; `selectordinalArg = '{' argNameOrNumber ',' "selectordinal" ',' pluralStyle '}'`.
- `argName` may not contain pattern syntax or pattern whitespace; `argNumber` is `0` or a non-zero digit followed by digits.
- `argStyle` = `short` | `medium` | `long` | `full` | `integer` | `currency` | `percent` | pattern text | `::` skeleton.
- `choice` is deprecated: "Use `plural` arguments for proper plural selection, and `select` arguments for simple selection among a fixed set of choices."

### 2.2 Complex-argument guidance

- `plural` selects sub-messages "based on a numeric value, together with the plural rules for the specified language".
- `select` selects by a fixed set of keywords (gender, case, formality).
- `selectordinal` uses the same plural style but ordinal categories.
- Recommended shape: "use complex arguments as the outermost structure of a message, and write full sentences in their sub-messages"; with nesting, "place the select arguments ... on the outside and nest the plural arguments (hopefully at most one) inside."
- Rationale given: translators cannot judge how fragments combine, nor how much of the sentence sits inside the argument.

### 2.3 Plural mechanics

- Explicit matches use `=0`, `=1`, etc. (exact value, not category).
- `offset:1` shifts the value used by `#` and by category selection (the doc's party example uses `offset:1` with `=0`, `=1`, `=2`, `other`).
- `#` inside a plural sub-message is replaced by the formatted number (after offset).
- `other` is mandatory: "It does always need an 'other' variant."
- "The translation system and the translator together need to add 'one', 'few' etc. if and as necessary per target language."
- If a category has no matching sub-message, the runtime falls back to `other`; CLDR states this directly: "when a message (eg for 'two') is missing, it always falls back to 'other'." (https://cldr.unicode.org/index/cldr-spec/plural-rules)

### 2.4 Quoting and escaping

- Syntax characters in text must be quoted with ASCII apostrophes; `''` is one literal apostrophe: `This '{isn''t}' obvious` → `This {isn't} obvious`.
- Since ICU 4.8, "an ASCII apostrophe only starts quoted text if it immediately precedes a character that requires quoting".
- Quotable characters: `{` `}` everywhere; `#` inside a plural sub-message; `|` inside a choice style.
- Recommendation: use U+2019 (`’`) for human-readable apostrophes and keep U+0027 (`'`) for syntax only.

### 2.5 Formatting arguments

- Predefined styles: `short`, `medium`, `long`, `full` for dates/times; `integer`, `currency`, `percent` for numbers.
- Skeletons, prefixed `::`, are "locale-independent ways to specify the format" and recommended when predefined styles do not fit (e.g. `::currency/USD`, `::jmm`).
- String patterns (e.g. `dd/MM/yyyy` handed to translators) are discouraged: they must be localized, translators break the syntax, and CLDR already has curated patterns. The doc names the generic-locale problem with Arabic as the example: "most companies only translate into 'generic' versions of the languages (French, or Spanish, or Arabic). So the translated patterns get used in tens of countries." Skeletons localize per MessageFormat locale, including regional variants such as `fr-CA`.
- Formatting parameters separately and passing the resulting string is "preferred to using custom format objects"; custom `Format` objects are discouraged and only reachable for top-level arguments.
- `MessageFormat` instances are not thread-safe: "It is recommended to create separate format instances for each thread."

### 2.6 Unknown types

- "For unknown types the Java `MessageFormat` will call `toString()`" — a silent, non-erroring behavior worth guarding against in our own validator.

## 3. MessageFormat 2.0 (LDML Part 9), status and shape

- Status: Version 49 (draft). Quoted: "This is a draft document which may be updated, replaced, or superseded by other documents at any time. Publication does not imply endorsement by the Unicode Consortium. This is not a stable document; it is inappropriate to cite this document as other than a work in progress."
- ICU's own guide says MF2 is "a successor to this API ... a draft specification for MessageFormat 2.0", with a "Technical Preview implementation currently in ICU4J".
- Design: "Non-Goal: Be backwards-compatible with the ICU MessageFormat 1.0 syntax." Explicit non-goal: making syntax hand-editable for non-technical translators; GUI/CAT tooling is assumed.
- Shape: declarations then a matcher. Keywords `.input`, `.local`, `.match` are "always lowercase and start with U+002E FULL STOP". Variants are `key {{pattern}}` lines with `*` as the catch-all:

```
.input {$count :number}
.match $count
one {{You have {$count} notification.}}
* {{You have {$count} notifications.}}
```

- Multiple selectors are allowed (`.match $numLikes $numShares` with `0 one`, `one *`, `* *` keys), and functions can be namespaced (`:ns:hasCase`, `:ns:person case=vocative`).
- Well-formed vs valid: a grammar violation is a Syntax Error; well-formed but semantically invalid is a Data Model Error.
- Whitespace outside translatable content is insignificant; the format avoids character escapes and expects the container format to escape.

**Proposed place in our app (design only):** store messages as ICU MF1 today, with an explicit `message_format` discriminator (`icu-mf1` / `mf2`) so a future migration is per-message, not per-app. Data: `message(id, key, format, pattern, context, max_length)`; `message_arg(message_id, name, type, style)` derived at save time; `message_variant(message_id, locale, category, pattern)`. Validation service `POST /api/icu/validate` returns errors (syntax), warnings (unknown type, missing `other`, category set smaller than the locale's CLDR set) and the argument inventory. Screens: "Message editor" with argument chips, per-category fields, live preview; "Import" reporting messages that use MF2 syntax into an MF1 project.

**Acceptance criteria (unexecuted):** (1) a message with an unknown argument type is rejected at save rather than falling through to `toString()`; (2) `other` missing is a blocking error; (3) `=0`/`=1` explicit selectors coexist with category selectors and `#` renders the offset-adjusted value; (4) an apostrophe before a non-syntax character is not treated as a quote (ICU 4.8 rule); (5) MF2 syntax pasted into an MF1 message fails validation with a pointer to the offending token.

## 4. CLDR plural rules: the Arabic data

### 4.1 Arabic cardinal (six categories)

From https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html, Arabic (ar), cardinal:

| Category | Rule                 | Examples given                                                                              |
| -------- | -------------------- | ------------------------------------------------------------------------------------------- |
| zero     | `n = 0`              | 0, 0.0, 0.00, 0.000, 0.0000                                                                 |
| one      | `n = 1`              | 1, 1.0, 1.00, 1.000, 1.0000                                                                 |
| two      | `n = 2`              | 2, 2.0, 2.00, 2.000, 2.0000                                                                 |
| few      | `n % 100 = 3..10`    | 3~10, 103~110, 1003, …; 3.0 … 10.0, 103.0, 1003.0                                           |
| many     | `n % 100 = 11..99`   | 11~26, 111, 1011, …; 11.0 … 18.0, 111.0, 1011.0                                             |
| other    | (no rule; remainder) | 100~102, 200~202, 300~302, …, 600, 1000, 10000, …; 0.1~0.9, 1.1~1.7, 10.1, 100.0, 1000.0, … |

Three consequences that matter for any Arabic UI:

- 0 is its own category (`zero`), not part of `one`.
- 11 through 99 are `many` (the "teens and tens" form), and 100/101/102 fall back to `other`.
- Fractions such as 0.1 and 1.5 land in `other`, and 1.0 counts as `one` because `n = 1` matches 1.0.

### 4.2 Arabic ordinal

- Arabic ordinal has exactly one category: `other` (examples 0~15, 100, 1000, …). So `selectordinal` in Arabic selects `other` for every value; an English-style one/two/few/other ordinal message collapses to a single Arabic form.
- Practical rule: do not build Arabic ordinal suffixes ("1st", "2nd") from the English category set; Arabic writes the ordinal as a word or with a different convention, and CLDR gives no category distinction to drive it. [U] The chart gives no Arabic ordinal words, only the category mapping.

### 4.3 Plural ranges

- Arabic: `range` row reads "n/a" and "Not available. Please file a ticket to supply." So CLDR has no Arabic plural-range data ("1–2 items"). Any range message we build must fall back to `other` or avoid ranges for Arabic. [U] whether ICU synthesizes a range category for ar; the chart says no data.

### 4.4 Category names are mnemonics, and Arabic is the named exception

- "These categories are only mnemonics -- the names don't necessarily imply the exact contents of the category."
- "There are some exceptions (Russian and Arabic, for example), where the categories of 'many' and 'other' should have been swapped when they were defined, but are too late now to change."
- Meaning for design: do not assume `many` means "a lot" or `other` means "everything else" in the intuitive sense. The modulo table in 4.1 is the only authority: `few` is `n % 100 = 3..10`, `many` is `n % 100 = 11..99`, and `other` is whatever remains (100–102, 200–202, 300–302, … and fractions such as 0.1–0.9). So 103 is `few`, 111 is `many`, 100 is `other`. Any UI that labels categories for translators ("few", "many") will confuse Arabic reviewers unless it shows the numeric examples.

### 4.5 How the rules are written (operand semantics)

ICU4J `PluralRules` documents the rule language:

- Grammar: `expr = ('n' | 'i' | 'f' | 'v' | 't') (mod value)?`; relations `in`, `is`, `=`, `≠`, `within`; `and`, `not`/`!`; ranges `a..b`; modulus written `mod` or `%`.
- Operands: `i` = integer digits; `f` = visible decimal digits as an integer; `t` = visible decimal digits without trailing zeros; `v` = number of visible fraction digits; `j` matches integers only (j=3 fails for 3.1 or 3.0).
- Example table from the API doc: `1.0` → n=1, i=1, f=0, v=1; `1.03` → n=1.03, i=1, f=3, v=2; `1.23` → f=23, v=2.
- `in` includes only integers in the range; `within` includes all values.
- CLDR's own spec defines additional operands (`w`, `e`, `c`) in TR35 Part 3; that table was not observed in this pass. [U]
- The CLDR chart's `~` notation means an inclusive range with the same number of decimals at both ends: "1.7~2.1" includes 1.8, 1.9, 2.0 but not 2, 1.91 or 1.90. Samples are "generated mechanically, and are not comprehensive".

### 4.6 Minimal pairs and category legitimacy

- CLDR justifies each category by a minimal pair: two numbers in different categories that force different text. "The minimal pairs are those that are required for correct grammar."
- Implementation note: "implementations are encouraged to provide the ability to have special plural messages for 0 in particular" even where 0 is not its own category — Arabic is one of the languages where 0 already is.
- Category selection guidance (for anyone authoring rule data): `one` for numbers that behave like 1, `other` for the most integers, `two` only if limited to integers ending in 2, `zero` only if limited to integers ending in 0, then `few`/`many` by the least remaining number.

**Proposed place in our app (design only):** ship a locale plural table generated from CLDR, not hand-written: `plural_category(locale, kind: cardinal|ordinal, category, rule_expr, sample_values_json)`, with `kind` because Arabic cardinal (6) and ordinal (1) differ. A resolver `plural_select(locale, kind, number, decimals_visible)` evaluates operands exactly as above and returns the category. Screens: "Message editor > Arabic" showing the six cardinal fields with a numeric hint per field (zero: 0; one: 1; two: 2; few: n%100 = 3–10, so 3–10, 103–110, 1003…; many: n%100 = 11–99, so 11–99, 111, 1011…; other: 100–102, 200–202, … and fractions 0.1–0.9); "Locale data" page showing cardinal vs ordinal counts per language. API: `GET /api/locales/ar/plurals?kind=cardinal`.

**Acceptance criteria (unexecuted):** (1) `plural_select('ar','cardinal',0)` = zero, 1 = one, 2 = two, 3..10 = few, 11..99 = many, 100 = other, 1.0 = one, 1.5 = other; (2) 103 → few and 111 → many (the %100 rule); (3) `plural_select('ar','ordinal',n)` = other for every n; (4) the editor shows six Arabic cardinal fields and one ordinal field, and blocks save when `other` is empty; (5) a range message for Arabic falls back explicitly rather than guessing a range category.

## 5. Where ICU and CLDR meet (and where they diverge)

- ICU `plural` uses "the plural rules for the specified language", i.e. CLDR data shipped inside ICU. The message author writes category names; the runtime maps the number to a category; a missing category falls back to `other`.
- ICU's `selectordinal` uses the same machinery with ordinal rules; for Arabic that means one reachable category.
- `=N` selectors bypass categories entirely, which is the only way to special-case a specific number (e.g. `=0` for "no notifications") when the locale's category would otherwise group it.
- ICU MF1 has no notion of plural ranges; MF2 has selectors but the CLDR range data for Arabic does not exist, so a range feature would need its own fallback. [U]
- Neither ICU nor CLDR decides what text belongs in each Arabic category; that is a translation decision. The rule only decides which field is used.

## 6. Arabic / RTL / i18n observed on these pages

- Arabic is named in the ICU guide as the example of a "generic" locale that gets reused across many countries, which is why CLDR-curated locale data (not hand-written patterns) is recommended.
- Arabic cardinal has six categories and Arabic ordinal has one; both observed directly in the CLDR chart.
- Arabic plural-range data is missing (n/a).
- CLDR calls out Arabic (with Russian) as the case where `many` and `other` naming is inverted relative to intuition.
- No RTL or bidi guidance appears on the ICU message-format or CLDR plural pages read; bidi is handled in chunk 04 (UAX #9 and W3C). [U] here.

## 7. Edge cases to design for

1. English has two categories (one, other) and Arabic has six (zero, one, two, few, many, other). A message translated from English therefore lacks four Arabic categories (zero, two, few, many), and each of those silently falls back to `other` with no error, which reads as wrong grammar rather than a visible failure.
2. `selectordinal` in Arabic has one category; an English "1st/2nd/3rd/4th" message must not be structurally enforced on Arabic.
3. `1.0` is `one` in Arabic but `1.5` is `other`; a system that formats then re-parses numbers can shift categories if it changes visible fraction digits.
4. `#` inside a nested plural refers to the innermost plural; offsets change both the displayed number and the category.
5. Explicit `=0`/`=1` selectors are the only reliable way to force a specific wording; categories alone cannot single out 1.
6. Apostrophe quoting changes with ICU 4.8; a validator built on pre-4.8 behavior will mis-parse ordinary text containing apostrophes.
7. Unknown argument types degrade to `toString()` in Java MessageFormat instead of failing, so validation must reject them explicitly.
8. MF2 is draft; storing MF2 in production messages risks syntax churn (the spec says functions marked Draft may change or be removed).

## 8. Open questions

- CLDR operands `w`, `e`, `c` (TR35 Part 3) not observed here. [U]
- Whether ICU synthesizes any range category for Arabic. [U]
- Arabic ordinal wording conventions (CLDR gives the category mapping only). [U]
- MF2 final status and whether ICU4J's preview is stable enough to target. [U]

## 9. Sources (all retrieved 2026-11-29)

- https://www.unicode.org/license.txt — Unicode License V3 (license check).
- https://www.unicode.org/copyright.html — Unicode Terms of Use.
- https://unicode-org.github.io/icu/userguide/format_parse/messages/ — MessageFormat overview, complex arguments, quoting, skeletons, patterns discouraged, thread safety.
- https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/text/MessageFormat.html — pattern grammar, argument types, quotable characters, choice deprecation.
- https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/text/PluralRules.html — rule syntax, operands, `in` vs `within`.
- https://unicode-org.github.io/message-format-wg/ — LDML Part 9 MessageFormat 2.0, version 49 draft, syntax examples, well-formed vs valid.
- https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html — Arabic cardinal and ordinal rows, `~` semantics, range n/a.
- https://cldr.unicode.org/index/cldr-spec/plural-rules — category naming, minimal pairs, many/other inversion for Arabic, missing category falls back to `other`.
