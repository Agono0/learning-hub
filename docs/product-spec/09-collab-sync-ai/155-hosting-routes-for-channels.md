# 09.155 Hosting, proposal and library routes

Repo facts checked at commit 37105ab by reading apps/server/src/routes/share-channels.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1580 Hosting routes

- **Parent / sub-features:** parent COL-1570, children COL-1580.1 to COL-1580.2
- **What it does:** States the status codes of the local host routes.
- **Rules and edge cases:**
  1. POST /share/host with a manifest answers 200 or 409 when the host call refuses.
  2. POST /share/host/get answers 404 with channel not hosted here when absent.
  3. POST /share/host/publish needs channelId, at least one item and a changelog of max 500; it answers 200 or 422.
  4. POST /share/host/unhost answers 200 or 404.
  5. POST /share/host/analytics answers 200 or 404.
  6. A test asserts one failure code per route.
- **Data:** hosted channels.
- **API and events:** five POST routes.
- **UI:** 200, 404, 409, 422.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] Per route codes.
  - [ ] Strict publish.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the handlers set these codes.
- **Arabic and RTL:** None.

### COL-1581 Proposal routes

- **Parent / sub-features:** parent COL-1570, children COL-1581.1 to COL-1581.2
- **What it does:** States the limits on proposal routes.
- **Rules and edge cases:**
  1. create needs channelId, authorHandle (max 50), title (max 200) and 1 to 500 operations; note max 2000.
  2. create answers 200 or 422.
  3. list takes an optional status of open, accepted or declined.
  4. decide takes a proposalId and accept or decline and answers 200 or 422.
  5. An unknown status value is refused by the schema.
  6. A test asserts 501 operations are refused.
- **Data:** proposals.
- **API and events:** three POST routes.
- **UI:** 200, 422.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] 500 ops.
  - [ ] Three statuses.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the proposal schemas match.
- **Arabic and RTL:** Notes may be Arabic.

### COL-1582 Collection routes

- **Parent / sub-features:** parent COL-1570, children COL-1582.1 to COL-1582.2
- **What it does:** States how stored collections are reached.
- **Rules and edge cases:**
  1. save takes a collection object checked by its schema and answers with the save result.
  2. list returns every stored collection.
  3. get answers 404 with collection not found when absent.
  4. delete answers 200 or 404.
  5. Collections are local to this install.
  6. A test asserts 404 for a missing id.
- **Data:** collections.
- **API and events:** four POST routes.
- **UI:** 200, 404.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] Local.
  - [ ] 404 on miss.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] handlers match; collection storage was not read here.
- **Arabic and RTL:** Names may be Arabic.

### COL-1583 Import and publish from library

- **Parent / sub-features:** parent COL-1570, children COL-1583.1 to COL-1583.2
- **What it does:** States the routes between channels and the library.
- **Rules and edge cases:**
  1. publish-from-library needs deckId or courseId; neither answers 400 with pass deckId or courseId.
  2. A manifest with a deck id publishes the next version of that channel.
  3. A deck id without a manifest creates a channel with the title or Channel plus its id.
  4. A course id creates a channel without a title field.
  5. import answers 404 when no subscription exists and runs the course or deck import by content type.
  6. A test asserts 400 and the default title.
- **Data:** library, subscriptions.
- **API and events:** two POST routes.
- **UI:** 400, 404, 422.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] Deck or course.
  - [ ] Default title.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] postChannelPublishFromLibrary and postChannelImport do this.
- **Arabic and RTL:** Default title is English (proposal: localize).

### COL-1584 The route table

- **Parent / sub-features:** parent COL-1570, children COL-1584.1 to COL-1584.2
- **What it does:** States that routes are a table.
- **Rules and edge cases:**
  1. The routes are an array of method, path, summary and handler.
  2. The array is exported as shareChannelRoutes and composed in the server index.
  3. GET is used only for subscriptions; every other route is POST.
  4. The summary is the text shown by the route listing.
  5. Adding a route means one array entry.
  6. A test asserts the count of routes and that only one is GET.
- **Data:** route array.
- **API and events:** listing.
- **UI:** route list.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] One table.
  - [ ] One GET.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the array and pushes exist; the index composition was not read.
- **Arabic and RTL:** None.

### COL-1585 Sync stats route

- **Parent / sub-features:** parent COL-1570, children COL-1585.1 to COL-1585.2
- **What it does:** States the health route for a subscription.
- **Rules and edge cases:**
  1. POST /share/channels/sync-stats takes a channelId and answers 200 with stats.
  2. It answers 200 even for an unknown channel.
  3. sync-records takes limit up to 100, a positive integer.
  4. A limit of 101 is refused by the schema.
  5. Both read the log only; they do not sync.
  6. A test asserts 200 for an unknown channel.
- **Data:** sync log.
- **API and events:** two POST routes.
- **UI:** 200.
- **Repo placement:** `apps/server/src/routes/share-channels.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] No 404.
  - [ ] Limit 100.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the handlers do this.
- **Arabic and RTL:** None.
