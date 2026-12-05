# 07.37 Design marketplace: browsing and categories for users

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and `packages/core/src/plugin.ts`. Everything below is our design unless a Sources line says otherwise. The publisher side of categories is MKT-2600; this is the reader side.

### MKT-3600 The marketplace front page

- **Parent / sub-features:** child of MKT-200, children MKT-3600.1 (sections), MKT-3600.2 (no ranking for sale), MKT-3600.3 (limits)
- **What it does:** Shows a small number of sections that a user can understand at a glance, with no carousel and nothing that moves on its own.
- **Rules and edge cases:**
  - 1. The front page has four sections: recently added, categories, installed items and a search field.
  - 2. Recently added is ordered by submission approval date, newest first, with no editorial picks.
  - 3. Categories are a fixed list of eight, shown as text links, not tiles with artwork.
  - 4. Installed items appear first for a signed in user, so updating is one click.
  - 5. Nothing on the front page auto plays, rotates or animates.
  - 6. The page states in one line that order is by date and that position is not sold (MKT-3301 rule 2).
  - 7. A test asserts the recently added list order matches approval dates.
- **Data:** section content lists.
- **API and events:** none.
- **UI:** a four section front page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-200, MKT-2600.
- **Acceptance:**
  - [ ] Four sections.
  - [ ] Date order only.
  - [ ] Eight fixed categories.
  - [ ] Nothing auto plays.
- **Test plan:** unit (order test), visual check of the front page.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace front page.
- **Arabic and RTL:** The page is mirrored; category names are translated.

### MKT-3601 Browsing one category

- **Parent / sub-features:** child of MKT-3600, children MKT-3601.1 (list), MKT-3601.2 (sort), MKT-3601.3 (limits)
- **What it does:** Lists the items in a category with a small, honest set of sort options and no infinite scroll.
- **Rules and edge cases:**
  - 1. A category lists items with name, one line description, kind and size, in rows not cards.
  - 2. Sort options are three: newest, name and size. There is no popularity sort, because there is no popularity signal kept.
  - 3. The list is paged at 30 items with an explicit next page, never infinite scroll.
  - 4. A category with no items shows an empty line and the categories link, not a suggestion carousel.
  - 5. Every row is reachable by keyboard and the row's action is install or open, depending on whether it is installed.
  - 6. The list states the total count for the category and the current page.
  - 7. A test asserts the list order matches the chosen sort for a known fixture.
- **Data:** category item lists.
- **API and events:** none.
- **UI:** a paged row list with three sorts.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3600.
- **Acceptance:**
  - [ ] Rows with four facts.
  - [ ] Three sorts, no popularity.
  - [ ] 30 per page, no infinite scroll.
  - [ ] Empty category handled.
- **Test plan:** unit (sort fixtures), keyboard pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no category browsing.
- **Arabic and RTL:** Rows mirror; names keep their own language.

### MKT-3602 Finding an item by name

- **Parent / sub-features:** child of MKT-3600, children MKT-3602.1 (search), MKT-3602.2 (results), MKT-3602.3 (limits)
- **What it does:** Searches item names and descriptions with plain substring matching, and says so rather than implying more.
- **Rules and edge cases:**
  - 1. Search matches the item name and its one line description, case and diacritic insensitive.
  - 2. Arabic search matches without diacritics and with the common letter variants normalised (alef forms, yeh forms, teh marbuta).
  - 3. Results show the matched text in context, so a user sees why a result appeared.
  - 4. Results are ordered by name, not by a relevance score, since there is no score.
  - 5. A search with no results shows the categories link and the exact words searched.
  - 6. Search covers installed and available items, and marks installed ones.
  - 7. A test asserts the Arabic normalisation matches the expected pairs.
- **Data:** search index over names and descriptions.
- **API and events:** none.
- **UI:** a search field with results.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-3600.
- **Acceptance:**
  - [ ] Name and description searched.
  - [ ] Arabic normalisation applied.
  - [ ] Matched text shown.
  - [ ] Name order, no score.
