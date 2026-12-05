# 21.60 Share channels panel: proposals and collections

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/src/components/ShareChannelsPanel.tsx` lines 900 to 1117 (proposal list, decide buttons, propose form, host by manifest, collections tab). The component functions (submit, decide, host, save, import, remove) and tests were not read or run. Findings: decline has no badge colour of its own; the decide buttons do not disable while a call runs; no confirmation for decide, delete or the multi channel import; the handle fields are typed by hand; status and count words are English only.

### SOC-2619 Proposal list rows

- **Parent / sub-features:** SOC-2491
- **What it does:** Each channel can list change proposals with author, base version, change count and status.
- **Rules and edge cases:**
  - 1. An empty list shows the line No proposals yet.
  - 2. A row shows the title, author handle, base version and the number of changes.
  - 3. An accepted proposal also shows the version it was accepted as.
  - 4. A note, when present, shows under the row.
  - 5. The status badge uses accent for open, success for accepted and neutral for anything else, so declined has no colour of its own, a finding.
  - 6. The status word is shown as raw English, a finding for the Arabic pass.
  - 7. Each row has a test id built from the proposal id.
  - 8. A test asserts the three badge tones and the accepted version text.
- **Data:** none.
- **API and events:** none.
- **UI:** A proposals list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:900` to `:935`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:900` to `:935`
- **Baseline:** `[x]` exists, status label `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2620 Accept and decline buttons

- **Parent / sub-features:** SOC-2491
- **What it does:** Only open proposals show Accept and Decline, and both call one decide function.
- **Rules and edge cases:**
  - 1. Accept and Decline show only when the status is open.
  - 2. Accept calls the decide function with accept and Decline with decline.
  - 3. The buttons do not disable while the call runs, so a double click can send twice, a finding.
  - 4. No confirmation is asked for either choice, a finding.
  - 5. Any viewer of the row sees the buttons; whether the server checks the owner was not read here and is [unverified].
  - 6. After a decision the row status depends on a reload that this block does not show.
  - 7. The decide function was not read in this lane pass and is not described here.
  - 8. A test asserts the buttons are absent for accepted and declined rows.
- **Data:** none.
- **API and events:** none.
- **UI:** Two buttons.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:936` to `:955`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:936` to `:955`
- **Baseline:** `[x]` exists, guard `[ ]`, confirm `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2621 Propose changes form

- **Parent / sub-features:** SOC-2491
- **What it does:** A form lets a person submit a proposal with a handle, title, note and operations JSON.
- **Rules and edge cases:**
  - 1. The form has four fields: handle, title, optional note and operations JSON.
  - 2. The operations field is a text area of four rows with one example in its label.
  - 3. The example shows an upsert of an item and a remove by item id.
  - 4. Submit calls one submit function; its validation was not read here and is [unverified].
  - 5. The handle is typed by hand and is not bound to the signed in person, a finding.
  - 6. Invalid JSON handling is not visible in this block.
  - 7. The label is a long English sentence with code, a finding for the Arabic pass.
  - 8. A test asserts the four fields and the submit call.
- **Data:** none.
- **API and events:** none.
- **UI:** A form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:960` to `:990`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:960` to `:990`
- **Baseline:** `[x]` exists, validation `[~]`, field help `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2622 Host a channel by manifest text

- **Parent / sub-features:** SOC-2491
- **What it does:** The bottom of the channels tab takes a manifest JSON and hosts the channel.
- **Rules and edge cases:**
  - 1. The area is a text area of five rows labelled Channel manifest JSON.
  - 2. The Host channel button calls one host function.
  - 3. The block sits under the channel list and shows even when the list is empty.
  - 4. The text is not cleared by this block after a host, which is [unverified] in the function.
  - 5. A pasted manifest is data; the block does not run any text in it.
  - 6. No size limit is shown in the block, a finding.
  - 7. The heading says a channel you published, though any pasted manifest is accepted by this block, a finding.
  - 8. A test asserts the button calls the host function with the typed text.
- **Data:** none.
- **API and events:** none.
- **UI:** A text area and button.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1000` to `:1013`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1000` to `:1013`
- **Baseline:** `[x]` exists, limit `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2623 Collections tab list

- **Parent / sub-features:** SOC-2491
- **What it does:** The collections tab lists stored collections with id, owner, channel count and a delete button.
- **Rules and edge cases:**
  - 1. The tab opens with a heading and a line that a collection bundles manifests into one portable JSON.
  - 2. An empty list shows No collections stored yet.
  - 3. A row shows the title, the id, the owner handle and the channel count.
  - 4. Delete calls one remove function with the id and asks no confirmation, a finding.
  - 5. The row test id is built from the collection id.
  - 6. The channel count word is fixed English with a bracket plural, a finding.
  - 7. The list has no paging or search, a finding.
  - 8. A test asserts the empty text, the row line and the delete call.
- **Data:** none.
- **API and events:** none.
- **UI:** A list with delete buttons.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1014` to `:1048`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1014` to `:1048`
- **Baseline:** `[x]` exists, confirm `[ ]`, paging `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2624 New collection from hosted channels

- **Parent / sub-features:** SOC-2491
- **What it does:** A form builds a collection from channels the person hosts, picked by checkbox.
- **Rules and edge cases:**
  - 1. The form has fields for collection id, title and handle.
  - 2. Hosted channels show as a checkbox list with title and current version.
  - 3. With no hosted channels the form says to host channels on the Hosting tab first.
  - 4. Checking adds the channel id to the pick list and unchecking removes it.
  - 5. Each checkbox has a test id built from the channel id.
  - 6. Save collection calls one save function; whether it needs at least one pick was not read and is [unverified].
  - 7. The id is typed by hand, so a clash with an existing id is possible and its handling is [unverified].
  - 8. A test asserts pick and unpick change the list passed to save.
- **Data:** none.
- **API and events:** none.
- **UI:** A form with checkboxes.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1049` to `:1097`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1049` to `:1097`
- **Baseline:** `[x]` exists, validation `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2625 Import a collection JSON

- **Parent / sub-features:** SOC-2491
- **What it does:** The bottom of the collections tab imports a collection JSON and subscribes to every channel in it.
- **Rules and edge cases:**
  - 1. The block is a five row text area labelled Collection JSON and one button.
  - 2. The button text is Import and subscribe, which states the side effect.
  - 3. The button calls one import function.
  - 4. One click subscribes to many channels with no preview of the list, a finding.
  - 5. No count or confirm step shows before the subscribe, a finding.
  - 6. The import function was not read in this pass; failure of one channel among many is [unverified].
  - 7. A pasted collection is data and the block does not run any text in it.
  - 8. A test asserts the button calls import with the typed text.
- **Data:** none.
- **API and events:** none.
- **UI:** A text area and button.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1098` to `:1113`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:1098` to `:1113`
- **Baseline:** `[x]` exists, preview `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
