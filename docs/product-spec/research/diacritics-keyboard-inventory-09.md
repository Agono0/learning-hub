> EVIDENCE: diacritics and keyboards, replacement for diacritics-keyboard-inventory-09.md. Normalization is deck and task specific, no mark or spelling grading.

# Chunk 09 — Arabic diacritics and keyboard tools: Yamli, Farasa, Mishkal (Arabic learning tools lane)

- Lane: Arabic learning tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check:
  - Yamli: proprietary hosted API by Language Analytics LLC (Cambridge, MA). Terms URL: https://www.yamli.com/api/tos/ (retrieved 2026-11-29 01:35 EET; page dated 2008-10-01). Quoted line: "You may not, nor may you allow others to, copy, distribute, display, alter, or otherwise use the Content except as it is provided to you through the Service." Also prohibits "any robot, spider, site search/retrieval application, or other device to retrieve or index any portion of the Services". Only user-facing about/ToS pages were observed; no API content was collected.
  - Farasa (QCRI): research toolkit distributed via email registration per the official ALT page (retrieved 2026-11-29 01:35 EET). License terms: distributed after registration; exact license text not fetched [U].
  - Mishkal: GPL v3 (observed license header at https://github.com/linuxscout/mishkal/blob/master/LICENSE, retrieved 2026-11-29 01:35 EET). Per the research rule, GPL/AGPL = ideas only; no source was read and none may be copied into learning-hub.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://www.yamli.com/about/keyboard/ (About Yamli's Smart Arabic Keyboard)
2. https://www.yamli.com/api/tos/ (Yamli API Terms of Service)
3. https://alt.qcri.org/how-to-use-farasa-packages/ (How to use FARASA Packages, ALT/QCRI)
4. https://github.com/linuxscout/mishkal/blob/master/LICENSE (Mishkal license header)
5. https://tahadz.com/homepage/en/p/mishkal/ (Mishkal project page, listed in search results; description from listing)

## Feature 1: Yamli Smart Arabic Keyboard (transliteration input)

Behavior (as documented):

- User spells each Arabic word the way they would pronounce it on a Latin/QWERTY keyboard; Yamli converts it to the corresponding Arabic word in real time.
- Design goals stated: Flexible (accepts many ad-hoc input spellings for the same output word), Accurate (fast typing without constant corrections), Adaptive (learns from users' input patterns and dialects).
- Also powers Yamli Arabic Search (transliteration-based Arabic search).
- API: hosted transliteration service; content = word transliterations; licensed for display to end users within the service only; API license is worldwide, royalty-free, non-assignable, non-exclusive; may require moving to the latest API version; ads may support the service.

Parameters / limits / data fields:

- Prohibited: copying/altering content, reverse engineering, using the service to search content outside the licensee's site (without specific license), automated retrieval/indexing of the service.
- [U] Pricing tiers, rate limits, and offline availability not stated on fetched pages.

## Feature 2: Farasa (QCRI Arabic NLP toolkit)

Behavior (as documented):

- Research toolkit from QCRI (ALT group): packages include a Segmenter, POS Tagger, and Parser; the farasa.qcri.org site also lists Diacritization and seq2seq-diacritization demos.
- Distribution: download links sent by email after registration; jar-only or full source zip options.
- Usage modes: standalone application (interactive mode, or file-to-file: java -jar farasaSeg.jar -i input -o output) or as a Java library (e.g., farasa.segmentLine(text) returning segmented forms); Java 7/8; UTF-8 encoding; POS tagger additionally needs weka.jar and the segmenter jar in a lib directory.
- License terms: [U] exact license granted at registration not fetched.

## Feature 3: Mishkal (Arabic text vocalization / tashkeel)

Behavior (as documented via official listings):

- Open-source Arabic text diacritization (tashkeel/vocalization) tool by linuxscout (Tahadz project); also distributed on SourceForge and PyPI (package "mishkal", v0.4.1).
- License: GPL v3 — ideas only for us; no source reading or reuse (per the research rule).
- [U] Detailed algorithm, accuracy figures, and API: not reviewed (source is GPL; docs page content not fetched beyond the license check).

## Arabic / RTL / i18n behavior (observed)

- Yamli's core mechanic is transliteration input for Arabic on Latin keyboards — directly relevant to Arabic text entry without an Arabic keyboard layout; it explicitly adapts to user dialects and spelling habits (observed).
- Farasa and Mishkal address Arabic-specific text processing: segmentation, POS tagging, and diacritization (tashkeel) — the mechanics behind diacritic-aware text features (observed from official docs).
- [U] Diacritic-insensitive search behavior of these specific tools: not documented on fetched pages; diacritization tools (adding tashkeel) are the complementary capability to diacritic-insensitive search (stripping tashkeel).
- [U] Hijri: not applicable to these tools.

## Proposed place in our app (design only, not implemented)

- Mechanic: transliteration input option (type Arabic with Latin letters, real-time conversion) for learners without Arabic keyboard layouts; an adaptive candidate list ranked by usage (observed Yamli pattern; build vs license decision needed — Yamli's ToS restrict content use to display within their service, so integration would need their API license, and copying behavior must be re-implemented, not lifted [design/legal note]).
- Mechanic: diacritic normalization layer for search and answer matching, applied as a per-deck/per-task policy, not globally — strip/normalize tashkeel (and optionally normalize alef/hamza/taa marbuta variants) so learner input matches answer keys regardless of diacritics ONLY where that deck's or task's policy allows diacritic-insensitive matching. Where the deck/task is specifically about diacritics (mark, spelling or vocalization tasks), normalization must NOT run for grading: diacritic errors must still be graded as errors. Search/discovery can stay normalized by default regardless of deck policy. (Candidate requirement for Arabic quizzes; derived from the problem space, not from any single product's docs.)
- Mechanic: optional automatic tashkeel (diacritization) for reading support, e.g., via a licensed or self-hosted tool; Farasa/Mishkal show this exists as a research capability; Mishkal is GPL, so use would require re-implementation or a different license path [design/legal note].
- Data: treat Arabic text processing (segmentation, diacritics) as a pipeline concern with pluggable providers rather than a single hard-coded tool.

## Acceptance criteria (unexecuted — design verification only)

- [ ] Diacritic-insensitive answer matching applies only on decks/tasks whose policy allows it; on mark, spelling and vocalization tasks, diacritic errors are graded as errors (normalization does not hide them) [unexecuted].
- [ ] Transliteration input converts Latin typing to Arabic in real time with ranked candidates [if adopted].
- [ ] Any third-party Arabic NLP component has a license compatible with the product (no GPL code copied) [legal check].
- [ ] Arabic text search ignores diacritics by default with an option for exact-diacritic matching.

## Gaps / unverified

- [U] Farasa exact license terms (registration-gated).
- [U] Yamli pricing/rate limits.
- [U] Mishkal internals (GPL; ideas only).
- [U] Whether any of these tools handle Hijri dates.