- **Test plan:** unit (normalisation table), integration (no results state).
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace search.
- **Arabic and RTL:** Search accepts Arabic and Latin input; results mirror.

### MKT-3603 The item page for a user

- **Parent / sub-features:** child of MKT-3600, children MKT-3603.1 (contents), MKT-3603.2 (author), MKT-3603.3 (limits)
- **What it does:** Puts everything a user needs to decide on one page, in a fixed order, without promotional sections.
- **Rules and edge cases:**
  - 1. The order is: name and kind, one line description, what it reads, size and version, author display name, install or open action, help section.
  - 2. The author appears as a display name only, with no contact route (MKT-3500 rule 3).
  - 3. The page shows the item's declared data kinds using the same words as the install sheet (MKT-3000).
  - 4. There is no reviews section, no rating and no install count (MKT-2800 and MKT-2900 hold those limits).
  - 5. The page never shows a promotional banner or a link to another item, except the three alternatives on a withdrawn item (MKT-3502).
  - 6. Every fact on the page comes from the item's submission, not from marketing copy added later.
  - 7. A test asserts the page has no rating, review or install count field.
- **Data:** item record.
- **API and events:** none.
- **UI:** a fixed order item page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3600, MKT-3000.
- **Acceptance:**
  - [ ] Seven parts in order.
  - [ ] Author name only.
  - [ ] Data kinds stated.
  - [ ] No rating, review or install count.
- **Test plan:** unit (page field set), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no item page.
- **Arabic and RTL:** The page mirrors; the order stays the same logically.

### MKT-3604 What a user sees about an item's author

- **Parent / sub-features:** child of MKT-3600, children MKT-3604.1 (profile), MKT-3604.2 (contact), MKT-3604.3 (limits)
- **What it does:** Shows the least a user needs about who made an item, and nothing that invites contact.
- **Rules and edge cases:**
  - 1. An author profile shows a display name, the item count and the date they first published.
  - 2. It shows no email address, no website, no social handle and no message button.
  - 3. It shows no location, no language and no personal description.
  - 4. The profile lists the author's available items in name order.
  - 5. A withdrawn item stays listed on the profile marked as withdrawn, so a user can see the history without a gap.
  - 6. The profile states that contact goes through the item help route (MKT-3500).
  - 7. A test asserts the profile payload contains no contact field.
- **Data:** author display record.
- **API and events:** none.
- **UI:** an author profile page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3603, MKT-2900.
- **Acceptance:**
  - [ ] Three facts only.
  - [ ] No contact route.
  - [ ] No location or personal description.
  - [ ] Withdrawn items still listed.
- **Test plan:** unit (payload field check), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no author profiles.
- **Arabic and RTL:** Display names keep their own script; the page mirrors.

### MKT-3605 What browsing does not do

- **Parent / sub-features:** child of MKT-3600, children MKT-3605.1 (no personalisation), MKT-3605.2 (no ads), MKT-3605.3 (limits)
- **What it does:** States that the marketplace does not personalise, advertise or track browsing, so a user knows what the list is.
- **Rules and edge cases:**
  - 1. No section is personalised by the user's history, installs or activity.
  - 2. No advertising, sponsored slot or promoted item exists anywhere.
  - 3. Browsing is not stored as a profile, and only the current search text is kept for the session.
  - 4. No copy calls a list curated, tailored, recommended for you or picked for you.
  - 5. The front page states in one line that lists are by date and category only.
  - 6. No cookie or identifier is set for browsing purposes.
  - 7. A test asserts no personalisation field is read when rendering any marketplace list.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line on the front page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-3600.
- **Acceptance:**
  - [ ] No personalisation.
  - [ ] No ads or sponsored slots.
  - [ ] No browsing profile.
  - [ ] No curated wording.
- **Test plan:** unit (no personalisation read), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
