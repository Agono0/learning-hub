# 09.158 Channel panel local flows

Repo facts checked at commit 37105ab by reading apps/web/src/components/ShareChannelsPanel.tsx lines 1 to 640. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1610 Panel tabs and notice line

- **Parent / sub-features:** parent COL-1590, children COL-1610.1 to COL-1610.2
- **What it does:** States the layout of the channel panel.
- **Rules and edge cases:**
  1. The panel has six tabs: My subscriptions, Publish, Subscribe, Apply update, Hosting and Collections.
  2. The default tab is My subscriptions.
  3. Opening Hosting loads the hosted list; opening Collections loads the collection list and the hosted list.
  4. One notice line above the tabs shows the last message and is cleared at the start of each action.
  5. With no subscriptions the first tab says to paste a manifest under Subscribe.
  6. A test asserts the tab list and the notice reset.
- **Data:** component state.
- **API and events:** ShareChannelsPanel.
- **UI:** tabs and callout.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Six tabs.
  - [ ] One notice.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] ShareChannelsPanel.tsx 1-640 read.
- **Arabic and RTL:** Tabs follow the reading direction.

### COL-1611 Publish form defaults

- **Parent / sub-features:** parent COL-1610, children COL-1611.1 to COL-1611.2
- **What it does:** States what the Publish tab fixes for the member.
- **Rules and edge cases:**
  1. The form takes a channel id, title, author handle, visibility and an items JSON text.
  2. The content type is always deck and the changelog is always Initial publication.
  3. The result is a manifest shown as text for the member to copy.
  4. The notice says the channel was created at version 1.
  5. Items that are not valid JSON throw from the parse and the panel has no try block there (proposal: show the parse error).
  6. A test asserts the fixed type and changelog.
- **Data:** manifest text.
- **API and events:** action create.
- **UI:** a manifest.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Deck only.
  - [ ] Parse not guarded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] createCh has no parse guard; a caller catch was not read.
- **Arabic and RTL:** Defaults are English.

### COL-1612 Subscribe by pasted manifest

- **Parent / sub-features:** parent COL-1610, children COL-1612.1 to COL-1612.2
- **What it does:** States what the Subscribe tab does and skips.
- **Rules and edge cases:**
  1. It parses the pasted manifest and seeds local items from the latest version.
  2. It does not verify checksums and does not check the visibility gate or an invite token.
  3. It stores the optional host URL when one is typed.
  4. It writes only to localStorage; the database is not touched.
  5. A pasted manifest of an existing channel replaces the stored record, so local edits and learner state in the old record are lost.
  6. A test asserts that re subscribing resets learner state (current behavior).
- **Data:** stored record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] No verify.
  - [ ] Overwrites.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] subscribe() builds the record directly and filters the old one out.
- **Arabic and RTL:** None.

### COL-1613 Apply update by pasted manifest

- **Parent / sub-features:** parent COL-1610, children COL-1613.1 to COL-1613.2
- **What it does:** States what the Apply update tab does.
- **Rules and edge cases:**
  1. It needs a subscription with the same channel id; otherwise the notice says to subscribe first.
  2. If the pasted current version is not above the local version the notice says nothing to apply.
  3. It sends only the latest version of the pasted manifest to the apply action, not every pending version.
  4. Skipped versions in between never run their merge (proposal: use apply-all).
  5. The saved record keeps the new manifest and items but drops the stored host URL and invite token.
  6. A test asserts that a two version jump applies only the last version.
- **Data:** stored record.
- **API and events:** action apply.
- **UI:** merge result.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Latest only.
  - [ ] Host dropped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] applyUpdate does this.
- **Arabic and RTL:** None.

### COL-1614 Conflict badge and accept

- **Parent / sub-features:** parent COL-1610, children COL-1614.1 to COL-1614.2
- **What it does:** States how a conflict is detected in the panel.
- **Rules and edge cases:**
  1. An item counts as conflicting when it has channel content and that content differs from the local content.
  2. The test compares the two JSON texts, so a different key order counts as a difference.
  3. The subscription row shows the count in a badge.
  4. Accepting the channel version on one item calls the engine accept for that item in the expanded channel.
  5. Nothing happens if no channel row is expanded.
  6. A test asserts the key order case.
- **Data:** local items.
- **API and events:** acceptChannelVersion.
- **UI:** badge.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Text compare.
  - [ ] Needs expanded row.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] itemConflicts and resolveConflict do this.
- **Arabic and RTL:** Counts follow the locale digits.

### COL-1615 Sync health on the roster

- **Parent / sub-features:** parent COL-1610, children COL-1615.1 to COL-1615.2
- **What it does:** States what the Sync health link shows.
- **Rules and edge cases:**
  1. The link asks the sync-stats action for that channel and shows total syncs, updated, already current and failed.
  2. It adds the last sync time cut to 16 characters with T replaced by a space, and the last error when there is one.
  3. The stats come from the database log, which web subscriptions in localStorage never write.
  4. So a web only subscription shows zero syncs.
  5. The panel shows the block only when its row is expanded.
  6. A test asserts the time cut.
- **Data:** sync stats.
- **API and events:** action sync-stats.
- **UI:** text block.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] From the db log.
  - [ ] Zero for web subs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the panel and COL-1595 show this split.
- **Arabic and RTL:** The time is shown as typed, not localized.
