# 21.58 Share channels panel: collections, analytics, invites and decisions

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/src/components/ShareChannelsPanel.tsx` lines 420 to 640 (collection save, collection import, delete, analytics, invite, proposal decision, tabs, and the start of the subscriptions list). Lines 640 to 1117 and the component tests were not read or run. The server route behind each action was not read in this pass. Findings: importing a collection parses the pasted JSON with no try block and no schema check on the client, so bad text throws inside the handler; imported channel content becomes local content with no hash check on the client; collection ids and owner handles are free text; the collection timestamps use the device clock; delete has no confirmation.

### SOC-2604 Collection save from hosted channels

- **Parent / sub-features:** SOC-2491
- **What it does:** A collection is saved from the manifests of picked hosted channels.
- **Rules and edge cases:**
  - 1. Each picked channel id is fetched with a host get action and its manifest is collected.
  - 2. A channel that fails to fetch is skipped without a message, a finding.
  - 3. With no manifest collected the notice says to pick at least one hosted channel and nothing is saved.
  - 4. The collection holds the schema name, an id, a title, an empty description, the owner handle, created and updated times and the manifests.
  - 5. Both times are the device clock at the moment of saving.
  - 6. The id, title and owner handle come from free text inputs.
  - 7. On success the notice gives the id and the channel count and the inputs are cleared.
  - 8. A test asserts the empty pick notice and the schema string.
- **Data:** none.
- **API and events:** a share channels route call.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:410` to `:445`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:410` to `:445`
- **Baseline:** `[x]` exists, skipped channel notice `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2605 Collection import parsing

- **Parent / sub-features:** SOC-2491
- **What it does:** A pasted collection is parsed and stored.
- **Rules and edge cases:**
  - 1. The pasted text is parsed as JSON with no try block, so bad text throws out of the handler and no notice shows, a finding.
  - 2. The parsed value is cast to the collection type with no check, a finding.
  - 3. The parsed value is sent to a save action and a failure shows a notice that it could not be stored.
  - 4. The server is expected to validate the schema, and that was not read here.
  - 5. Collection size has no limit on the client.
  - 6. The proposal is to parse in a try block, to check the schema name and to show the error.
  - 7. The pasted text is cleared only after success.
  - 8. A test asserts a non JSON paste shows a notice once the proposal is built.
- **Data:** none.
- **API and events:** none.
- **UI:** A paste box with an error line.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:447` to `:456`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:447` to `:456`
- **Baseline:** `[~]` defect, server check `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2606 Collection import subscriptions

- **Parent / sub-features:** SOC-2491
- **What it does:** Every new channel in a collection becomes a local subscription.
- **Rules and edge cases:**
  - 1. Channels already subscribed are skipped by channel id.
  - 2. For a new channel the last version's items become local items.
  - 3. Each local item keeps the channel content, the revision and a copy as local content with empty learner state.
  - 4. The local version is the manifest's current version.
  - 5. The content is taken from the pasted file with no hash or signature check on the client in these lines, a finding.
  - 6. The new list is saved to local storage and shown.
  - 7. The notice counts new subscriptions and already present ones.
  - 8. A test asserts a channel already present is not added again.
- **Data:** local subscription records.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:457` to `:488`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:457` to `:488`
- **Baseline:** `[x]` exists, content check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2607 Collection delete

- **Parent / sub-features:** SOC-2491
- **What it does:** A collection can be deleted from the list.
- **Rules and edge cases:**
  - 1. The call sends a collection delete action with the id.
  - 2. There is no confirmation step, a finding.
  - 3. The notice says the collection id was deleted whatever the server answered, a finding.
  - 4. The collection list is refreshed after.
  - 5. Subscriptions made from the collection stay, which is not stated on the screen.
  - 6. The proposal is a confirm step and a line that says subscriptions stay.
  - 7. The id is free text from earlier.
  - 8. A test asserts the notice and the refresh.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:490` to `:496`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:490` to `:496`
- **Baseline:** `[~]` result ignored, confirm `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2608 Channel analytics load

- **Parent / sub-features:** SOC-2491
- **What it does:** A host can load analytics for one hosted channel.
- **Rules and edge cases:**
  - 1. The call sends a host analytics action with the channel id.
  - 2. A failed answer or a missing analytics body gives a notice that it could not load.
  - 3. A good answer is stored under the channel id.
  - 4. The analytics view holds counts, and the fields were not read in these lines.
  - 5. The view must not show learner names, which must be checked in the server, a finding for the privacy rule.
  - 6. Counts for a small audience can identify a person, so a minimum count rule is a proposal.
  - 7. The result stays in page state only.
  - 8. A test asserts the failed notice.
- **Data:** none.
- **API and events:** none.
- **UI:** An analytics block.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:498` to `:509`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:498` to `:509`
- **Baseline:** `[x]` exists, privacy check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2609 Invite issue

- **Parent / sub-features:** SOC-2491
- **What it does:** A host can issue an invite token for a channel.
- **Rules and edge cases:**
  - 1. The call needs a chosen channel and an invite secret typed by the host.
  - 2. The call sends the channel id and the secret.
  - 3. No token in the answer gives a notice that the token could not be issued.
  - 4. A token is shown in the page and the secret input is cleared.
  - 5. The token is state in the page and is lost on reload, so the host must copy it, a finding.
  - 6. The secret is sent in the request body to the local route.
  - 7. How long the token lives was not read here.
  - 8. A test asserts the secret is cleared after success.
- **Data:** none.
- **API and events:** none.
- **UI:** An invite form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:511` to `:527`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:511` to `:527`
- **Baseline:** `[x]` exists, token life `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2610 Proposal decision and tabs

- **Parent / sub-features:** SOC-2491
- **What it does:** A host accepts or declines a change proposal and the panel has six tabs.
- **Rules and edge cases:**
  - 1. The decision is accept or decline and is sent with the proposal id.
  - 2. A failure shows the server error or a default notice.
  - 3. An accept shows the new channel version in the notice.
  - 4. A decline shows a short notice.
  - 5. The proposal list and the hosted list are refreshed after.
  - 6. The tabs are subscriptions, publish, subscribe, apply update, hosting and collections.
  - 7. A conflict badge counts item conflicts on each subscription.
  - 8. A test asserts the notice for accept and for decline.
- **Data:** none.
- **API and events:** none.
- **UI:** A decision pair and six tabs.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:529` to `:588`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:529` to `:588`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
