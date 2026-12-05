# 10.37 Bookmarked cards

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the personal keep-list: marking any card to find it again fast, without touching its schedule. Flagging a card as wrong is `29-flagging-a-card-during-review.md` (FLG-001); tags are DKC-009; the browser is `17-card-browser-and-search.md` (CBR-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `tags` and `suspended`; there is no bookmark row, so the rows here are `[ ]` new with a migration placeholder.
- FLG-001 owns the flag, which is a work queue for broken cards; a bookmark is a keep-list for good ones, and the two never share a store, a list or a meaning. This file states the difference wherever confusion is possible.
- DKC-009 owns tags; a bookmark is not a tag: it is one list per member, not a label on the card, and this file states the boundary.

### BKM-001 A bookmark is one tap, per member, and invisible to the schedule

- **Parent / sub-features:** root of 10.37. Children BKM-002 (the list), BKM-003 (the boundaries).
- **What it does:** Any member can bookmark a card from the review screen or the browser; the bookmark is theirs alone, changes nothing about the card, and syncs across their devices.
- **Rules and edge cases:**
  - 1. The action is one tap in the same place in review and in the browser, and it never asks for a reason, because a keep-list with paperwork becomes a second job.
  - 2. The bookmark belongs to the member, not the workspace: two members of a shared deck each keep their own list, and nothing about a card shows how many bookmarks it has.
  - 3. A bookmark writes nothing to `cards`, `revlog` or any scheduling field; the card's due date, state and stats are untouched, and a test asserts the byte-identity.
  - 4. The bookmark syncs per member across devices; on a shared device with two accounts, each account sees its own list.
  - 5. Unbookmarking is the same tap again; there is no confirmation, because the act is trivially reversible.
  - 6. A test bookmarks a card and asserts the card row and `revlog` are untouched.
  - 7. A test bookmarks from two members on one card and asserts two private lists.
  - 8. A test syncs two devices and asserts the list follows the member.
- **Data:** `card_bookmarks(member_id, card_id, marked_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/cards/:id/bookmark`, `DELETE /api/cards/:id/bookmark` (`new`). Events `card.bookmarked`, `card.unbookmarked`.
- **UI:** the bookmark action.
- **Repo placement:** core `packages/core/src/cards/bookmarks.ts` (`new`), tests (`new`).
- **Dependencies:** SES-001, CBR-001.
- **Acceptance:**
  - [ ] One tap, same place, no reason asked.
  - [ ] Per member, invisible to others, no count shown.
  - [ ] No scheduling field is touched.
  - [ ] Sync follows the member.
  - [ ] Unbookmark is the same tap, no confirm.
- **Test plan:** a no-touch test; a privacy test; a sync test; a toggle test.
- **Sources:** `packages/db/src/schema.ts` read for the `cards` fields a bookmark must not touch.
- **Baseline:** `[ ]` no bookmark row exists.
- **Arabic and RTL:** The action is an icon with a translated label.

### BKM-002 The bookmark list is a reading view, sorted by when things were kept

- **Parent / sub-features:** BKM-001. Children BKM-002.1 (the list), BKM-002.2 (finding things).
- **What it does:** The member's bookmarks live in one list, newest first, searchable and filterable by deck, opening straight into the card.
- **Rules and edge cases:**
  - 1. The list shows each bookmarked card's front, its deck and when it was kept, newest first, because a keep-list is usually reached for something recent.
  - 2. The list searches the cards' text and filters by deck, reusing the browser's machinery (CBR-002), so it behaves like the surface the member already knows.
  - 3. Opening a card from the list lands on the card, and from there the member can start a custom session over just the bookmarked set, stated as an option, never a default.
  - 4. A card that is deleted leaves the list with its row removed; a card in a deleted deck leaves the same way, and nothing lingers pointing at nothing.
  - 5. The list's count shows in the browser header only when it is non-zero, per the same no-empty-badge rule as the flagged list (FLG-002).
  - 6. A test keeps cards and asserts the order and the columns.
  - 7. A test searches and filters and asserts the browser machinery's results.
  - 8. A test deletes a card and asserts the row leaves the list.
  - 9. A test empties the list and asserts the badge is gone.
- **Data:** the bookmark rows (BKM-001).
- **API and events:** `GET /api/me/bookmarks` (`new`). No new events.
- **UI:** the bookmark list.
- **Repo placement:** core `packages/core/src/cards/bookmarks.ts` (`new`), tests (`new`).
- **Dependencies:** BKM-001, CBR-002, FLG-002.
- **Acceptance:**
  - [ ] Newest first with front, deck and kept date.
  - [ ] Search and deck filter behave like the browser.
  - [ ] A custom session over the set is an option, not a default.
  - [ ] Deleted cards leave cleanly.
  - [ ] No badge at zero.
- **Test plan:** an ordering test; a search test; a deletion test; a badge test.
- **Sources:** our design.
- **Baseline:** `[ ]` no list exists.
- **Arabic and RTL:** The list mirrors; card fronts keep their own direction.

### BKM-003 A bookmark is not a flag, not a tag, and not a sharing mechanism

- **Parent / sub-features:** BKM-001. Children BKM-003.1 (the distinctions), BKM-003.2 (no sharing).
- **What it does:** The surface states, in the one place it could get confusing, what a bookmark is not: not the broken-card queue, not a label other members see, and not a way to hand cards to someone.
- **Rules and edge cases:**
  - 1. The bookmark action and the flag action (FLG-001) sit apart with different icons and labels, and the flagged list and the bookmark list never mix, because "come back, this is wrong" and "keep this, it is good" must not share a queue.
  - 2. A bookmark never appears on the card for other members and is not a tag (DKC-009): tags are shared deck vocabulary, bookmarks are private memory, and the browser's tag filter never lists a bookmark.
  - 3. There is no way to share a bookmark list: sharing cards is the export or the shared-deck path, and the list screen says so in one line instead of offering a half-share.
  - 4. A bookmark on a card the member loses access to, for example by leaving a shared deck, is removed with the access, and the member is not shown a ghost row.
  - 5. A test asserts the two actions and the two lists never mix.
  - 6. A test asserts the tag filter shows no bookmark.
  - 7. A test loses deck access and asserts the bookmark is gone with no ghost.
- **Data:** none new.
- **API and events:** none beyond BKM-001.
- **UI:** the boundary line on the list screen.
- **Repo placement:** core `packages/core/src/cards/bookmarks.ts` (`new`), tests (`new`).
- **Dependencies:** BKM-001, FLG-001, DKC-009.
- **Acceptance:**
  - [ ] Bookmark and flag never mix.
  - [ ] Bookmarks are invisible to other members and to the tag filter.
  - [ ] No share exists; the screen says why.
  - [ ] Lost access removes the bookmark cleanly.
- **Test plan:** a separation test; a tag-filter test; an access-loss test.
- **Sources:** our design.
- **Baseline:** `[ ]` no boundaries exist.
- **Arabic and RTL:** The boundary line is translated.
