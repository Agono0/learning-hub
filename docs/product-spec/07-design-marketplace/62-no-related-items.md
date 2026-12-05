# 07.62 Design marketplace: there are no related items or recommendations

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page code. Everything below is our design unless a Sources line says otherwise. Categories are MKT-1200s and author pages are MKT-3604; this covers the space an item page leaves for suggestions.

### MKT-6200 The decision

- **Parent / sub-features:** child of MKT-3603, children MKT-6200.1 (decision), MKT-6200.2 (page), MKT-6200.3 (limits)
- **What it does:** Keeps an item page from suggesting other items, since the app has no basis for a recommendation it could explain.
- **Rules and edge cases:**
  - 1. An item page shows no related items, no you may also like row, no frequently installed with row and no bundles.
  - 2. The app does not personalise a suggestion from a reader's installs, history or language (MKT-5904 rule 2).
  - 3. The only onward links on an item page are its publisher's page and its category.
  - 4. No suggestion is ever sold, sponsored or traded.
  - 5. The help states that an item page links to its publisher and its category and nothing else, in one sentence.
  - 6. A test asserts no related items section is rendered.
  - 7. A test asserts the only onward links are the publisher and the category.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-3603.
- **Acceptance:**
  - [ ] No suggestion rows.
  - [ ] No personalisation.
  - [ ] Two onward links only.
  - [ ] Nothing sold.
- **Test plan:** unit (page links), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule about suggestions.
- **Arabic and RTL:** The line is translated.

### MKT-6201 What a reader gets instead

- **Parent / sub-features:** child of MKT-6200, children MKT-6201.1 (links), MKT-6201.2 (browse), MKT-6201.3 (limits)
- **What it does:** Gives a reader a way to keep looking that does not depend on a guess about their taste.
- **Rules and edge cases:**
  - 1. The publisher link opens the publisher's page, which lists their available items (MKT-3604 rule 4).
  - 2. The category link opens the item's category, ordered by name by default (MKT-5400).
  - 3. A reader can search by kind and price from the category (MKT-5900).
  - 4. The page never offers a next item, a keep browsing button or an endless feed.
  - 5. No copy calls the category a curated or hand picked selection.
  - 6. A test asserts both links resolve to the right pages.
  - 7. A test asserts no next item control exists.
- **Data:** item links.
- **API and events:** none.
- **UI:** two links on the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-6200.
- **Acceptance:**
  - [ ] Publisher link.
  - [ ] Category link.
  - [ ] Filters available there.
  - [ ] No next item or feed.
- **Test plan:** integration (follow both links), unit (no feed route).
- **Sources:** our design.
- **Baseline:** `[ ]` no stated substitute.
- **Arabic and RTL:** Links are translated.

### MKT-6202 An item's own kind as the only grouping

- **Parent / sub-features:** child of MKT-6200, children MKT-6202.1 (kind), MKT-6202.2 (no cross kind), MKT-6202.3 (limits)
- **What it does:** Keeps the one grouping the app does use honest, since a kind is a fact and not a judgement of similarity.
- **Rules and edge cases:**
  - 1. The category a reader reaches from an item is its kind, and the page states the kind in words.
  - 2. The app never groups an item with another because they share a publisher, a price or a name.
  - 3. A reader is never told that two items are similar, comparable or a match.
  - 4. The kind is never used to claim an item replaces another.
  - 5. Where an item is in more than one category, the page states the one it was reached from, and the category page states the others it appears in.
  - 6. A test asserts the category link matches the item's kind and that no similarity claim exists.
  - 7. A test asserts no grouping by publisher or price.
- **Data:** item kind.
- **API and events:** none.
- **UI:** the kind line and the category link.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-6200.
- **Acceptance:**
  - [ ] Kind stated.
  - [ ] No similarity claim.
  - [ ] No grouping by publisher or price.
  - [ ] Multiple categories stated.
- **Test plan:** unit (kind mapping), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the kind line.
- **Arabic and RTL:** Kind names are translated.

### MKT-6203 What publishers are told about being featured

- **Parent / sub-features:** child of MKT-6200, children MKT-6203.1 (no feature), MKT-6203.2 (terms), MKT-6203.3 (limits)
- **What it does:** Tells a publisher plainly that there is no way to be placed on another item's page.
- **Rules and edge cases:**
  - 1. A publisher cannot pay, ask or apply to appear on another item's page, and there is no such request form.
  - 2. No publisher is featured on the marketplace home, in a category or on an item page.
  - 3. The publishing terms state that placement is not sold and not arranged, in one line (MKT-5403 rule 3).
  - 4. No copy tells a publisher that a good item will be promoted, surfaced or recommended.
  - 5. A publisher's own page is the only place their items are grouped, and it is reached by a link, never by a placement.
  - 6. A test asserts no featured placement exists and no request route exists.
  - 7. A test asserts no promotion promise string exists.
- **Data:** terms text.
- **API and events:** none.
- **UI:** one line in the publishing terms.
- **Repo placement:** strings.
- **Dependencies:** MKT-6200.
- **Acceptance:**
  - [ ] No paid or arranged placement.
  - [ ] No featured slot.
  - [ ] Placement not sold, stated.
  - [ ] No promotion promise.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement for publishers.
- **Arabic and RTL:** The line is translated.

### MKT-6204 What this decision does not promise

- **Parent / sub-features:** child of MKT-6200, children MKT-6204.1 (no future), MKT-6204.2 (wording), MKT-6204.3 (limits)
- **What it does:** Keeps a reader from waiting for a recommendation feature that this spec does not include.
- **Rules and edge cases:**
  - 1. No copy says recommendations are coming, planned or being tested.
  - 2. No copy calls the marketplace curated, hand picked or tailored to the reader.
  - 3. No copy says an item was chosen for the reader.
  - 4. There is no onboarding question about interests, since nothing would use the answer.
  - 5. No copy invites a reader to tell the app what they like.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no coming soon, curated or tailored string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** strings.
- **Dependencies:** MKT-6200.
- **Acceptance:**
  - [ ] No coming soon.
  - [ ] No curated or tailored claim.
  - [ ] No interests question.
  - [ ] No like prompt.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
