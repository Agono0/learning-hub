> EVIDENCE: Arabic dictionaries. Almaany restricts automated access, so no scraping. Baheth terms unknown. Yamli has no API content. Docs only.

# Chunk 08 — Arabic dictionary tools: Almaany + Baheth (Arabic learning tools lane)

- Lane: Arabic learning tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: Almaany terms URL: https://www.almaany.com/terms.php?language=arabic (retrieved 2026-11-29 01:34 EET). The terms explicitly prohibit automated access (quoted Arabic line: "توافق بشكل خاص على الوصول إلى (أو محاولة الوصول) إلى أي من مواردنا من خلال أي وسيلة آلية ... ممنوع منعا باتا" — accessing resources by automated means is strictly prohibited) and prohibit reproducing/redistributing content without permission. Per the research rules, I therefore did NOT fetch Almaany dictionary/content pages; only the terms page itself and the homepage's public title/description were observed, and no permission to collect was inferred. Baheth: no terms-of-service URL located [terms unknown]; only the public homepage was observed. No source code read for either.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://www.almaany.com/terms.php?language=arabic (Almaany terms, Arabic)
2. https://www.almaany.com/ (homepage title/description only)
3. https://www.baheth.info/ (الباحث العربي homepage)

## Feature 1: Almaany (المعاني) — observed evidence only

- Product: "قاموس ومعجم المعاني متعدد اللغات والمجالات — قاموس عربي عربي وقاموس عربي انجليزي ثنائي" (multilingual dictionary across fields; Arabic-Arabic dictionary and bilingual Arabic-English dictionary) per the homepage title.
- A mobile app exists (Google Play listing, معجم المعاني عربي عربي) and an app policy page exists.
- Terms: resources may only be used for their intended purposes; automated access is strictly prohibited; content (text, graphics, site name, code, images, logos) is Almaany intellectual property; reproduction/distribution/display/transmission of content is prohibited without explicit permission; user-posted content in open communication tools becomes Almaany property with a perpetual license.
- [U] Dictionary feature mechanics (diacritic/tashkeel-aware search, root search, plural/inflection handling, synonyms/antonyms, pronunciation, conjugation tables) are NOT documented from official pages here, because the terms prohibit automated access and no permission to collect was inferred. These capabilities are widely advertised on the site but unverified for this research.

## Feature 2: Baheth (الباحث العربي) — observed evidence only

- Product: a free Arabic dictionary search service, no registration or subscription required (stated on homepage).
- Coverage stated on homepage: more than 90,000 entries and more than 6,500,000 words aggregated from major Arabic dictionaries.
- Sources searched (listed on homepage): العباب الزاخر, لسان العرب (لسان العرب described as the most comprehensive Arabic dictionary, compiled by Ibn Manzur from five sources: النهاية في غريب الحديث, حواشي ابن بري, الصحاح للجوهري, المحكم لابن سيده, تهذيب اللغة للأزهري), القاموس المحيط, الصحاح في اللغة, مقاييس اللغة (by Ahmad ibn Faris, based on five books incl. العين للخليل بن أحمد الفراهيدي), جمهرة اللغة, المصباح المنير, المعجم الوسيط.
- Interface language: Arabic (RTL).
- [U] Search mechanics (root vs surface matching, diacritic sensitivity), result presentation, and terms of service: not documented.

## Arabic / RTL / i18n behavior (observed)

- Both products are Arabic-first with Arabic user-facing pages (observed).
- Classical source texts (لسان العرب, القاموس المحيط, الصحاح, مقاييس اللغة, جمهرة اللغة, العين, المصباح المنير, العباب الزاخر) are the content base for Baheth — these are public-domain classical works, which matters for our own content sourcing (candidate approach: build dictionary features from public-domain classical dictionaries directly rather than via any commercial service; licensing of specific modern editions would still need checking [design note]).
- [U] Hijri calendar: not applicable/observed. [U] Diacritic-insensitive search behavior: not documented on fetched pages for either product.

## Proposed place in our app (design only, not implemented)

- Mechanic: an integrated Arabic dictionary lookup in the reader/practice flow, sourced from public-domain classical dictionaries (candidate; sourcing/licensing of editions must be verified separately).
- Mechanic: bilingual Arabic-English dictionary entries as a learning aid (candidate; Almaany's Arabic-Arabic + Arabic-English pairing as the observed model).
- Mechanic: diacritic-aware search options (search with/without tashkeel, root-based search) as an explicit product feature [U as to how incumbents implement it; candidate requirement for an Arabic learning product].
- Screen: dictionary entry view grouping results by source dictionary (observed Baheth model).

## Acceptance criteria (unexecuted — design verification only)

- [ ] Dictionary lookup returns results from named sources with the source shown per entry.
- [ ] Search works with and without diacritics [requirement, incumbent behavior unverified].
- [ ] Content used is public-domain or licensed; no scraped commercial dictionary content.

## Gaps / unverified

- [U] Almaany feature set beyond the homepage description (terms restrict automated access; not fetched).
- [U] Baheth terms of service; its search mechanics.
- [U] Any Hijri or diacritic-normalization behavior in either product.
