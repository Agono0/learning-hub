# 07.73 Design marketplace: how long an item description can be

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the publish form. Everything below is our design unless a Sources line says otherwise. The publish form is MKT-3400s and the item page is MKT-3500; this covers the description field.

### MKT-7300 The length a description may have

- **Parent / sub-features:** child of MKT-3405, children MKT-7300.1 (limit), MKT-7300.2 (count), MKT-7300.3 (limits)
- **What it does:** Sets one limit on the description so a publisher knows where they stand, and the page stays readable.
- **Rules and edge cases:**
  - 1. A description may hold up to 4000 characters, counted as characters.
  - 2. The form shows the count as the publisher types, in the publisher's digits.
  - 3. Text past the limit is not accepted, and the field stops taking input rather than cutting the text.
  - 4. The description is plain text with paragraphs, and the form offers no rich text and no embedded content.
  - 5. A test asserts 4000 characters are accepted and 4001 are not.
  - 6. A test asserts the count is shown.
  - 7. A test asserts the field holds plain text only.
- **Data:** item description.
- **API and events:** none.
- **UI:** the publish form.
- **Repo placement:** publish, item page.
- **Dependencies:** MKT-3405.
- **Acceptance:**
  - [ ] 4000 characters.
  - [ ] Count shown.
  - [ ] Field stops, never cuts.
  - [ ] Plain text.
- **Test plan:** unit (boundary), integration (form).
- **Sources:** our design.
- **Baseline:** `[ ]` no description limit.
- **Arabic and RTL:** Count uses locale digits; text mirrors.

### MKT-7301 How the description is shown

- **Parent / sub-features:** child of MKT-7300, children MKT-7301.1 (paragraphs), MKT-7301.2 (no truncation), MKT-7301.3 (limits)
- **What it does:** Keeps the description readable on the page without hiding half of it.
- **Rules and edge cases:**
  - 1. Paragraphs break where the publisher put a blank line, and line breaks inside a paragraph are kept.
  - 2. The full description is shown, and the app never adds a read more that hides the rest.
  - 3. A long word wraps and never scrolls the page sideways.
  - 4. The description mirrors in a right to left layout and keeps its paragraph order.
  - 5. A test asserts paragraphs and line breaks survive.
  - 6. A test asserts nothing is truncated.
  - 7. A test asserts no sideways scroll.
- **Data:** item description.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-7300.
- **Acceptance:**
  - [ ] Paragraphs kept.
  - [ ] Nothing hidden.
  - [ ] No sideways scroll.
  - [ ] Mirrors correctly.
- **Test plan:** unit (render), visual check in both directions.
- **Sources:** our design.
- **Baseline:** `[ ]` render rules unstated.
- **Arabic and RTL:** Text mirrors; the layout follows.

### MKT-7302 Links and contact details in a description

- **Parent / sub-features:** child of MKT-7300, children MKT-7302.1 (links), MKT-7302.2 (contact), MKT-7302.3 (limits)
- **What it does:** Keeps the description from becoming a way to route a reader off the marketplace or to a stranger.
- **Rules and edge cases:**
  - 1. A link in a description is shown as plain text and is not clickable.
  - 2. An email address, a phone number or a messaging handle is shown as plain text and is not clickable.
  - 3. The app never fetches, previews or unfurls a link in a description.
  - 4. The page never offers to contact the publisher outside the marketplace.
  - 5. A test asserts no link is clickable.
  - 6. A test asserts a phone number is not a call link.
  - 7. A test asserts no unfurl request is made.
- **Data:** item description.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-7300.
- **Acceptance:**
  - [ ] Links plain.
  - [ ] Contacts plain.
  - [ ] No unfurl.
  - [ ] No outside contact route.
- **Test plan:** unit (render), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for links.
- **Arabic and RTL:** Not applicable.

### MKT-7303 Editing a description after publishing

- **Parent / sub-features:** child of MKT-7300, children MKT-7303.1 (edit), MKT-7303.2 (version), MKT-7303.3 (limits)
- **What it does:** Keeps a description change visible to readers who already have the item.
- **Rules and edge cases:**
  - 1. A publisher can edit the description at any time and the page shows the new text at once.
  - 2. A description edit raises the item's version and states the new version with the change time.
  - 3. The app never edits, shortens or rewrites a description on its own.
  - 4. A description edit never changes the item's identifier, its installs or its reviews.
  - 5. A test asserts the new text appears at once.
  - 6. A test asserts the version is raised.
  - 7. A test asserts installs and reviews are untouched.
- **Data:** item description, version.
- **API and events:** none.
- **UI:** the publish form and item page.
- **Repo placement:** publish, item page.
- **Dependencies:** MKT-7300.
- **Acceptance:**
  - [ ] Edit shows at once.
  - [ ] Version raised.
  - [ ] Never rewritten by the app.
  - [ ] Installs and reviews untouched.
- **Test plan:** unit (version), integration (edit).
- **Sources:** our design.
- **Baseline:** `[ ]` edit rules unstated.
- **Arabic and RTL:** Not applicable.

### MKT-7304 What the description does not promise

- **Parent / sub-features:** child of MKT-7300, children MKT-7304.1 (no check), MKT-7304.2 (wording), MKT-7304.3 (limits)
- **What it does:** Keeps the marketplace from vouching for what a publisher wrote.
- **Rules and edge cases:**
  - 1. No copy says a description is reviewed, checked, verified or approved.
  - 2. No copy marks an item as official, endorsed or recommended.
  - 3. The app never rewrites, summarises or translates a description.
  - 4. The help states the length limit and that text is shown as written, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no review claim string exists.
  - 7. A test asserts no rewrite path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7300.
- **Acceptance:**
  - [ ] No check claim.
  - [ ] No endorsement mark.
  - [ ] No rewrite.
  - [ ] Limit stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
