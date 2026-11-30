# 07.92 Design marketplace: a listing written in another language

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `docs/product-spec/research/cldr-arabic-numbers-dates-bidi-04.md` and the marketplace routes. The language of a design's sample words is MKT-8903.

### MKT-9200 Reading a listing in a language you do not have

- **Parent / sub-features:** child of MKT-8300, children MKT-9200.1 (what shows), MKT-9200.2 (one line), MKT-9200.3 (limits)
- **What it does:** Shows a listing in the language its publisher wrote, and says which language that is when it differs from the reader's.
- **Rules and edge cases:**
  - 1. A listing's name, description and licence show in the language the publisher wrote, and the app never translates them.
  - 2. Where the listing's language differs from the reader's, one line above the description names the listing's language in the reader's language.
  - 3. The line appears once per listing and never beside each field.
  - 4. The app never shows a machine translation and never offers a translate control.
  - 5. A listing written in the reader's language shows no line, and the app decides by the language the publisher chose rather than by guessing from the words.
  - 6. A listing whose language the publisher left unset is treated as written in the reader's language, so no line appears.
  - 7. The app's own words around the listing, such as the install control and the block count, stay in the reader's language.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Publisher's words shown as written.
  - [ ] One language line.
  - [ ] No translation control.
  - [ ] App's own words in the reader's language.
  - [ ] Unset treated as the reader's.
- **Test plan:** unit (language line across the cases), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists. The research file `cldr-arabic-numbers-dates-bidi-04.md` records how Arabic names languages and directions, which the line follows.
- **Arabic and RTL:** The line is written in the reader's language and takes that direction.

### MKT-9201 An Arabic listing read in English

- **Parent / sub-features:** child of MKT-9200, children MKT-9201.1 (direction), MKT-9201.2 (numbers), MKT-9201.3 (limits)
- **What it does:** Keeps an Arabic listing readable inside an English page without the two directions fighting.
- **Rules and edge cases:**
  - 1. An Arabic listing's description is drawn right to left inside the English page, and the block around it keeps the page's direction.
  - 2. The listing's name sits at the start of the page's line, which is the left on an English page, even when the name is Arabic.
  - 3. Numbers in an Arabic description are drawn as the publisher wrote them, and the app never converts digits between Arabic and Western forms.
  - 4. A listing that mixes Arabic and English in one sentence is drawn as the publisher wrote it, and the app never reorders the two runs.
  - 5. The block count and the install control follow the page's direction, not the listing's.
  - 6. Punctuation at the end of an Arabic sentence stays with the sentence, and the app never moves it to the other end.
  - 7. The app never adds a direction mark to a publisher's words, so a copy of the description keeps the words the publisher wrote.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9200.
- **Acceptance:**
  - [ ] Description right to left in place.
  - [ ] Name at the page's start.
  - [ ] Digits as written.
  - [ ] Mixed runs not reordered.
  - [ ] No direction marks added.
- **Test plan:** visual check of an Arabic listing on an English page, and the reverse.
- **Sources:** our design, with the bidi handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no listing exists to draw.
- **Arabic and RTL:** This entry is the direction case itself.

### MKT-9202 Searching listings in two languages

- **Parent / sub-features:** child of MKT-9200, children MKT-9202.1 (the search), MKT-9202.2 (letters), MKT-9202.3 (limits)
- **What it does:** Finds a listing by its name whatever language the reader types in, without translating anything.
- **Rules and edge cases:**
  - 1. Search matches a listing's name in the language it was written, so an Arabic name is found by Arabic letters and an English name by English letters.
  - 2. The app never transliterates a query and never matches Arabic letters against English ones.
  - 3. A search ignores the marks above and below Arabic letters, so a name is found whether or not the reader types them.
  - 4. A search for a name in one language does not find a listing written in the other, and the app says in one line that it found nothing rather than suggesting a translation.
  - 5. The search box accepts either direction of typing and draws the query as the reader typed it.
  - 6. A name that begins with the Arabic definite article is found with or without it.
  - 7. The app never ranks an Arabic listing lower for being Arabic.
- **Data:** listings.
- **API and events:** none.
- **UI:** the search box.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-9200.
- **Acceptance:**
  - [ ] Language for language matching.
  - [ ] No transliteration.
  - [ ] Marks ignored.
  - [ ] No translation suggestion.
  - [ ] No language in ranking.
- **Test plan:** unit (query pairs across both languages), check the empty line.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace search exists.
- **Arabic and RTL:** The box draws the query in the direction it was typed.

### MKT-9203 A publisher writing in two languages

- **Parent / sub-features:** child of MKT-9200, children MKT-9203.1 (one description), MKT-9203.2 (choice), MKT-9203.3 (limits)
- **What it does:** Gives a publisher one description field and one language, instead of two fields to keep in step.
- **Rules and edge cases:**
  - 1. A listing holds one description and one language, and the app never offers a second description in another language.
  - 2. A publisher who wants both languages writes both in the one description, and the app draws the whole field as the publisher set its direction.
  - 3. The language a publisher chooses sets the line readers see and nothing else, and it never changes the words.
  - 4. The app never checks that the words match the chosen language and never refuses a description for being in another one.
  - 5. A publisher may change the language after publishing, and the change shows at once on the listing.
  - 6. The app never splits a description into paragraphs it did not receive, and a publisher's line breaks are kept as written.
  - 7. A description holds at most one thousand characters, counted the same in either language.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's editor.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-9200.
- **Acceptance:**
  - [ ] One description, one language.
  - [ ] Line breaks kept.
  - [ ] Language does not alter words.
  - [ ] Change shows at once.
  - [ ] Thousand character cap.
- **Test plan:** unit (description with line breaks and mixed direction), character count check.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher editor exists.
- **Arabic and RTL:** The field takes the direction of the text the publisher types.

### MKT-9204 What language handling does not promise

- **Parent / sub-features:** child of MKT-9200, children MKT-9204.1 (no translation), MKT-9204.2 (no language filter), MKT-9204.3 (limits)
- **What it does:** Keeps the marketplace from becoming a translation service or a language filtered catalogue.
- **Rules and edge cases:**
  - 1. The app translates nothing, stores no translated copy of a listing and sends no listing's words to a service to be translated.
  - 2. The app never offers a filter by language and never hides listings in a language the reader does not have.
  - 3. A reader cannot mark a listing's language as wrong, and the app keeps no report of a mismatched language.
  - 4. No copy says the marketplace is available in a set number of languages, since the app's own words and the listings' words are separate things.
  - 5. The app never infers a publisher's language from their device or their name.
  - 6. A listing in a language the app's own words do not cover still shows, with the app's words in the reader's language.
  - 7. The help states in one sentence that listings are shown as their publishers wrote them.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9200.
- **Acceptance:**
  - [ ] Nothing translated.
  - [ ] No language filter.
  - [ ] No mismatch reports.
  - [ ] No language count claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no translation call sits on the listing path.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing path exists.
- **Arabic and RTL:** The sentence is translated.
