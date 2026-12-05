# 19.11 Notes and knowledge capture while studying

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-130..197 and LMS-021. Grounded in `packages/core/src/study-session/model.ts` (`maxCards` 100, `maxTagLength` 60, `maxTags` 10) and the card and deck tables in `packages/db/src/schema.ts`. Notes are the user's own text attached to their own study material; they are never shared by default and never enter a search index the user did not ask for.

### PLN-200 A note on a card, written during a session

- **Parent / sub-features:** PLN-130. Children PLN-201 (note list).
- **What it does:** A user can write a note on a card without leaving the session, and the note is attached to the card so it appears next time the card does.
- **Rules and edge cases:**
  - 1. The note action is available on the card screen and opens a text field of up to 2000 characters (`proposal`).
  - 2. Writing a note does not grade the card and does not change its schedule.
  - 3. The note is saved on blur and on session end, so a session that ends abruptly keeps what was typed.
  - 4. A note is per user and per card, so two users studying a shared deck keep separate notes.
  - 5. The note is shown under the answer next time, collapsed by default, and the user can collapse it permanently per card.
  - 6. A note can be edited and deleted at any time, and deletion is immediate with no trash.
  - 7. A card with a note is marked with a small indicator in the session and in the deck list.
  - 8. Notes are plain text, not markdown, in the first version, and the field says so.
- **Data:** `card_notes` (`new`): id, user_id, card_id, body, collapsed, created_at, updated_at.
- **API and events:** `POST /api/cards/:id/note`, `PATCH /api/notes/:id`, `DELETE /api/notes/:id`. Events: none.
- **UI:** note field in the session card and a note indicator in lists.
- **Repo placement:** `packages/core/src/notes/card-notes.ts` (`new`).
- **Dependencies:** PLN-130, LMS-021, SOC-605.
- **Acceptance:**
  - [ ] A note never changes a card's schedule.
  - [ ] A note is saved on blur and on session end.
  - [ ] Notes are per user, not per shared deck.
  - [ ] A note is plain text and the field says so.
- **Test plan:** unit tests for the save points; a test that no schedule field changes; a test that two users on one deck keep separate notes.
- **Sources:** our design; the card and deck tables are read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no notes exist.
- **Arabic and RTL:** The note field follows its own direction and accepts Arabic; the collapsed line reads right to left; the indicator is a label, not a colour only.

### PLN-201 Finding a note later

- **Parent / sub-features:** PLN-200. Children PLN-202 (tags).
- **What it does:** A user can search their own notes by text, card, deck and date, and the result opens the card with the note in place.
- **Rules and edge cases:**
  - 1. Search covers the user's own notes only, and the query is scoped by user id on the server.
  - 2. Filters are: deck, card text match, and a date range, and all three can be combined.
  - 3. Results show the note, the card front, the deck and the date, and open the card with the note expanded.
  - 4. The search matches Arabic without requiring diacritics, matching the rule in REL-901.
  - 5. An empty result says no notes matched and offers to clear the filters, rather than showing an empty list.
  - 6. The list is capped at 50 rows with a count of the rest, and the cap is stated.
  - 7. Notes are not indexed for other users and never appear in community or course search.
  - 8. A deleted card's notes are deleted with it, and the note list does not show a note for a card that no longer exists.
- **Data:** none new; an index over `card_notes` scoped to the user.
- **API and events:** `GET /api/notes?q=&deckId=&from=&to=`. Events: none.
- **UI:** notes list page.
- **Repo placement:** `packages/core/src/notes/search.ts` (`new`).
- **Dependencies:** PLN-200, REL-901, SOC-605.
- **Acceptance:**
  - [ ] Search is scoped to the user on the server.
  - [ ] Arabic matching ignores diacritics.
  - [ ] The result opens the card with the note expanded.
  - [ ] A deleted card's notes are gone.
