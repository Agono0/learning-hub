# 11.130 A reading list that people share

A reading list is a set of links and notes. These entries say what it shows and what a link can leak.

### PRM-1290 A list shows entries each reader may open

- **Parent / sub-features:** children PRM-1291, PRM-1292, PRM-1293, PRM-1297
- **What it does:** A reading list holds links to items and to outside pages, and each reader sees entries by their own access.
- **Rules and edge cases:**
  - 1. An entry to an item uses the link rules (PRM-1106).
  - 2. An entry to an outside page shows the address and a title the author typed.
  - 3. A test asserts that an item entry is locked for a reader without access.
  - 4. A list has its own audience for the list and not for its items.
  - 5. Sharing a list does not share its items.
  - 6. A list shows the author of each entry.
  - 7. The limits say that a typed title can describe a hidden page.
- **Data:** an entry row.
- **API and events:** list shared event.
- **UI:** The list view.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1291, PRM-1292, PRM-1293, PRM-1297
- **Acceptance:**
  - [ ] Item entries follow link rules.
  - [ ] Outside entries show address.
  - [ ] The lock test exists.
  - [ ] The list has its own audience.
  - [ ] Sharing a list shares no item.
  - [ ] Authors show.
  - [ ] The title limit is stated.
- **Test plan:** a lock test, an audience test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no reading list module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1291 Outside page titles

- **Parent / sub-features:** parent PRM-1290
- **What it does:** The app does not fetch outside pages for previews unless the author asks, and a fetch is done by the service with no cookies.
- **Rules and edge cases:**
  - 1. The default is no fetch.
  - 2. A fetch sends no user data and no referrer.
  - 3. A test asserts that a fetch carries no cookie.
  - 4. A fetched title is stored as text and not as a page copy.
  - 5. A fetch to a private network address is refused.
  - 6. The limits say that a page can change after the fetch.
- **Data:** a stored title.
- **API and events:** preview fetched event.
- **UI:** The preview toggle.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290
- **Acceptance:**
  - [ ] The default is no fetch.
  - [ ] Fetches carry no user data.
  - [ ] The cookie test exists.
  - [ ] Titles are text.
  - [ ] Private addresses are refused.
  - [ ] The change limit is stated.
- **Test plan:** a fetch test, a network test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1292 Notes on an entry

- **Parent / sub-features:** parent PRM-1290
- **What it does:** A note on an entry is visible to those who read the list and follows the list's audience.
- **Rules and edge cases:**
  - 1. A note is plain text up to 500 characters, our number.
  - 2. A private note is available to the author alone.
  - 3. A test asserts that a private note is absent from other payloads.
  - 4. A note on a locked item entry stays visible.
  - 5. The note author is shown.
  - 6. The limits say that a note can reveal a hidden title.
- **Data:** a note per entry.
- **API and events:** note added event.
- **UI:** The note field.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290
- **Acceptance:**
  - [ ] Notes are capped.
  - [ ] Private notes exist.
  - [ ] The test exists.
  - [ ] Notes on locked entries remain.
  - [ ] Authors show.
  - [ ] The reveal limit is stated.
- **Test plan:** a note test, a payload test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Notes follow text direction.

### PRM-1293 Importing links

- **Parent / sub-features:** parent PRM-1290
- **What it does:** Importing a file of links adds entries and checks each address for a safe scheme.
- **Rules and edge cases:**
  - 1. Only web and mail schemes are accepted.
  - 2. An entry with another scheme is dropped and counted.
  - 3. A test asserts that a script scheme is dropped.
  - 4. A file over 5,000 entries is refused, our number.
  - 5. The import shows a preview with counts.
  - 6. The limits say that a safe scheme can still lead to a bad page.
- **Data:** none.
- **API and events:** list imported event.
- **UI:** The import preview.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290
- **Acceptance:**
  - [ ] Schemes are limited.
  - [ ] Dropped entries are counted.
  - [ ] The script test exists.
  - [ ] The cap is 5,000.
  - [ ] A preview shows counts.
  - [ ] The bad page limit is stated.
- **Test plan:** an import test, a scheme test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1294 Following a list

- **Parent / sub-features:** parent PRM-1290
- **What it does:** A person can follow a list and gets a digest of new entries they may read.
- **Rules and edge cases:**
  - 1. A digest lists new entries the person may open.
  - 2. A locked entry is not listed.
  - 3. A test asserts that a locked entry is absent from a digest.
  - 4. A digest is sent at most once a day.
  - 5. A follow ends when access ends.
  - 6. The limits say that a digest shows what was added.
- **Data:** a follow row.
- **API and events:** digest sent event.
- **UI:** The follow button.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290, PRM-1106
- **Acceptance:**
  - [ ] Digests list readable entries.
  - [ ] Locked entries are absent.
  - [ ] The test exists.
  - [ ] A digest is daily at most.
  - [ ] Follow ends with access.
  - [ ] The added limit is stated.
- **Test plan:** a digest test, an end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1295 A public list

- **Parent / sub-features:** parent PRM-1290
- **What it does:** A list can be shared by link as a page, with outside entries shown and item entries shown only if public.
- **Rules and edge cases:**
  - 1. An item entry in a public list shows only if the item is itself public.
  - 2. Others show as locked.
  - 3. A test asserts that a private item entry is locked on the public page.
  - 4. The page shows authors by the name the author allows.
  - 5. The page has no comments unless the owner enables them (PRM-1242).
  - 6. The limits say that outside entries show the author's reading.
- **Data:** a public flag.
- **API and events:** list published event.
- **UI:** The public page.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290, PRM-1242
- **Acceptance:**
  - [ ] Public items show.
  - [ ] Others are locked.
  - [ ] The test exists.
  - [ ] Names follow the author.
  - [ ] Comments are off by default.
  - [ ] The reading limit is stated.
- **Test plan:** a public test, a name test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1296 Removing an entry

- **Parent / sub-features:** parent PRM-1290
- **What it does:** Removing an entry removes it from every reader's view, and the history keeps the entry for the owner.
- **Rules and edge cases:**
  - 1. A removal hides the entry at once.
  - 2. The owner sees removed entries in history.
  - 3. A test asserts that a removed entry is absent from payloads.
  - 4. A removal by a non author needs the edit right.
  - 5. A bulk removal is one entry in the log.
  - 6. The limits say that a reader may have copied the link.
- **Data:** a removed flag.
- **API and events:** entry removed event.
- **UI:** The remove button.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290, PRM-1202
- **Acceptance:**
  - [ ] Removal is immediate.
  - [ ] The owner sees history.
  - [ ] The test exists.
  - [ ] The edit right is needed.
  - [ ] Bulk removals log once.
  - [ ] The copy limit is stated.
- **Test plan:** a removal test, a history test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1297 What this cannot promise

- **Parent / sub-features:** parent PRM-1290
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A reading list cannot hide a title a person typed.
  - 2. A reading list cannot stop a link being copied.
  - 3. A reading list cannot vouch for an outside page.
  - 4. A reading list cannot recall a digest.
  - 5. A reading list cannot show an entry's reader to the author.
  - 6. A reading list cannot make a page stay the same.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/reading-list.ts` (new).
- **Dependencies:** PRM-1290
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
