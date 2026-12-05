# 07.69 Design marketplace: how long a review can be

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page. Everything below is our design unless a Sources line says otherwise. Reviews are MKT-6400s and the review text rules are MKT-6401; this covers length.

### MKT-6900 The length a review may have

- **Parent / sub-features:** child of MKT-6401, children MKT-6900.1 (limit), MKT-6900.2 (count), MKT-6900.3 (limits)
- **What it does:** Sets one limit on review text, so a reader knows where they stand before typing.
- **Rules and edge cases:**
  - 1. A review may hold up to 1000 characters, counted as characters and not bytes or words.
  - 2. The count is shown as the reader types, in the reader's digits, and it states how many are left.
  - 3. Text past the limit is not accepted, and the field stops taking input rather than cutting what was written.
  - 4. Emoji and combining marks count as the characters they are, and the limit never splits one.
  - 5. A test asserts 1000 characters are accepted and 1001 are not.
  - 6. A test asserts the count is shown while typing.
  - 7. A test asserts an emoji is not split.
- **Data:** review text.
- **API and events:** none.
- **UI:** the review form.
- **Repo placement:** item page, publisher view.
- **Dependencies:** MKT-6401.
- **Acceptance:**
  - [ ] 1000 characters.
  - [ ] Count while typing.
  - [ ] Field stops, never cuts.
  - [ ] No split characters.
- **Test plan:** unit (boundaries), integration (form).
- **Sources:** our design.
- **Baseline:** `[ ]` no length rule.
- **Arabic and RTL:** Count uses locale digits; text mirrors.

### MKT-6901 An existing review that is too long

- **Parent / sub-features:** child of MKT-6900, children MKT-6901.1 (kept), MKT-6901.2 (edit), MKT-6901.3 (limits)
- **What it does:** Keeps a review written before the limit from being cut or hidden.
- **Rules and edge cases:**
  - 1. A review longer than the limit that was already published stays as written and is shown in full.
  - 2. Editing it requires cutting it to the limit, and the form states how much to cut.
  - 3. The app never truncates a published review and never adds a read more that hides the rest.
  - 4. No review is removed for length.
  - 5. A test asserts a long review is shown in full.
  - 6. A test asserts editing it asks for the cut.
  - 7. A test asserts nothing is removed for length.
- **Data:** review text.
- **API and events:** none.
- **UI:** the item page and the review form.
- **Repo placement:** item page.
- **Dependencies:** MKT-6900.
- **Acceptance:**
  - [ ] Long review kept whole.
  - [ ] Edit asks for the cut.
  - [ ] No truncation.
  - [ ] Nothing removed.
- **Test plan:** unit (long review), integration (edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for existing text.
- **Arabic and RTL:** Text mirrors; the cut amount uses locale digits.

### MKT-6902 A review that is only a link

- **Parent / sub-features:** child of MKT-6900, children MKT-6902.1 (links), MKT-6902.2 (bare), MKT-6902.3 (limits)
- **What it does:** Keeps the review text from becoming a place to park a link, since a review is about the item.
- **Rules and edge cases:**
  - 1. A link in a review is shown as plain text and is not clickable.
  - 2. A review that is only a link is refused with one line saying a review needs words about the item.
  - 3. The app never fetches, previews or unfurls a link in a review.
  - 4. A review holds no images, and the form offers no image field.
  - 5. A test asserts a link is not clickable.
  - 6. A test asserts a link only review is refused.
  - 7. A test asserts no unfurl request is made.
- **Data:** review text.
- **API and events:** none.
- **UI:** the review form and item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-6900.
- **Acceptance:**
  - [ ] Links not clickable.
  - [ ] Link only refused.
  - [ ] No unfurl.
  - [ ] No images.
- **Test plan:** unit (render), integration (refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for links.
- **Arabic and RTL:** Not applicable.

### MKT-6903 Editing a review after the item changes

- **Parent / sub-features:** child of MKT-6900, children MKT-6903.1 (edit), MKT-6903.2 (version), MKT-6903.3 (limits)
- **What it does:** Keeps a review attached to the version it was written about, since an item changes under it.
- **Rules and edge cases:**
  - 1. A review records the item version it was written on, and the page shows that version with the review.
  - 2. A reader can edit their review at any time, and the edited text replaces the old text.
  - 3. The app never edits, shortens or rewrites a review on its own.
  - 4. A review stays after the item is withdrawn, and it is marked as being for an item no longer available.
  - 5. A test asserts the version is recorded and shown.
  - 6. A test asserts an edit replaces the text.
  - 7. A test asserts the review survives withdrawal.
- **Data:** review text, item version.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-6900.
- **Acceptance:**
  - [ ] Version recorded.
  - [ ] Reader can edit.
  - [ ] Never rewritten by the app.
  - [ ] Survives withdrawal.
- **Test plan:** unit (version link), integration (withdraw then check).
- **Sources:** our design.
- **Baseline:** `[ ]` no version link on a review.
- **Arabic and RTL:** Not applicable.

### MKT-6904 What the length rule does not promise

- **Parent / sub-features:** child of MKT-6900, children MKT-6904.1 (no help), MKT-6904.2 (wording), MKT-6904.3 (limits)
- **What it does:** Keeps the form from grading or improving what a reader wrote.
- **Rules and edge cases:**
  - 1. The form never suggests wording, never offers to rewrite a review and never scores it.
  - 2. The form never asks for more detail, a photo or a rating to go with the text.
  - 3. No copy calls a short review unhelpful or a long one thorough.
  - 4. The help states the limit and that links are not clickable, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no suggestion or score field exists.
  - 7. A test asserts no quality wording string appears.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6900.
- **Acceptance:**
  - [ ] No suggestions.
  - [ ] No scoring.
  - [ ] No quality wording.
  - [ ] Limit stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
