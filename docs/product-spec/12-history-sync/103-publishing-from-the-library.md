# 12.103 Publishing from the library

**Status:** reachable - `packages/db/src/repos/share-channel-publish.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-publish.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-publish.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1090 Publishing a deck from the library

- **Parent / sub-features:** parent HIS-1080, children HIS-1090.1 to HIS-1090.2
- **What it does:** States what a deck publish takes.
- **Rules and edge cases:**
  1. Every card of the deck is read.
  2. Only basic and cloze cards are transportable.
  3. Others are listed in a skipped list with the card id and a reason.
  4. No transportable card gives ok false with deck has no transportable cards (basic or cloze).
  5. The channel is created at version 1.
  6. A test asserts the skipped list.
- **Data:** cards.
- **API and events:** publishDeckAsChannel.
- **UI:** manifest, skipped.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`
- **Dependencies:** HIS-1080
- **Acceptance:**
  - [ ] Basic and cloze.
  - [ ] Skips listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function does this; the mapping was not read.
- **Arabic and RTL:** None.

### HIS-1091 Publishing a course

- **Parent / sub-features:** parent HIS-1090, children HIS-1091.1 to HIS-1091.2
- **What it does:** States the course publish.
- **Rules and edge cases:**
  1. The course is exported as a curriculum spec.
  2. A missing course returns course and its id, not found.
  3. All lessons of all modules become items.
  4. No lessons returns course has no lessons.
  5. The title and description come from the course, not from the caller.
  6. A test asserts the two errors.
- **Data:** course.
- **API and events:** publishCourseAsChannel.
- **UI:** manifest.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`
- **Dependencies:** HIS-1090
- **Acceptance:**
  - [ ] From export.
  - [ ] Two errors.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function does this.
- **Arabic and RTL:** Titles may be Arabic.

### HIS-1092 Deck update change summary

- **Parent / sub-features:** parent HIS-1090, children HIS-1092.1 to HIS-1092.2
- **What it does:** States what the creator sees before subscribers do.
- **Rules and edge cases:**
  1. An update re-reads the deck and compares it with the latest version.
  2. The summary lists added, removed and changed item ids.
  3. The next version is published with the given changelog.
  4. An update with no transportable cards is refused.
  5. The summary is returned only; it is not stored with the version.
  6. A test asserts the three lists.
- **Data:** manifest.
- **API and events:** publishDeckUpdateFromLibrary.
- **UI:** summary.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`
- **Dependencies:** HIS-1090
- **Acceptance:**
  - [ ] Three lists.
  - [ ] Not stored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function builds changeSummary.
- **Arabic and RTL:** None.

### HIS-1093 An update never checks the channel owner

- **Parent / sub-features:** parent HIS-1092, children HIS-1093.1 to HIS-1093.2
- **What it does:** States that the update takes the manifest from the caller.
- **Rules and edge cases:**
  1. The update takes the manifest as input, not from the hosted store.
  2. The result is a new manifest returned to the caller.
  3. Nothing is saved or hosted by this call.
  4. The creator must host or share the new manifest (see COL-1693).
  5. A call with an old manifest forks the history (proposal: version check).
  6. A test documents the fork.
- **Data:** none.
- **API and events:** publishDeckUpdateFromLibrary.
- **UI:** manifest.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`
- **Dependencies:** HIS-1090
- **Acceptance:**
  - [ ] Caller manifest.
  - [ ] No save.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the function saves nothing.
- **Arabic and RTL:** None.

### HIS-1094 Skipped cards on a publish

- **Parent / sub-features:** parent HIS-1090, children HIS-1094.1 to HIS-1094.2
- **What it does:** States the skipped list.
- **Rules and edge cases:**
  1. The skipped list holds the card id and a reason per skipped card.
  2. It is returned with ok true when other cards were published.
  3. It is not stored.
  4. The creator sees it only in the result.
  5. A stored skip note is proposed.
  6. A test asserts that ok is true with skips.
- **Data:** skipped.
- **API and events:** publish helpers.
- **UI:** list.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`
- **Dependencies:** HIS-1090
- **Acceptance:**
  - [ ] Returned only.
  - [ ] ok true.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the result carries skipped.
- **Arabic and RTL:** None.

### HIS-1095 Hosted accept versus library publish

- **Parent / sub-features:** parent HIS-1092, children HIS-1095.1 to HIS-1095.2
- **What it does:** States two ways to make a version.
- **Rules and edge cases:**
  1. A library publish reads the creator's own cards.
  2. A proposal accept changes the hosted manifest only.
  3. A later library update rebuilds items from the deck and drops accepted proposal changes that are not in the deck.
  4. So an accepted change can vanish at the next library publish (proposal: warn).
  5. The summary will show it as removed or changed.
  6. A test documents the loss.
- **Data:** manifest.
- **API and events:** publish, decide.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts`
- **Dependencies:** HIS-1090
- **Acceptance:**
  - [ ] Two sources.
  - [ ] Can drop changes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] both code paths read; the interaction is derived from them.
- **Arabic and RTL:** None.
