# 09.139 Library publish rules

Repo facts checked at commit 37105ab by reading the publish route in apps/worker/src/index.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1420 Publish size and sign in

- **Parent / sub-features:** parent COL-010, children COL-1420.1 to COL-1420.2
- **What it does:** Pins the first checks on publishing.
- **Rules and edge cases:**
  1. The body is read with a cap of 512 KB; larger gives 413 with Payload too large.
  2. The request must be authenticated by authenticateRequest.
  3. A failed check returns its own error text and status.
  4. The body must be JSON; otherwise 400 with Invalid JSON body.
  5. The order is size, then sign in, then JSON.
  6. A test asserts a 513 KB body gives 413 before any sign in work.
- **Data:** none.
- **API and events:** POST /api/v1/library/publish.
- **UI:** a publish error message.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] 512 KB cap.
  - [ ] Order fixed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts runs these checks in this order.
- **Arabic and RTL:** Error text is translated.

### COL-1421 Fields the caller may set

- **Parent / sub-features:** parent COL-1420, children COL-1421.1 to COL-1421.2
- **What it does:** Pins which fields come from the caller.
- **Rules and edge cases:**
  1. Only type, title, description, tags and shareString come from the body.
  2. The id, author, downloads, rating and time are set by the worker.
  3. Downloads start at 0 and rating at 5.
  4. A body that sets downloads or rating is ignored for those fields.
  5. A body that is not an object is treated as empty and fails the item check.
  6. A test asserts that a given downloads value is ignored.
- **Data:** none.
- **API and events:** publish body.
- **UI:** a publish form with five fields.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1420
- **Acceptance:**
  - [ ] Five fields.
  - [ ] Counters set by worker.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts builds the candidate this way.
- **Arabic and RTL:** Fields keep their own direction.

### COL-1422 Author and id by sign in kind

- **Parent / sub-features:** parent COL-1420, children COL-1422.1 to COL-1422.2
- **What it does:** States how author and id are chosen.
- **Rules and edge cases:**
  1. A registered caller gets the author name from the registered alias.
  2. A registered caller's id is item_ plus the first 32 characters of the request id.
  3. An anonymous caller gets the author Anonymous.
  4. An anonymous id is item_, the time and four random characters.
  5. A registered publish uses the signed request time for the publish time; anonymous uses the server time.
  6. A test asserts the author for each kind.
- **Data:** none.
- **API and events:** principal kinds.
- **UI:** an author line.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1420
- **Acceptance:**
  - [ ] Two kinds.
  - [ ] Time rule.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts branches on principal.kind.
- **Arabic and RTL:** Alias may be Arabic.

### COL-1423 Invalid item reply

- **Parent / sub-features:** parent COL-1420, children COL-1423.1 to COL-1423.2
- **What it does:** States the failure text.
- **Rules and edge cases:**
  1. Any schema failure gives 400 with the one text Invalid item.
  2. The reply does not say which field failed.
  3. No row is written.
  4. The client must check the limits before sending.
  5. A field level error is proposed.
  6. A test asserts that the reply has no field names.
- **Data:** none.
- **API and events:** 400 reply.
- **UI:** a form check on the same limits.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1420
- **Acceptance:**
  - [ ] One text.
  - [ ] No write.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts returns Invalid item only.
- **Arabic and RTL:** Form errors are translated.

### COL-1424 Safety filter on title and description

- **Parent / sub-features:** parent COL-1420, children COL-1424.1 to COL-1424.2
- **What it does:** States the text cleaning.
- **Rules and edge cases:**
  1. The title and description pass through filterContentSafety.
  2. The cleaned text is what is stored and returned.
  3. The share string and tags are not filtered here.
  4. A missing description is cleaned as empty text.
  5. The member does not see what was removed (proposal: tell them).
  6. A test asserts that cleaned text is stored.
- **Data:** none.
- **API and events:** stored item.
- **UI:** a note that text was changed.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1420
- **Acceptance:**
  - [ ] Cleaned stored.
  - [ ] Tags not filtered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts filters title and description only.
- **Arabic and RTL:** The filter list is Latin focused; Arabic coverage is not verified.

### COL-1425 Replay safe publish

- **Parent / sub-features:** parent COL-1420, children COL-1425.1 to COL-1425.2
- **What it does:** States what a repeated request does.
- **Rules and edge cases:**
  1. The insert uses ON CONFLICT(id) DO NOTHING.
  2. A registered replay hits the same id and changes nothing.
  3. Counters on the existing item are never overwritten.
  4. A registered caller gets the stored item back.
  5. An anonymous replay makes a new id, so it makes a second item.
  6. A test asserts that a registered replay keeps its downloads.
- **Data:** community_library row.
- **API and events:** publish reply.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1420
- **Acceptance:**
  - [ ] Idempotent registered.
  - [ ] Anonymous duplicates.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts does this.
- **Arabic and RTL:** None.
