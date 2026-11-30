# 12.88 History of library downloads

Repo facts checked at commit 37105ab by reading the download route and helpers in apps/worker/src/index.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-940 Download counter

- **Parent / sub-features:** parent HIS-123, children HIS-940.1 to HIS-940.2
- **What it does:** States how downloads are counted.
- **Rules and edge cases:**
  1. POST /api/v1/library/download takes an id.
  2. The id must be a text of 1 to 100 characters; otherwise 400 with id required.
  3. The counter goes up by 1 before the item is looked up.
  4. An unknown id gets 404 with Item not found, though the update touched no row.
  5. Each call counts, so one member can raise the count.
  6. A test asserts that two calls add 2.
- **Data:** downloads column.
- **API and events:** POST /api/v1/library/download.
- **UI:** a download count on the card.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] Plus one per call.
  - [ ] Id limits.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts updates then selects.
- **Arabic and RTL:** Counts follow the locale.

### HIS-941 Download has no sign in

- **Parent / sub-features:** parent HIS-940, children HIS-941.1 to HIS-941.2
- **What it does:** States who may download.
- **Rules and edge cases:**
  1. The route reads the body as plain JSON and has no sign in.
  2. Anyone with an id can raise the count.
  3. The count is a popularity hint, not proof of use.
  4. A per device limit is proposed.
  5. The count does not change the item otherwise.
  6. A test documents the open behavior.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-940
- **Acceptance:**
  - [ ] Open today.
  - [ ] Limit proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts has no auth call in this branch.
- **Arabic and RTL:** None.

### HIS-942 What a download returns

- **Parent / sub-features:** parent HIS-940, children HIS-942.1 to HIS-942.2
- **What it does:** States the reply.
- **Rules and edge cases:**
  1. The reply is ok true and the share string.
  2. The share string is then imported by the client.
  3. Without a database the reply has an empty share string.
  4. An empty share string must be treated as a failure by the client (proposal).
  5. The reply carries no item data.
  6. A test asserts the empty string without a database.
- **Data:** none.
- **API and events:** reply with shareString.
- **UI:** an import step after download.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-940
- **Acceptance:**
  - [ ] String returned.
  - [ ] Empty means off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts returns the stored value or empty.
- **Arabic and RTL:** None.

### HIS-943 Items are never edited or removed

- **Parent / sub-features:** parent HIS-940, children HIS-943.1 to HIS-943.2
- **What it does:** States that the library keeps items.
- **Rules and edge cases:**
  1. The worker has no route to edit or delete an item.
  2. A published item stays with its original text.
  3. A publisher cannot fix a mistake except by publishing again.
  4. A takedown path is proposed.
  5. Counters change only by the download route.
  6. A test documents that no edit route exists.
- **Data:** none.
- **API and events:** routes list.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-940
- **Acceptance:**
  - [ ] No edit.
  - [ ] No delete.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts has only search, publish and download for the library.
- **Arabic and RTL:** None.

### HIS-944 Rating stays at 5

- **Parent / sub-features:** parent HIS-940, children HIS-944.1 to HIS-944.2
- **What it does:** States that no rating flow exists.
- **Rules and edge cases:**
  1. Every item starts at rating 5.
  2. No route changes the rating.
  3. Search shows the rating as stored.
  4. A real rating flow is not built.
  5. The field must not be shown as a score until one exists (proposal).
  6. A test asserts the stored rating is 5 for new items.
- **Data:** rating column.
- **API and events:** none.
- **UI:** a hidden rating until real.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-940
- **Acceptance:**
  - [ ] Always 5.
  - [ ] Hide proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts inserts 5.0 and nothing updates it.
- **Arabic and RTL:** Stars are mirrored in right to left layouts.

### HIS-945 Tags kept as text

- **Parent / sub-features:** parent HIS-940, children HIS-945.1 to HIS-945.2
- **What it does:** States how tags are stored.
- **Rules and edge cases:**
  1. Tags are stored as a JSON text.
  2. They are read back with a safe parse.
  3. A broken value gives an empty list.
  4. Non text entries are dropped.
  5. The schema does not limit the number or the length of tags (proposal: limit them).
  6. A test asserts that a number inside tags is dropped on read.
- **Data:** tags column.
- **API and events:** tags field.
- **UI:** a tag chips input.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-940
- **Acceptance:**
  - [ ] Safe read.
  - [ ] No limits yet.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts safeTags and parseTags drop non text.
- **Arabic and RTL:** Tags keep their own direction.
