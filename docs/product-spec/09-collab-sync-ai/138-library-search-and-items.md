# 09.138 Library search and items

Repo facts checked at commit 37105ab by reading apps/worker/src/index.ts (library search, isVerifiedItemId, parseTags) and communityItemSchema in packages/core/src/online/index.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1410 Library search query

- **Parent / sub-features:** parent COL-010, children COL-1410.1 to COL-1410.2
- **What it does:** Pins how the library search reads its query.
- **Rules and edge cases:**
  1. The route is GET /api/v1/library/search with q and type in the query string.
  2. q is lower cased and matched inside the title or the description.
  3. The wildcard characters percent and underscore and the backslash are escaped, so a search for 100% is literal.
  4. type, when given, must equal the stored type exactly.
  5. An empty q matches every item.
  6. A test asserts that a q of a single underscore matches only titles that contain an underscore.
- **Data:** community_library table.
- **API and events:** GET /api/v1/library/search.
- **UI:** a search box with a type filter.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Literal wildcards.
  - [ ] Empty matches all.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts builds the query this way.
- **Arabic and RTL:** Lower casing does not change Arabic letters; matching is by stored text.

### COL-1411 Library search order and size

- **Parent / sub-features:** parent COL-1410, children COL-1411.1 to COL-1411.2
- **What it does:** Pins the result order and cap.
- **Rules and edge cases:**
  1. Results are ordered by downloads, highest first.
  2. At most 50 rows are returned.
  3. There is no page or offset.
  4. Rows with the same downloads have no fixed second order (proposal: add the publish time).
  5. Without a database the reply is ok true and an empty list.
  6. A test asserts the limit of 50.
- **Data:** none.
- **API and events:** items list.
- **UI:** a result list with no next page.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1410
- **Acceptance:**
  - [ ] Limit 50.
  - [ ] Order by downloads.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts uses ORDER BY downloads DESC LIMIT 50.
- **Arabic and RTL:** Counts follow the locale.

### COL-1412 Fields in a search result

- **Parent / sub-features:** parent COL-1410, children COL-1412.1 to COL-1412.2
- **What it does:** Lists what each result carries.
- **Rules and edge cases:**
  1. Each item has id, type, title, description, author, authorVerified, downloads, rating, tags, shareString and publishedAt.
  2. tags is read from a stored JSON text and falls back to an empty list when it is broken.
  3. Non text tags are dropped.
  4. authorVerified is true only for an id of item_ plus 32 lower case hex characters.
  5. The share string is included in search, so a download count is not needed to read it.
  6. A test asserts that a broken tags value gives an empty list.
- **Data:** none.
- **API and events:** items fields.
- **UI:** a result card.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1410
- **Acceptance:**
  - [ ] Eleven fields.
  - [ ] Safe tags.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts maps rows with parseTags and isVerifiedItemId.
- **Arabic and RTL:** Title and description keep their own direction.

### COL-1413 Verified author mark

- **Parent / sub-features:** parent COL-1410, children COL-1413.1 to COL-1413.2
- **What it does:** States what the verified mark means.
- **Rules and edge cases:**
  1. The mark comes from the id shape alone.
  2. Registered publishers get an id built from the signed request id, which is 32 hex characters.
  3. Anonymous publishers get an id with time and random characters, so no mark.
  4. A registered request id shorter than 32 characters is not marked.
  5. The mark does not mean the content was reviewed.
  6. A test asserts that an anonymous id has no mark.
- **Data:** none.
- **API and events:** authorVerified.
- **UI:** a check badge with a tooltip that says the author has a registered key.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1412
- **Acceptance:**
  - [ ] Shape only.
  - [ ] Not a review.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts isVerifiedItemId is exported with this pattern.
- **Arabic and RTL:** Tooltip is translated.

### COL-1414 Item types

- **Parent / sub-features:** parent COL-1410, children COL-1414.1 to COL-1414.2
- **What it does:** Pins the two kinds of library item.
- **Rules and edge cases:**
  1. The schema allows deck and course only.
  2. Any other type fails the item check on publish with Invalid item.
  3. Search accepts any type text and simply finds nothing for others.
  4. A type filter is exact, not case free.
  5. A new kind needs a schema change.
  6. A test asserts that a note type is refused.
- **Data:** none.
- **API and events:** type field.
- **UI:** a type tab with two choices.
- **Repo placement:** `packages/core/src/online/index.ts`
- **Dependencies:** COL-1410
- **Acceptance:**
  - [ ] Two types.
  - [ ] Other refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] online/index.ts has the enum deck and course.
- **Arabic and RTL:** Type labels are translated.

### COL-1415 Item text limits

- **Parent / sub-features:** parent COL-1410, children COL-1415.1 to COL-1415.2
- **What it does:** Pins the text limits for an item.
- **Rules and edge cases:**
  1. The title is 1 to 120 characters.
  2. The description is at most 1,000 characters and may be missing.
  3. The author is 1 to 60 characters.
  4. The share string must not be empty.
  5. The rating is 0 to 5 and the downloads a whole number from 0.
  6. A test asserts that a 121 character title is refused.
- **Data:** none.
- **API and events:** communityItemSchema.
- **UI:** counters on the publish form.
- **Repo placement:** `packages/core/src/online/index.ts`
- **Dependencies:** COL-1410
- **Acceptance:**
  - [ ] Limits exact.
  - [ ] Share string needed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] online/index.ts defines these limits.
- **Arabic and RTL:** Counters count string length.