- **Test plan:** a scope test across two users; an Arabic diacritics fixture; a test that a deleted card removes its notes; a test at the row cap.
- **Sources:** our design; the Arabic matching rule restates REL-901.
- **Baseline:** `[ ]` no note search exists.
- **Arabic and RTL:** The list reads right to left; card fronts keep their own direction; dates use locale digits.

### PLN-202 Tags on notes and cards

- **Parent / sub-features:** PLN-201. Children PLN-203.
- **What it does:** A user can tag notes and cards with their own short tags, capped, so a topic can be found without a full text search.
- **Rules and edge cases:**
  - 1. Tags are at most 10 per item and 60 characters each, matching the study session limits in `packages/core/src/study-session/model.ts`.
  - 2. Tags are per user and case folded for matching but stored as typed.
  - 3. A tag list offers the user's existing tags first, so the same topic does not become three spellings.
  - 4. Filtering by a tag combines with the filters in PLN-201.
  - 5. Renaming a tag renames it on every item that carries it, in one action, with the count shown first.
  - 6. Deleting a tag removes it from items and leaves the items.
  - 7. Tags are never visible to a buddy, a group, a league or a teacher, matching SOC-1008.
  - 8. A tag that is only whitespace is refused with the reason, and a tag is trimmed before storing.
- **Data:** `tags` (`new`): user_id, tag; `tag_links` (`new`): tag_id, item_kind, item_id.
- **API and events:** `POST /api/tags`, `PATCH /api/tags/:id`, `DELETE /api/tags/:id`. Events: none.
- **UI:** tag editor on notes and cards, and a tag filter in the notes list.
- **Repo placement:** `packages/core/src/notes/tags.ts` (`new`).
- **Dependencies:** PLN-200, PLN-201, SOC-605.
- **Acceptance:**
  - [ ] The 10 tag and 60 character limits are enforced.
  - [ ] Renaming updates every item with the count shown first.
  - [ ] Deleting a tag leaves the items.
  - [ ] Tags are invisible to a buddy, a group and a teacher.
- **Test plan:** unit tests for the limits, the rename and the delete; an access test that a buddy payload carries no tags.
- **Sources:** the limits are read from `packages/core/src/study-session/model.ts`; the visibility rule restates SOC-1008.
- **Baseline:** `[ ]` no tags exist.
- **Arabic and RTL:** Tags in Arabic keep direction; the editor reads right to left; the tag list shows each tag as a chip with its label.

### PLN-203 Turning a note into a card

- **Parent / sub-features:** PLN-202. Children PLN-204 (note export).
- **What it does:** A user can turn a note into a new card in one action, with the note as the answer and a prompt the user types, so a captured thought becomes study material.
- **Rules and edge cases:**
  - 1. The action opens a prefilled card editor with the note as the back and an empty front, and nothing is saved until the user saves.
  - 2. The new card is created in the deck the user chooses, defaulting to the deck the note's card belongs to.
  - 3. The note stays where it was; the action copies, it does not move.
  - 4. The new card carries a tag list copied from the note's tags, and the user can change it before saving.
  - 5. The card counts against the deck's card limits exactly like a hand written card.
  - 6. Creating from a note on a shared deck's card puts the new card in the user's own deck, never in the shared one.
  - 7. The action is not offered for a note on a card the user cannot edit.
  - 8. The link between the note and the created card is kept so the note can show what it became, and deleting the card does not delete the note.
- **Data:** `note_cards` (`new`): note_id, card_id, created_at.
- **API and events:** `POST /api/notes/:id/to-card`. Events: `note.card_created` (`new`).
- **UI:** action on the note and the prefilled card editor.
- **Repo placement:** `packages/core/src/notes/to-card.ts` (`new`).
- **Dependencies:** PLN-200, PLN-202, LMS-021.
- **Acceptance:**
  - [ ] Nothing is saved until the user saves the card.
  - [ ] The note is copied, not moved.
  - [ ] A new card from a shared deck card lands in the user's own deck.
  - [ ] Deleting the card leaves the note.
