# 21.46 Share channels panel logic

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/src/components/ShareChannelsPanel.tsx` (1117 lines): the types, storage helpers and the handlers at lines 12 to 420 were read; the JSX at lines 420 to 1117 was only searched for test ids. The core merge code and the API route were not read in this pass and tests were not run. Findings: every form takes raw JSON typed by the user and parses it with no error shown if it is not valid, since the calls sit outside a try block in the code read; the channel type is fixed to deck at create; the conflict list compares JSON text, so key order matters; a successful apply drops the host URL and invite token from the stored record; the page stores subscriptions in browser storage under a versioned key.

### SOC-2533 Panel tabs and local subscription store

- **Parent / sub-features:** SOC-2491
- **What it does:** The panel keeps subscriptions in the browser and loads them on open.
- **Rules and edge cases:**
  - 1. The tabs include subscriptions, hosting and collections, and others for creating a channel were not read.
  - 2. Subscriptions load from local storage under the key `lh-share-channels-v1` when the panel opens.
  - 3. A parse failure or a missing window gives an empty list.
  - 4. Saving writes the whole list through a helper.
  - 5. Opening the hosting tab refreshes the hosted list, and the collections tab refreshes collections and hosted channels.
  - 6. A subscription holds the manifest, the local items, the local version, an optional host URL and an optional invite token.
  - 7. The invite token is stored in browser storage, a finding on exposure to other scripts on the page.
  - 8. A test asserts a corrupt stored value gives an empty list and not a crash.
- **Data:** subscriptions in browser storage.
- **API and events:** none.
- **UI:** Three tabs with a notice line.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:12` to `:68`, `:119` to `:157`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:12` to `:68`, `:119` to `:157`
- **Baseline:** `[x]` exists, token storage `[~]` to review.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2534 Create a channel from the panel

- **Parent / sub-features:** SOC-2491
- **What it does:** A form posts a new channel with items typed as JSON.
- **Rules and edge cases:**
  - 1. The form takes a channel id, title, author handle, visibility of link or invite, and an items list as JSON.
  - 2. The post sends the action create, the type deck, the changelog Initial publication and the items.
  - 3. The reply manifest is shown as text to copy.
  - 4. The notice says the channel is created at version 1.
  - 5. The type is fixed to deck, so other types need a code change, a finding.
  - 6. Bad JSON throws from the parse and the code read shows no message, a finding.
  - 7. The author handle is free text and not tied to an account, a finding to settle with the identity rules.
  - 8. A test asserts bad JSON shows a clear error.
- **Data:** none.
- **API and events:** a post with action create.
- **UI:** A create form and a manifest box.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:140` to `:145` and `:181` to `:196`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:140` to `:145` and `:181` to `:196`
- **Baseline:** `[x]` exists, JSON error `[~]` defect.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2535 Subscribe from a manifest

- **Parent / sub-features:** SOC-2491
- **What it does:** Pasting a manifest subscribes the learner at its current version.
- **Rules and edge cases:**
  - 1. The latest version is the last in the list, not the one named by the current version, a finding if they differ.
  - 2. Each item in the latest version becomes a local item with the channel content copied as local content and empty learner state.
  - 3. An earlier subscription to the same channel id is replaced, which drops its local edits and learner state, a finding.
  - 4. An optional host URL is kept for later checks.
  - 5. The notice names the title and version.
  - 6. The manifest box and host box clear after the save.
  - 7. Nothing checks the manifest checksum here, a gap.
  - 8. A test asserts a repeat subscribe is refused or confirmed before replacing.
- **Data:** none.
- **API and events:** none.
- **UI:** A subscribe form with a confirm step, a proposal.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:148` to `:149` and `:198` to `:222`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:148` to `:149` and `:198` to `:222`
- **Baseline:** `[x]` exists, replace guard `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2536 Update diff preview

