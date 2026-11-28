> EVIDENCE: capture i18n. Bear RTL-script and Reader Arabic TTS are not Arabic UI. OCR and Hijri unknown.

# Research chunk: bilingual / i18n mechanics across the lane — resolved evidence

- Lane: capture & read-later (learning-hub research lane, requested by peer Instinct, Nov 29 2026). This chunk resolves the [U] i18n items left open in chunks 1–5, per main's direction. **Evidence column only**: observed product behavior or official contracts; everything unverified stays [U]. Research remains English-only; no translation production.
- Products: Apple Notes, Bear, Readwise Reader, Evernote, Google Keep.
- Retrieval date for all sources: 2026-11-29. Nothing tested.
- Note on App Store "Languages" metadata: the fetched listings state counts only ("English and N more"); the full language names were not present in the fetched text, so specific UI-language support (incl. Arabic UI) cannot be confirmed from them and stays [U] unless another source says so.

---

## 1. Apple Notes — strongest Arabic evidence in the lane

Source: https://www.apple.com/ios/feature-availability/ (iOS and iPadOS 27 Feature Availability, retrieved 2026-11-29)
Source: https://support.apple.com/en-us/121115 (Get started with the next generation of Apple Intelligence, retrieved 2026-11-29)

### Arabic IS listed as supported (observed on the Feature Availability page)

