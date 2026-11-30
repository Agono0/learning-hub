# 12.99 Channel panel collections and notices

Repo facts checked at commit 37105ab by reading apps/web/src/components/ShareChannelsPanel.tsx in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1050 Collection list rows

- **Parent / sub-features:** parent HIS-1040, children HIS-1050.1 to HIS-1050.2
- **What it does:** States what the Collections tab lists.
- **Rules and edge cases:**
  1. Each stored collection shows its title, id, owner handle and channel count.
  2. Each row has a Delete button.
  3. With none the tab says No collections stored yet.
  4. Delete shows a notice and reloads the list, with no confirmation.
  5. A deleted collection cannot be brought back (proposal: confirm first).
  6. A test asserts the empty text and the delete.
- **Data:** collections.
- **API and events:** action collection-delete.
- **UI:** a list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1040
- **Acceptance:**
  - [ ] No confirm.
  - [ ] No undo.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the collections tab renders this.
- **Arabic and RTL:** Titles may be Arabic.

### HIS-1051 Picking hosted channels

- **Parent / sub-features:** parent HIS-1050, children HIS-1051.1 to HIS-1051.2
- **What it does:** States how the new collection form picks.
- **Rules and edge cases:**
  1. The form lists hosted channels with a check box and the version.
  2. With none hosted it says to host channels first.
  3. A pick is a channel id; the manifest is fetched when saving.
  4. A channel unhosted after the pick is skipped by the save.
  5. The version shown is from the list, not the saved manifest.
  6. A test asserts the empty text.
- **Data:** picks.
- **API and events:** host-get.
- **UI:** a list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1050
- **Acceptance:**
  - [ ] Fetched on save.
  - [ ] Skip unhosted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the form renders this and saveNewCollection fetches.
- **Arabic and RTL:** None.

### HIS-1052 What a saved collection freezes

- **Parent / sub-features:** parent HIS-1050, children HIS-1052.1 to HIS-1052.2
- **What it does:** States that a collection copies manifests.
- **Rules and edge cases:**
  1. A collection stores the full manifests at the time of saving.
  2. A later version of a hosted channel is not in the collection.
  3. Importing it subscribes at the stored version, not the latest.
  4. The collection has updatedAt set at save and no change after.
  5. Refreshing a collection is not built (proposal: a refresh action).
  6. A test asserts that a later host publish does not change the stored copy.
- **Data:** collection record.
- **API and events:** collection-save.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1050
- **Acceptance:**
  - [ ] Frozen copy.
  - [ ] No refresh.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] saveNewCollection stores the fetched manifests; the db copy was not read.
- **Arabic and RTL:** None.

### HIS-1053 Import notice counts

- **Parent / sub-features:** parent HIS-1050, children HIS-1053.1 to HIS-1053.2
- **What it does:** States the import message.
- **Rules and edge cases:**
  1. The notice reads Collection and the title, imported, and the count subscribed to new channels.
  2. When some existed it adds how many were already present.
  3. If the store failed the notice says Could not store that collection and nothing is subscribed.
  4. The collection list reloads after success.
  5. A collection with zero channels imports with 0 new.
  6. A test asserts the three texts.
- **Data:** notice.
- **API and events:** collection-save.
- **UI:** a notice.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1050
- **Acceptance:**
  - [ ] Three texts.
  - [ ] Zero ok.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] importCollection builds this message.
- **Arabic and RTL:** Counts follow the locale digits.

### HIS-1054 Parse failures in the panel

- **Parent / sub-features:** parent HIS-1050, children HIS-1054.1 to HIS-1054.2
- **What it does:** States which inputs can throw on bad text.
- **Rules and edge cases:**
  1. Create, Subscribe, Merge update, Submit proposal, Host channel and Import collection each parse pasted JSON.
  2. The code has no try block around those parses.
  3. A bad paste can leave the notice empty with no sign of what failed, unless a caller catches it.
  4. Showing the parse error in the notice is proposed.
  5. The update preview is the one place that catches a parse error and shows nothing.
  6. A test documents a bad paste.
- **Data:** none.
- **API and events:** JSON.parse.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1050
- **Acceptance:**
  - [ ] No try.
  - [ ] Preview safe.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the panel functions have no catch; the caller of onClick handlers was not read.
- **Arabic and RTL:** None.

### HIS-1055 One notice for every action

- **Parent / sub-features:** parent HIS-1050, children HIS-1055.1 to HIS-1055.2
- **What it does:** States that messages do not stack.
- **Rules and edge cases:**
  1. Each action clears the notice and sets its own.
  2. Only the last message is visible.
  3. Messages are not kept anywhere, so a member cannot review earlier results.
  4. Switching tabs does not clear the notice.
  5. A short log of the last results is proposed.
  6. A test asserts that a second action replaces the first notice.
- **Data:** notice state.
- **API and events:** none.
- **UI:** a callout.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1050
- **Acceptance:**
  - [ ] Last only.
  - [ ] Not cleared by tab.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] notice is one useState and setTab does not reset it.
- **Arabic and RTL:** None.