- **Parent / sub-features:** SOC-2491
- **What it does:** Before applying, the panel counts what an update would add, remove and change.
- **Rules and edge cases:**
  - 1. The preview needs a pasted manifest and an existing subscription for the same channel id.
  - 2. It compares the last version of each manifest with the core diff function.
  - 3. It shows counts of added, removed and changed items.
  - 4. Bad JSON or no subscription gives no preview and no message.
  - 5. The counts come from item ids, so a renamed id counts as one removal and one addition.
  - 6. The preview does not apply anything.
  - 7. The counts say nothing about which items conflict with local edits.
  - 8. A test asserts the counts for a known pair of versions.
- **Data:** none.
- **API and events:** none.
- **UI:** A preview line above the apply button.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:224` to `:247`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:224` to `:247`
- **Baseline:** `[x]` exists, conflict preview `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2537 Conflict list and keep channel version

- **Parent / sub-features:** SOC-2491
- **What it does:** Items whose local text differs from the channel text are listed, and one click takes the channel text.
- **Rules and edge cases:**
  - 1. An item is in conflict when it has channel content and the JSON text of the two contents differs.
  - 2. Key order changes the text, so equal content with a different key order is a false conflict, a finding.
  - 3. Items with no channel id are never listed.
  - 4. Taking the channel version calls the core accept function with the latest version for that item.
  - 5. The result is saved to browser storage.
  - 6. Only the open subscription is changed.
  - 7. The title shown for an item is the first of front, title, name or question, cut to 80 characters, or an untitled label.
  - 8. A test asserts the false conflict for reordered keys.
- **Data:** none.
- **API and events:** none.
- **UI:** A conflict row with a take channel version button.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:249` to `:279`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:249` to `:279`
- **Baseline:** `[x]` exists, key order `[~]` defect.
- **Arabic and RTL:** Titles keep their own script and direction; the labels need Arabic text.

### SOC-2538 Apply an update

- **Parent / sub-features:** SOC-2491
- **What it does:** Applying merges the new version into local items through the API.
- **Rules and edge cases:**
  - 1. Applying needs a subscription, or the notice asks the learner to subscribe first.
  - 2. An update at or below the local version stops with a nothing to apply notice.
  - 3. The post sends the local items and the latest version, and the reply holds the merged items and a result with counts of added, updated, removed and conflicts.
  - 4. The stored record is replaced with the new manifest, items and version, and the host URL and invite token are not copied across, a finding.
  - 5. The merge result is shown to the learner.
  - 6. The update box is cleared after the save.
  - 7. Bad JSON throws with no message, as in create.
  - 8. A test asserts the host URL survives an apply.
- **Data:** none.
- **API and events:** a post with action apply.
- **UI:** A merge result line with counts.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:281` to `:313`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:281` to `:313`
- **Baseline:** `[x]` exists, host URL kept `[~]` defect.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2539 Hosting, proposals and sync stats calls

- **Parent / sub-features:** SOC-2491
- **What it does:** The hosting tab lists, adds and removes hosted channels and loads proposals and stats.
- **Rules and edge cases:**
  - 1. The hosted list is requested with the action host-list, and an open proposal inbox is refreshed with it.
  - 2. Hosting a channel posts the manifest, and a reply with ok false shows the server error text or a default notice.
  - 3. Removing a hosted channel posts host-unhost, clears the open inbox if it was for that channel and refreshes the list.
  - 4. A proposal is created with the author handle, title, note and operations typed as JSON, and the reply error shows as a notice.
  - 5. The proposal form clears and the inbox reloads on success.
  - 6. Sync stats are loaded per channel and kept in a map by channel id.
  - 7. A server error text is shown to the learner as is, so server text must be free of internals, a finding.
  - 8. A test asserts each notice for an ok false reply.
- **Data:** none.
- **API and events:** posts with actions host-list, host, host-unhost, proposal-list, proposal-create and sync-stats.
- **UI:** A hosting tab with an inbox.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:315` to `:420`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:315` to `:420`
- **Baseline:** `[x]` exists, error text rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
