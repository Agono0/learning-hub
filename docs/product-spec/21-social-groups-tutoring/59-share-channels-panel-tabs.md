# 21.59 Share channels panel: items, tabs, hosting and analytics

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/src/components/ShareChannelsPanel.tsx` lines 640 to 900 (subscription item list, publish tab, subscribe tab, update tab, hosting tab with invite and analytics blocks). Lines 900 to 1117 (proposal list and the rest) and the component tests were not read or run. Findings: the analytics block lists top contributors by handle with accepted counts, which is a ranking of people; the item list is cut at fifty with no way to see the rest; a list key falls back to a title text that can repeat; unhost has no confirmation in the lines read; the publish form takes items as typed JSON with no field help beyond one example; the invite secret minimum is stated in a label and its check was not seen.

### SOC-2611 Subscription item list

- **Parent / sub-features:** SOC-2491
- **What it does:** An expanded subscription shows up to fifty items with a conflict button.
- **Rules and edge cases:**
  - 1. The list shows the first fifty local items and a line that says how many more.
  - 2. The remaining items cannot be reached from this screen, a finding.
  - 3. An item has a conflict when the channel content is not null and its JSON text differs from the local content.
  - 4. The compare is by JSON text, so key order alone makes a false conflict, a known finding.
  - 5. A conflict row shows a button to take the publisher version.
  - 6. The row key is the channel item id or a text made from the title for local items, which can repeat, a finding.
  - 7. The title comes from a helper that was not read.
  - 8. A test asserts the fifty cap and the false conflict case.
- **Data:** none.
- **API and events:** none.
- **UI:** An item list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:644` to `:681`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:644` to `:681`
- **Baseline:** `[x]` exists, paging `[ ]`, key `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2612 Sync health block

- **Parent / sub-features:** SOC-2491
- **What it does:** The subscription header can show sync counts and the last error.
- **Rules and edge cases:**
  - 1. The block shows total syncs, updated, already current and failed counts.
  - 2. It shows the last sync time cut to minutes, with a space for the T.
  - 3. It shows the last error in a warning colour when one exists.
  - 4. The last error text comes from the server and may be English only, a finding.
  - 5. The block shows only when the row is expanded and stats exist.
  - 6. The sync health link stops the click from toggling the row.
  - 7. A test id is set for each channel.
  - 8. A test asserts the time format.
- **Data:** none.
- **API and events:** none.
- **UI:** A sync line.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:617` to `:643`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:617` to `:643`
- **Baseline:** `[x]` exists, error text `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2613 Publish tab form

- **Parent / sub-features:** SOC-2491
- **What it does:** A creator publishes a channel from typed fields.
- **Rules and edge cases:**
  - 1. The fields are a channel id, a title, a public handle, an invite only checkbox and an items text.
  - 2. The checkbox sets the visibility to invite or link.
  - 3. The label says that without it anyone with the manifest can subscribe.
  - 4. The items field is raw JSON with one example in its label.
  - 5. The create button calls the create function and a manifest text is shown to copy.
  - 6. The manifest text area has no change handler, so it is read only in effect.
  - 7. The public handle is free text and not tied to an account, a finding.
  - 8. A test asserts the visibility values.
- **Data:** none.
- **API and events:** none.
- **UI:** A publish form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:683` to `:719`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:683` to `:719`
- **Baseline:** `[x]` exists, handle tie `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2614 Subscribe tab form

- **Parent / sub-features:** SOC-2491
- **What it does:** A learner pastes a manifest and may add a host address.
- **Rules and edge cases:**
  - 1. The manifest is pasted into a text area with a short example start.
  - 2. The host address is optional and turns on update checks.
  - 3. The subscribe button calls the subscribe function.
  - 4. Updates are checked against the host address the manifest creator or the learner typed, so a hostile address could be used, a finding for the outbound fetch rules.
  - 5. The proposal is to show the host name and ask once before the first fetch.
  - 6. The paste is not checked in these lines.
  - 7. The same JSON handling issues as the collection paste apply, unverified.
  - 8. A test asserts the button calls subscribe once.
