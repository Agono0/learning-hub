# 07.273 Design marketplace: an item a reader asks the publisher to change

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing with a changelog is MKT-20700, an item the publisher renames is MKT-24000, and requests live in `packages/db/src/repos/canvas.ts`.

### MKT-27300 An item a reader asks the publisher to change

- **Parent / sub-features:** child of MKT-20700, children MKT-27300.1 (the request), MKT-27300.2 (the user), MKT-27300.3 (limits)
- **What it does:** Lets a reader ask a publisher for a change to an item they own, and never promises the change on the publisher's behalf.
- **Rules and edge cases:**
  - 1. A reader who owns an item can ask its publisher for a change, on the rule in MKT-20700.
  - 2. The app never tells the reader the publisher agreed, on the rule in MKT-27304.
  - 3. A reader who asks sees their own request in a list with the date, on the rule in MKT-27300.
  - 4. The app never sends a request to a publisher who named no support path, on the rule in MKT-27202.
  - 5. A reader who asks for the same change twice sees one request, on the rule in MKT-27300.
  - 6. The app never counts a request as a review, on the rule in MKT-27304.
  - 7. A reader whose request ships sees it marked in the item's own changelog, on the rule in MKT-27302.
- **Data:** the request and its state.
- **API and events:** none.
- **UI:** the item page; states: change requested.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own requests.
- **Dependencies:** MKT-20700.
- **Acceptance:**
  - [ ] Request only from an owner.
  - [ ] Nothing promised.
  - [ ] Request listed with a date.
  - [ ] Nothing sent without a path.
  - [ ] One request for one ask.
- **Test plan:** unit (request path), manual script (ask for a change on an owned item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds an item's own requests at commit 37105ab and no rule covers asking a publisher for a change.
- **Arabic and RTL:** The request reads in the direction the reader wrote it, and the item's own name keeps its direction inside it.

### MKT-27301 A request a publisher declines

- **Parent / sub-features:** child of MKT-27300, children MKT-27301.1 (the decline), MKT-27301.2 (the user), MKT-27301.3 (limits)
- **What it does:** Shows a reader when a publisher declines a request, and never asks them to keep waiting.
- **Rules and edge cases:**
  - 1. A declined request is marked plainly, on the rule in MKT-27300.
  - 2. The app never leaves a declined request looking open, on the rule in MKT-27304.
  - 3. A reader who sees a decline can ask for something else, on the rule in MKT-27301.
  - 4. The app never resends a declined request on its own, on the rule in MKT-27304.
  - 5. A reader who declines to keep the item goes through their own removal, on the rule in MKT-27301.
  - 6. The app never counts a decline against the item's own page, on the rule in MKT-27301.
  - 7. A reader whose declined request ships in a later version sees it marked then, on the rule in MKT-27302.
- **Data:** the request and its state.
- **API and events:** none.
- **UI:** the item page; states: request declined.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own requests.
- **Dependencies:** MKT-27300.
- **Acceptance:**
  - [ ] Decline marked.
  - [ ] Nothing left open.
  - [ ] Another ask allowed.
  - [ ] Nothing resent.
  - [ ] Marked if it ships later.
- **Test plan:** unit (decline path), manual script (decline a request as a publisher and read the item).
- **Sources:** our design.
- **Baseline:** no rule covers a request a publisher declines at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27302 A request that ships in a later version

- **Parent / sub-features:** child of MKT-27300, children MKT-27302.1 (the ship), MKT-27302.2 (the user), MKT-27302.3 (limits)
- **What it does:** Marks a reader's own request when it ships and points at the changelog line, and never counts the version as the reader's own work.
- **Rules and edge cases:**
  - 1. A shipped request points at the changelog line that covers it, on the rule in MKT-20700.
  - 2. The app never names the reader in the changelog without their word, on the rule in MKT-27304.
  - 3. A reader whose request shipped sees it marked in their own list, on the rule in MKT-27302.
  - 4. The app never counts a shipped request as a review or a rating, on the rule in MKT-27304.
  - 5. A reader who installed the item sees the update with the changelog line, on the rule in MKT-7400.
  - 6. The app never changes the reader's own request's words through the ship, on the rule in MKT-27302.
  - 7. A reader whose request shipped in a version they have not installed sees the mark with the version, on the rule in MKT-27300.
- **Data:** the request and the item's own versions.
- **API and events:** none.
- **UI:** the item page; states: request shipped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own requests.
- **Dependencies:** MKT-27300.
- **Acceptance:**
  - [ ] Changelog line named.
  - [ ] Reader unnamed unless they chose.
  - [ ] Mark in the reader's list.
  - [ ] Not counted as a review.
  - [ ] Version named.
- **Test plan:** unit (ship path), manual script (ship a version that answers a request and read the item).
- **Sources:** our design.
- **Baseline:** no rule covers a request that ships in a later version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27303 A request from a reader who no longer owns the item

- **Parent / sub-features:** child of MKT-27300, children MKT-27303.1 (the former owner), MKT-27303.2 (the user), MKT-27303.3 (limits)
- **What it does:** Keeps a request a reader made while they owned an item, and never lets them add to it after they remove the item.
- **Rules and edge cases:**
  - 1. A request stays in the reader's own list after they remove the item, on the rule in MKT-27300.
  - 2. The app never lets a former owner add to a request, on the rule in MKT-27304.
  - 3. A reader who removed the item sees the request marked as one they cannot add to, on the rule in MKT-27303.
  - 4. The app never deletes a request because the item was removed, on the rule in MKT-27303.
  - 5. A reader who installs the item again can add to the same request, on the rule in MKT-27300.
  - 6. The app never shows a former owner's request to other readers, on the rule in MKT-27304.
  - 7. A publisher who ships a request from a former owner sees it marked as shipped, on the rule in MKT-27302.
- **Data:** the request and the reader's own ownership.
- **API and events:** none.
- **UI:** the item page; states: former owner.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own requests.
- **Dependencies:** MKT-27300.
- **Acceptance:**
  - [ ] Request kept.
  - [ ] No adding after removal.
  - [ ] Marked plainly.
  - [ ] Adding back on reinstall.
  - [ ] Nothing shown to others.
- **Test plan:** unit (former owner path), manual script (ask for a change, remove the item, then try to add).
- **Sources:** our design.
- **Baseline:** no rule covers a request from a reader who no longer owns the item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27304 What a change request never changes

- **Parent / sub-features:** child of MKT-27300, children MKT-27304.1 (the limits), MKT-27304.2 (the user), MKT-27304.3 (limits)
- **What it does:** Keeps a request a message to one publisher, and never a change to the item, the reader's own purchase, or another reader's view.
- **Rules and edge cases:**
  - 1. A request never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A request never changes the item's own description or screenshots, on the rule in MKT-27300.
  - 3. A request never changes the reader's own purchase or licence, on the rule in MKT-16200.
  - 4. A request never changes another reader's own requests, on the rule in MKT-27301.
  - 5. A request never changes the item's own reviews or its install count, on the rule in MKT-13200.
  - 6. A request never changes the item's own name, on the rule in MKT-24000.
  - 7. A request never changes what a search finds for the item, on the rule in MKT-27304.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any request.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own requests.
- **Dependencies:** MKT-27300.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Listing kept.
  - [ ] Licence kept.
  - [ ] Others' requests kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change beyond the request), manual script (ask for a change and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a change request never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