- **Test plan:** unit tests for the copy semantics and the deck rule; a test that the deck limit applies; a test that the note survives a card delete.
- **Sources:** our design; the deck limits restate LMS-021.
- **Baseline:** `[ ]` no such action exists.
- **Arabic and RTL:** The editor reads right to left; the note text lands in the back field with its own direction.

### PLN-204 Exporting notes

- **Parent / sub-features:** PLN-203, PLN-173. Children PLN-205.
- **What it does:** A user can export their notes as a plain text or CSV file, with the card each note belongs to, and the file says what it leaves out.
- **Rules and edge cases:**
  - 1. The formats are markdown and CSV, and each note carries its card front, deck and date.
  - 2. The export is scoped to the user and one deck or all decks, chosen on the screen.
  - 3. Values starting with a formula character are prefixed in CSV, matching PLN-173.
  - 4. Notes are exported as plain text with their direction preserved where the format allows.
  - 5. The export leaves out card answers, other users' content and anything deleted.
  - 6. The file is capped at 50000 notes (`proposal`) and a larger range is refused with the cap named.
  - 7. The export is a download by the user and is never emailed.
  - 8. The screen states the counts it will export before the download starts.
- **Data:** none new.
- **API and events:** `POST /api/notes/export`. Events: `notes.exported` (`new`).
- **UI:** export action on the notes list.
- **Repo placement:** `packages/core/src/notes/export.ts` (`new`).
- **Dependencies:** PLN-201, PLN-173, SOC-605.
- **Acceptance:**
  - [ ] Both formats carry the card front, deck and date.
  - [ ] The formula prefix rule is applied in CSV.
  - [ ] The cap is enforced and named.
  - [ ] The counts are shown before the download.
- **Test plan:** a fixture export in both formats compared against expected content; a formula leading note test; a test at the cap.
- **Sources:** our design; the escaping and cap rules restate PLN-173.
- **Baseline:** `[ ]` no note export exists.
- **Arabic and RTL:** Markdown keeps the note's direction; CSV is UTF-8 with a byte order mark so Arabic opens correctly.

### PLN-205 Notes during a review, and what a note does to recall

- **Parent / sub-features:** PLN-204, PLN-193. Children PLN-206.
- **What it does:** A note can be shown before or after the answer, and the app states that showing it before changes what the review measures.
- **Rules and edge cases:**
  - 1. Each card with a note has a setting: show the note before the answer, after the answer, or only when opened.
  - 2. The default is after the answer, and the screen says why in one line.
  - 3. A review where the note was open before the answer is recorded with a flag, so the recall figures in PLN-193 can exclude it.
  - 4. The recall screen states that flagged reviews are excluded and how many were excluded.
  - 5. The flag never changes the card's schedule; the scheduler grades what the user answered.
  - 6. A user can turn off the flag recording, and the screen says that turning it off makes the recall figures less meaningful.
  - 7. The flag is per review, not per card, so one open note does not mark the card.
  - 8. Nothing about notes is included in a teacher report or a league figure.
- **Data:** a `note_open` boolean on the review record (`new` column).
- **API and events:** none new.
- **UI:** note placement setting on the card and the exclusion line on the recall screen.
- **Repo placement:** `packages/core/src/notes/recall-flag.ts` (`new`).
- **Dependencies:** PLN-200, PLN-193, LMS-021.
- **Acceptance:**
  - [ ] The default is after the answer and the reason is stated.
  - [ ] A note open before the answer flags the review.
  - [ ] Flagged reviews are excluded from recall figures with a count.
  - [ ] The flag never changes a card's schedule.
- **Test plan:** unit tests for the three placements and the flag; a test that the schedule is unchanged; a test that the exclusion count matches the flagged rows.
- **Sources:** our design; the recall honesty rule restates PLN-193.
- **Baseline:** `[ ]` no note placement setting exists.
- **Arabic and RTL:** The setting reads right to left; the note follows its own direction; the exclusion count uses locale digits.

### PLN-206 A note nobody else can read