- **Data:** none.
- **API and events:** none.
- **UI:** A subscribe form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:721` to `:739`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:721` to `:739`
- **Baseline:** `[x]` exists, host notice `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2615 Update tab and merge summary

- **Parent / sub-features:** SOC-2491
- **What it does:** A pasted newer manifest is merged without overwriting local work.
- **Rules and edge cases:**
  - 1. The text says notes, progress and scheduling are never overwritten and conflicting edits stay local and are listed.
  - 2. A pending diff line shows counts of added, changed and removed, and removed items are kept locally.
  - 3. The merge button calls the apply update function.
  - 4. The summary shows added, updated, kept, conflict counts, the conflict ids and the new version.
  - 5. The summary tone is warning when there are conflicts and success otherwise.
  - 6. The pasted text and the apply path drop the host address and invite token, a known finding from an earlier file.
  - 7. A learner cannot undo a merge in the lines read, a finding.
  - 8. A test asserts the tone for zero and for two conflicts.
- **Data:** none.
- **API and events:** none.
- **UI:** A merge summary.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:741` to `:785`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:741` to `:785`
- **Baseline:** `[x]` exists, undo `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2616 Hosting list and actions

- **Parent / sub-features:** SOC-2491
- **What it does:** Hosted channels have five actions.
- **Rules and edge cases:**
  - 1. The tab explains that hosted channels can be fetched over HTTP and accept proposals.
  - 2. An empty list says no channels are hosted yet.
  - 3. Each row shows the title, the id and the current version.
  - 4. The actions are browse, invite, analytics, proposals and unhost.
  - 5. Browse links to a detail page with the id encoded.
  - 6. Unhost is a plain button with no confirmation in the lines read, a finding.
  - 7. The invite button toggles the invite panel for that channel.
  - 8. A test asserts the five actions and the encoded link.
- **Data:** none.
- **API and events:** none.
- **UI:** A hosted list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:787` to `:850`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:787` to `:850`
- **Baseline:** `[x]` exists, confirm `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2617 Invite panel text

- **Parent / sub-features:** SOC-2491
- **What it does:** The invite panel issues a token from a secret.
- **Rules and edge cases:**
  - 1. The text says rotating the secret invalidates every outstanding token.
  - 2. The secret label says minimum eight characters.
  - 3. Whether the button is disabled below eight was not seen, a finding to check.
  - 4. The token shows in a success box with a note to copy it now because it is not stored.
  - 5. The token is selectable text and has no copy button, a finding.
  - 6. The secret is a visible text field and not a password field, a finding for shoulder surfing.
  - 7. Opening another channel's panel clears the token.
  - 8. A test asserts the token clears when the panel toggles.
- **Data:** none.
- **API and events:** none.
- **UI:** An invite panel.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:851` to `:879`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:851` to `:879`
- **Baseline:** `[x]` exists, min length `[ ]`, field type `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2618 Analytics block and contributors

- **Parent / sub-features:** SOC-2491
- **What it does:** Analytics shows churn and the top contributors by handle.
- **Rules and edge cases:**
  - 1. The first line shows the version, the item count, the lifetime added, removed and changed counts and the churn rate as a rounded percent.
  - 2. The second line shows the proposal totals split into open, accepted and declined.
  - 3. When contributors exist it adds a top list of handle and accepted count.
  - 4. That list ranks people by accepted proposals, which conflicts with the no ranking rule, a finding to settle.
  - 5. The proposal is to show the total accepted count only, with no names.
  - 6. Handles are public handles chosen by the contributor, so the privacy risk is lower than for real names.
  - 7. The list order comes from the server.
  - 8. A test asserts the percent rounding and that the top list can be hidden.
- **Data:** none.
- **API and events:** none.
- **UI:** An analytics block without names.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:880` to `:900`
- **Dependencies:** SOC-2491
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/src/components/ShareChannelsPanel.tsx`:`:880` to `:900`
- **Baseline:** `[x]` exists, ranking rule `[ ]` to settle.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
