# 09.156 Web handler for channels

**Status:** reachable - `apps/web/src/server/handlers/share-channels/route.ts` exists and the import graph reaches it; `apps/web/tests/share-channels-manifest-route.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/web/src/server/handlers/share-channels/route.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1590 One web endpoint with actions

- **Parent / sub-features:** parent COL-1570, children COL-1590.1 to COL-1590.2
- **What it does:** States the shape of the web channel API.
- **Rules and edge cases:**
  1. POST /api/share-channels takes a body with an action field, checked as a zod discriminated union.
  2. The actions are create, publish, apply, verify, diff, apply-all, migrate-v1, invite, check-access, status, fetch-manifest, sync-plan, host, host-list, host-get, host-publish, host-unhost, proposal-create, proposal-list, proposal-decide, host-analytics, sync-stats and four collection actions.
  3. An unknown action is refused by the schema.
  4. The field limits match the server routes (title 200, handle 50, changelog 500, 1 to 500 proposal operations).
  5. The handler runs on Node and in the native webview worker, so it imports no node: module statically.
  6. A test asserts that an unknown action is refused.
- **Data:** none.
- **API and events:** POST /api/share-channels.
- **UI:** one JSON body.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`
- **Dependencies:** COL-1570
- **Acceptance:**
  - [ ] One endpoint.
  - [ ] Same limits.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] route.ts defines the union and the switch.
- **Arabic and RTL:** Text stays English.

### COL-1591 Manifest fetch error mapping

- **Parent / sub-features:** parent COL-1590, children COL-1591.1 to COL-1591.2
- **What it does:** States how a failed host fetch is reported.
- **Rules and edge cases:**
  1. fetch-manifest takes hostBaseUrl, channelId, an optional invite token and an optional ifNoneMatch of at least 4 characters.
  2. A transport error code not-found answers 404.
  3. unauthorized answers 403.
  4. invalid-manifest and checksum-mismatch answer 422.
  5. Any other transport code, and any non transport error, answers 502; the body carries error and code, with network for a plain error.
  6. A test asserts one status per code.
- **Data:** none.
- **API and events:** action fetch-manifest.
- **UI:** 404, 403, 422, 502.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Four statuses.
  - [ ] Code in body.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the catch block maps the codes.
- **Arabic and RTL:** Messages are English.

### COL-1592 Outbound fetch is pinned

- **Parent / sub-features:** parent COL-1590, children COL-1592.1 to COL-1592.2
- **What it does:** States which fetch the host check uses.
- **Rules and edge cases:**
  1. The check builds an HttpChannelTransport with the outbound fetch, not the global fetch.
  2. The outbound fetch pins the address at connect time, like the bounded text fetch.
  3. So a host name that changes its address after the check cannot reach a private range.
  4. The host policy of the transport still applies before the call.
  5. A test asserts that a private address is refused.
  6. The refusal answers with a transport code, so the status comes from COL-1591.
- **Data:** none.
- **API and events:** action fetch-manifest.
- **UI:** error body.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Pinned.
  - [ ] Policy first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] route.ts passes outboundFetch; the pin itself lives in server/bounded-fetch, not read here.
- **Arabic and RTL:** None.

### COL-1593 Sync plan preview

- **Parent / sub-features:** parent COL-1590, children COL-1593.1 to COL-1593.2
- **What it does:** States what the sync-plan action returns without changing anything.
- **Rules and edge cases:**
  1. It computes the pending versions from the local version and the manifest.
  2. It returns pending, pendingCount and one step per pending version, with version, publishedAt, changelog and diff.
  3. A step's diff is against the previous version in the manifest; if that is absent, every item id counts as added.
  4. It also returns the merge preview and the conflict ids of applying every pending version.
  5. Nothing is saved.
  6. A test asserts that a preview over three versions gives three steps and writes no state.
- **Data:** none.
- **API and events:** action sync-plan.
- **UI:** plan object.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Read only.
  - [ ] Diff per step.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the sync-plan case builds this object.
- **Arabic and RTL:** Changelogs may be Arabic.

### COL-1594 Status codes differ from the server app

- **Parent / sub-features:** parent COL-1590, children COL-1594.1 to COL-1594.2
- **What it does:** States where the two HTTP surfaces disagree.
- **Rules and edge cases:**
  1. The web handler answers 200 for host, host-publish, host-unhost, proposal-create and proposal-decide even when the helper reports ok false; the server routes answer 409, 422 or 404.
  2. The web handler returns 404 for diff, host-get, host-analytics, collection-get and collection-delete misses, like the server.
  3. The web bodies carry no top level ok on the stateless actions.
  4. A client written for one surface fails on the other (proposal: one shared status table).
  5. The web handler has no subscribe, sync, sync-all, sync-records, import or publish-from-library action.
  6. A test documents the two tables.
- **Data:** none.
- **API and events:** both surfaces.
- **UI:** status table.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Two tables.
  - [ ] Fewer actions.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] read in route.ts against routes/share-channels.ts.
- **Arabic and RTL:** None.

### COL-1595 Persistence is client side on the web

- **Parent / sub-features:** parent COL-1590, children COL-1595.1 to COL-1595.2
- **What it does:** States where the web app keeps its channels.
- **Rules and edge cases:**
  1. The handler header says manifests, subscriptions and local copies live client side.
  2. The banner reads and writes localStorage under one key.
  3. Only the host, proposal, collection and stats actions touch the database.
  4. So a web subscription is not in the roster that the server routes list.
  5. Moving a web subscription to the database has no action today (proposal: an import action).
  6. A test documents that subscribe writes nothing through this handler.
- **Data:** localStorage.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Two stores.
  - [ ] No bridge.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the header and banner show this split.
- **Arabic and RTL:** None.