- **Parent / sub-features:** PLN-205, SOC-605. Children PLN-207.
- **What it does:** Notes are private by default and cannot be shared by a link, and the one place they can appear is a peer check the user chooses to send.
- **Rules and edge cases:**
  - 1. A note has no share link and no public page, and there is no export other than the user's own download.
  - 2. The only path out of a note is the peer check in SOC-1002, where the user copies text deliberately and the note itself is not attached.
  - 3. A note is never included in a shared deck or a community item, even when the card it is on is shared.
  - 4. A note is included in the account export in REL-606, because it is the user's own content, and that screen says so.
  - 5. A note is deleted with the account under REL-604 and with the card when the card is deleted.
  - 6. Support cannot read a note even under an access grant, matching the card text rule in REL-508.
  - 7. A note never appears in search results for anyone but its owner, including course and community search.
  - 8. The privacy screen states all of the above in one short list, and a test asserts the note sharing API surface is empty.
- **Data:** none new.
- **API and events:** none; the absence of a share endpoint is the requirement.
- **UI:** the privacy list on the note screen.
- **Repo placement:** `packages/core/src/notes/privacy.ts` (`new`) with a test asserting no share route is registered.
- **Dependencies:** PLN-200, SOC-605, REL-508, REL-606.
- **Acceptance:**
  - [ ] No share route exists for a note, enforced by a test.
  - [ ] A shared deck carries no notes.
  - [ ] A note appears in the account export and in nothing else.
  - [ ] A support view never returns a note.
- **Test plan:** a route table test asserting no note share endpoint; a test that a shared deck payload has no notes; a support view test with a grant asserting no note body.
- **Sources:** our design; the support rule restates REL-508 and the export rule restates REL-606.
- **Baseline:** `[ ]` no notes exist, so the guarantee is `[ ]` until they do.
- **Arabic and RTL:** The privacy list reads right to left and is written in the UI language.

### PLN-207 What happens to notes when the deck goes away

- **Parent / sub-features:** PLN-206, PLN-184. Children none.
- **What it does:** Deleting a deck or leaving a course does not silently destroy notes; the user is told what will be deleted and can export first.
- **Rules and edge cases:**
  - 1. Deleting a deck shows the note count it will delete and offers the export in PLN-204 before the confirm.
  - 2. A note on a card in a deck the user leaves is kept read only for 90 days (`proposal`) and then deleted with a notice.
  - 3. A note whose card was deleted with the deck is deleted with the deck, and the confirm states the count.
  - 4. A note on a shared deck's card stays with the user when they stop using the shared deck, because it was always theirs.
  - 5. A restored deck from a backup does not resurrect notes that were deleted, because the notes are the user's content and not part of the deck.
  - 6. The deletion is recorded with a count and no content, matching the audit style in REL-101.
  - 7. A user can cancel the deck deletion within the confirm screen before it runs, and nothing is deleted until it runs.
  - 8. The notes list has a filter for notes whose card no longer exists, so an orphan is visible rather than hidden.
- **Data:** none new.
- **API and events:** `DELETE /api/decks/:id` gains a notes count in its preview. Events: `notes.deleted_with_deck` (`new`).
- **UI:** deck delete confirm with the note count and the export link.
- **Repo placement:** `packages/core/src/notes/lifecycle.ts` (`new`).
- **Dependencies:** PLN-200, PLN-204, REL-601.
- **Acceptance:**
  - [ ] The delete confirm shows the note count and offers export first.
  - [ ] A note on a shared deck card stays with the user.
  - [ ] An orphan note is visible in the notes list.
  - [ ] The deletion is recorded with a count and no content.
- **Test plan:** unit tests for each delete path; a test that a shared deck leave keeps notes; a test that the audit row has no body.
- **Sources:** our design; the audit rule restates REL-101.
- **Baseline:** `[ ]` no notes exist, so the lifecycle is `[ ]`.
- **Arabic and RTL:** The confirm reads right to left; counts use locale digits; the orphan filter label is translated.
