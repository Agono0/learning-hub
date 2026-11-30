# 07.142 Design marketplace: a user's own note on a saved item

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A saved item is MKT-9500 and a publisher's note to readers is MKT-10100. Items are stored through `packages/db/src/repos/online.ts`.

### MKT-14200 A note the user keeps with a saved item

- **Parent / sub-features:** child of MKT-9500, children MKT-14200.1 (the note), MKT-14200.2 (the list), MKT-14200.3 (limits)
- **What it does:** Lets a user write a short note beside a saved item, so they remember why they saved it.
- **Rules and edge cases:**
  - 1. A note the user keeps with a saved item is theirs alone and the app never shows it to the publisher or to another user.
  - 2. The app keeps the note with the saved item and shows it in the saved list beside the item's name.
  - 3. A saved item with no note shows none and the app never shows an empty note line.
  - 4. The app never writes a note for the user and never takes one from the item's description.
  - 5. The user writes one note per saved item and the app never keeps two.
  - 6. The app never shows the note in a search result.
  - 7. The app never shows a line after a note is saved.
- **Data:** saved_items.note (text, nullable, limit 280 characters, proposal), migration 040.
- **API and events:** PATCH `/api/marketplace/saved/:id` with `note`; emits `marketplace.saved.updated`.
- **UI:** the saved list and the item's page; states: note set, no note, note at the limit.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for saved items (path unknown at 37105ab).
- **Dependencies:** MKT-9500, MKT-10100.
- **Acceptance:**
  - [ ] Note private to the user.
  - [ ] Shown beside the item.
  - [ ] Nothing shown when empty.
  - [ ] One note per item.
  - [ ] No line shown.
- **Test plan:** unit (note round trip), handler test (a note is never returned to a publisher), manual script (write a note, open the saved list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no note belongs to a saved item.
- **Arabic and RTL:** The note follows the page's direction and the app never mixes a Latin word's direction into an Arabic note.

### MKT-14201 A note longer than the app allows

- **Parent / sub-features:** child of MKT-14200, children MKT-14201.1 (the limit), MKT-14201.2 (the words), MKT-14201.3 (limits)
- **What it does:** Keeps a note short enough to read in a list and says plainly when the user reaches the end.
- **Rules and edge cases:**
  - 1. A note longer than the app's own limit is cut at the limit and the app says in one line that it stopped.
  - 2. The app never counts characters on screen while the user types.
  - 3. The app never wraps a note onto a third line in the saved list and shows the first two with the rest left out.
  - 4. The app never shortens a note in the item's own page where the user can read it whole.
  - 5. A user who shortens the note sees the cut go and the app never keeps the old text.
  - 6. The app never trims spaces the user typed at the ends.
  - 7. The app never shows a line about a long note beyond the limit line.
- **Data:** saved_items.note capped at the limit.
- **API and events:** PATCH rejects text past the limit with a plain error.
- **UI:** the saved list; states: within the limit, at the limit, two lines shown.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, strings.
- **Dependencies:** MKT-14200.
- **Acceptance:**
  - [ ] Cut at the limit.
  - [ ] One line at the limit.
  - [ ] Two lines in the list.
  - [ ] Whole note on the item page.
  - [ ] Spaces kept.
- **Test plan:** unit (limit cut), copy review, manual script (write a long note).
- **Sources:** our design.
- **Baseline:** `[ ]` no note exists for a saved item at commit 37105ab.
- **Arabic and RTL:** The limit line is translated and its number uses Arabic numerals under the numbers research file.

### MKT-14202 A note and a search of the saved list

- **Parent / sub-features:** child of MKT-14200, children MKT-14202.1 (the find), MKT-14202.2 (the words), MKT-14202.3 (limits)
- **What it does:** Lets a user find a saved item by what they wrote in their own note.
- **Rules and edge cases:**
  - 1. A search of the saved list matches words in a user's own note and the app never matches a publisher's description instead.
  - 2. The app shows the item once when both its name and its note match and the app never shows it twice.
  - 3. The app never matches a note of another user and never searches notes across accounts.
  - 4. The app never sends a note to a service to match it and does the search on the device.
  - 5. The app never shows a match from a note in the marketplace's own search, on the rule in MKT-9400.
  - 6. The app never shows a line about a note matching.
  - 7. A search that matches no note shows the plain no results page, on the rule in MKT-7900.
- **Data:** saved_items.note read for the search.
- **API and events:** none; the match runs on the device.
- **UI:** the saved list; states: note match, no match, name and note match.
- **Repo placement:** core marketplace module, web page for saved items (path unknown).
- **Dependencies:** MKT-14200, MKT-9400, MKT-7900.
- **Acceptance:**
  - [ ] Notes matched.
  - [ ] One row per item.
  - [ ] Only the user's own notes.
  - [ ] Nothing sent.
  - [ ] No line shown.
- **Test plan:** unit (note match), manual script (write a note, search for a word in it).
- **Sources:** our design.
- **Baseline:** `[ ]` no note exists for a saved item at commit 37105ab.
- **Arabic and RTL:** A search matches Arabic letters as typed and the app never folds a letter the user did not type.

### MKT-14203 A note on two devices

- **Parent / sub-features:** child of MKT-14200, children MKT-14203.1 (the note), MKT-14203.2 (a conflict), MKT-14203.3 (limits)
- **What it does:** Keeps one note whole when the user writes on a phone and a computer.
- **Rules and edge cases:**
  - 1. A note written on one device shows on the other and the app never keeps a note on one device alone.
  - 2. A note written while offline is sent when the device is back online.
  - 3. A note changed on two devices keeps the last write and the app never joins the two texts.
  - 4. The app never shows a conflict screen and never asks the user to pick a version.
  - 5. The app never loses a note when a device is replaced.
  - 6. The app never shows a line about another device.
  - 7. The app never keeps two notes for one saved item after a merge.
- **Data:** saved_items.note with saved_items.updated_at for the last write.
- **API and events:** PATCH `/api/marketplace/saved/:id`; the last write wins.
- **UI:** the saved list; states: merged, waiting to send.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14200, MKT-14201.
- **Acceptance:**
  - [ ] Same note on both devices.
  - [ ] Offline note sent later.
  - [ ] Last write wins.
  - [ ] No conflict screen.
  - [ ] One note per item.
- **Test plan:** unit (last write wins), manual script (write on two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no note exists for a saved item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14204 What a note never does

- **Parent / sub-features:** child of MKT-14200, children MKT-14204.1 (no share), MKT-14204.2 (no report), MKT-14204.3 (limits)
- **What it does:** Keeps a user's note private and keeps it out of anything the publisher or the app can use.
- **Rules and edge cases:**
  - 1. The app never shows a note to a publisher and never shows it to another user.
  - 2. The app never sends a note to a service, including the model features.
  - 3. The app never counts notes and never reports one.
  - 4. The app never puts a note into a page, a printout or an export of a page.
  - 5. The app never keeps a note after the user removes the saved item.
  - 6. The app never suggests words for a note and never finishes one for the user.
  - 7. The help states in one sentence that a note stays with the user who wrote it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14200.
- **Acceptance:**
  - [ ] Never shown to others.
  - [ ] Nothing sent.
  - [ ] Nothing counted.
  - [ ] Not in a page or export.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a note, manual script (remove a saved item with a note).
- **Sources:** our design.
- **Baseline:** `[ ]` no note exists for a saved item at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