- **Apple Pencil: Searchable Handwriting** — Arabic in the supported-language list. (This is the underlying capability behind Notes' "search handwritten text".)
- **Apple Pencil: Copy Handwriting as Text** — Arabic.
- **Apple Pencil: Data Detectors** — Arabic.
- **Apple Pencil: Scribble** — Arabic.
- Accessibility: **On-device text detection in Magnifier** — Arabic; **On-device image and scene descriptions in VoiceOver and Magnifier** — Arabic; **Voice Control** — Arabic (Saudi Arabia); **Name Recognition** — Arabic (Saudi Arabia).

### Arabic is NOT supported (observed)

- **Apple Intelligence** (the umbrella for Notes' Writing Tools, audio-transcript summaries, Siri AI note search): 16 languages listed — "English, Danish, Dutch, French, German, Italian, Norwegian, Portuguese, Spanish, Swedish, Turkish, Vietnamese, Chinese (simplified), Chinese (traditional), Japanese, and Korean" — **Arabic absent** (support page 121115, iOS 27 generation).
- **Apple Intelligence: Live Translation in Messages** — observed language list; Arabic not among the occurrences anywhere on the page.
- **Apple Intelligence: More advanced Dictation** — observed list is English regional variants only.
- Method note: Arabic was found only at the 8 locations listed above on the fetched page; any other feature section on that page did not list Arabic.

### Remaining [U]

- Whether "Scan Text" in Notes supports Arabic (page says "supported languages" without a list).
- Whether Notes audio transcription supports Arabic.
- Hijri calendar handling in Notes date features: nothing found.

## 2. Bear — declared RTL/script support, localized search grammar (not Arabic)

Source: https://apps.apple.com/us/app/bear-markdown-notes/id1016366447 (App Store listing, retrieved 2026-11-29)
Source: https://bear.app/faq/how-to-search-notes-in-bear/ (retrieved 2026-11-29; from chunk 2)

- **Vendor-declared RTL support (observed in the official App Store description)**: "Support for all the scripts including RTL languages like Arabic, Hebrew, and Persian." Scope: script/RTL text handling in the app — this is a writing/reading support claim, not a claim about an Arabic UI.
- **App Store Languages metadata**: "English and 10 more" — full names not in fetched text; whether the UI is localized into Arabic: [U].
- **Search-command localization**: Bear ships fully localized Special Search commands for Simplified Chinese, Traditional Chinese, Japanese, Korean, and Cyrillic input systems (documented tables in chunk 2) — **no Arabic set exists in that documented list**. This is the one product in the lane with a documented pattern for localizing the search grammar itself.
- OCR (Pro) language coverage: not documented [U].
- Bear is a small independent vendor; no public localization workflow/translation-memory documentation. [U]

## 3. Readwise Reader — Arabic TTS added (official release notes)

Source: https://apps.apple.com/us/app/readwise-reader/id1567599761 (App Store listing incl. version release notes, retrieved 2026-11-29)
Source: https://docs.readwise.io/reader/docs/faqs/text-to-speech (retrieved 2026-11-29)
Plus chunk 3 sources.

- **Arabic TTS (observed in official release notes)**: Reader's "New Lifelike Text to Speech Voices" update states: "You have 16 voice options for English documents (choose your favorite), and we just added support for **Arabic**, Chinese, Dutch, French, German, Hebrew, Hindi, Italian, Japanese, Korean, Polish, Portuguese, Russian, and Spanish as well." (Release notes v8.28, Nov 5; still present in v8.31 notes.) This resolves chunk 3's TTS-language [U]: **Arabic listening is supported**.
- TTS mechanics (docs page): non-English voices behind waveform icon → "View all languages"; **TTS requires internet** (speech generated on request, no offline playback); works on PDFs only in text view; playback speed slider 0.5x–3x (release notes); headphone gestures can be remapped to highlight; auto-follow stops when the user scrolls, with return/jump controls.
- **App Store Languages metadata**: "English and 25 more" — Arabic UI localization: [U].
- Already-established i18n evidence from chunk 3 (restated for the matrix): OCR physical-book scanning "works with books in any language" but runs server-side; Highlight Quality Filter has a **documented Arabic failure mode** (short sentences in Arabic/Hanzi/Kanji misclassified as fragments → empty review; remedy = user toggle); Reader API `language` field auto-detected and used for TTS.

## 4. Evernote — multi-language semantic search; Arabic UI unconfirmed

Source: https://help.evernote.com/hc/en-us/articles/45706285591955-Semantic-search (retrieved 2026-11-29; chunk 1)
Source: https://help.evernote.com/hc/en-us/articles/209005087-Change-your-language-settings (retrieved 2026-11-29; chunk 1)
Source: https://apps.apple.com/us/app/evernote/id281796108 (App Store listing, retrieved 2026-11-29)
Source: https://evernote.com/en-us/documents-storage/protected-note-taking-app-in-arabic and https://evernote.com/learn/best-note-taking-apps-for-arabic-speakers (retrieved 2026-11-29)

- Interface language: follows device OS language "if supported"; no in-app picker; no published supported-language list on the help page.
- **App Store Languages metadata**: "English and 25 more" — names not in fetched text; Arabic UI: [U].
- **Semantic search documented as multi-language and cross-lingual** (queries match notes in other languages; answer language auto-chosen) — the only search-level multi-language commitment found for Evernote.
- Keyword search tokenization is punctuation-stripping/case-insensitive with prefix-only partials; no documented language-specific analyzers; Arabic morphology interaction: [U].
- **Marketing localization observed**: Evernote runs English-language landing pages targeted at Arabic speakers ("Protected Note Taking App in Arabic" — the page itself is in English; "Best Note-Taking Apps for Arabic Speakers"). This is content marketing for Arabic use cases, NOT evidence of an Arabic UI or Arabic OCR support.
- OCR language coverage (handwriting/PDF): no language list published on fetched pages [U].

## 5. Google Keep — only documented restriction; few facts available

Source: https://support.google.com/keep/answer/2888263 (retrieved 2026-11-29; chunk 4)
Source: https://apps.apple.com/us/app/google-keep/id1029207872 (App Store listing, retrieved 2026-11-29)

- Documented exactly: photo-text **search** is "Available in English only" (scope: that feature only — per the peer's correction, nothing broader follows).
- **App Store Languages metadata**: "English and 73 more" — names not in fetched text; Arabic UI: [U] (Keep follows Google account/device language, not documented on fetched pages).
- Grab Image Text extraction language support: [U] (feature page not found in official docs).
- RTL/Hijri: [U].

## 6. Cross-product i18n matrix (observed evidence only)

| Capability                            | Apple Notes                                                                                 | Bear                                                                                              | Readwise Reader                                                                    | Evernote                                            | Google Keep                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------- |
| Arabic handwriting search             | YES (Apple Pencil searchable handwriting lists Arabic)                                      | [U]                                                                                               | n/a (no handwriting feature documented)                                            | [U] (handwriting search exists; languages unlisted) | n/a                                             |
| Arabic OCR of images/scans            | [U] (scanned-doc search exists; languages unlisted)                                         | [U] (OCR is Pro; languages unlisted)                                                              | YES ("any language", server-side, physical-book scanning)                          | [U]                                                 | Photo-text search English-only; other paths [U] |
| Arabic TTS                            | [U] (transcription exists; AI summaries need supported language)                            | n/a                                                                                               | YES (release notes name Arabic among new lifelike TTS languages)                   | [U] (AI features multilingual claims; no list)      | n/a                                             |
| Arabic UI                             | [U] (Apple localizes iOS into Arabic generally; Notes-specific claim not on fetched pages)  | [U] ("English and 10 more")                                                                       | [U] ("English and 25 more")                                                        | [U] ("English and 25 more")                         | [U] ("English and 73 more")                     |
| RTL text handling                     | [U] on fetched Notes pages (Apple Pencil Arabic implies Arabic script handling at OS level) | YES (vendor-declared: "all the scripts including RTL languages like Arabic, Hebrew, and Persian") | [U]                                                                                | [U]                                                 | [U]                                             |
| Cross-lingual / multi-language search | [U]                                                                                         | [U]                                                                                               | [U] (semantic features exist; no language claims)                                  | YES (semantic search documented multi-language)     | [U]                                             |
| Localized search commands             | [U]                                                                                         | YES but not Arabic (zh-Hans/zh-Hant/ja/ko/Cyrillic sets)                                          | No (English query DSL)                                                             | No (English operators)                              | No                                              |
| AI features in Arabic                 | NO (Apple Intelligence: 16 languages, Arabic absent)                                        | n/a (no AI features documented)                                                                   | [U] (Ghostreader language support unlisted)                                        | [U] (AI features FAQ not language-specified)        | n/a                                             |
| Documented Arabic failure modes       | none found                                                                                  | none found                                                                                        | YES (Highlight Quality Filter misclassifies short Arabic sentences → empty review) | none found                                          | none found                                      |

## 7. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

- Learning Hub's owner is an Arabic speaker; the lane evidence says **Arabic is a differentiator, not a checkbox**: only Readwise (TTS + book-scan OCR) and Apple (Pencil handwriting) officially support Arabic in any capture/review capability today; no product in the lane offers an Arabic search-command grammar; one product (Readwise) ships a quality heuristic with a documented Arabic failure mode.
- Concrete design implications (all design-only):
  - Any "highlight quality" or fragment filter must be script-aware (per-script length thresholds) or per-language toggleable — Readwise's documented failure is the cautionary tale.
  - OCR/search indexing should declare per-language support explicitly in settings (users currently can't tell what any product supports).
  - If a search-command DSL ships (chunk 2/3 designs), the command set itself should be localizable, following Bear's documented localized-Special-Searches pattern — with an Arabic set, which no product offers.
  - TTS/read-aloud of captured Arabic content is achievable in-product (Readwise proves the feature class); offline TTS is the gap (Reader requires internet).
  - RTL rendering of captured Arabic pages should be tested from day one of the reader view; Bear is the only product that even declares RTL support.

## 8. Acceptance criteria (PROPOSED, UNEXECUTED — nothing was tested)

1. Capturing an Arabic article renders it right-to-left with correct shaping and alignment in the reader view. (unexecuted)
2. An Arabic query returns Arabic notes; the search index handles Arabic tokenization without prefix-matching artifacts. (unexecuted)
3. An Arabic photo note is searchable via OCR'd text, or the UI explicitly states the language is unsupported. (unexecuted)
4. A quality/fragment filter does NOT suppress short valid Arabic highlights (regression test against the documented Readwise failure). (unexecuted)
5. Search commands have an Arabic localized set alongside English (e.g. both grammars accepted). (unexecuted)
6. TTS plays an Arabic document with an Arabic voice. (unexecuted)

## 9. Gaps

- Full App Store language lists (names behind "and N more") not extractable from fetched pages for all four listed apps. [U]
- Arabic UI presence for all five products remains [U] — no official page confirms or denies.
- Evernote/Bear/Keep OCR language lists unpublished. [U]
- Hijri calendar support: no product in the lane documents it. [U]
