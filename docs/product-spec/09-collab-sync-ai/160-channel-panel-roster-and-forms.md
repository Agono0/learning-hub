# 09.160 Channel panel roster and forms

Repo facts checked at commit 37105ab by reading apps/web/src/components/ShareChannelsPanel.tsx lines 640 to 900. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1630 Roster row

- **Parent / sub-features:** parent COL-1610, children COL-1630.1 to COL-1630.2
- **What it does:** States what one subscription row shows.
- **Rules and edge cases:**
  1. The row shows the title, then author handle, item count and local version.
  2. A badge shows the conflict count when it is above 0, and another shows link or invite.
  3. The whole row toggles expansion; the Sync health link does not toggle it.
  4. Only one row is expanded at a time.
  5. The expanded row lists local items by title.
  6. A test asserts the toggle and the single expansion.
- **Data:** component state.
- **API and events:** ShareChannelsPanel.
- **UI:** a row.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] One expanded.
  - [ ] Two badges.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the subscriptions tab renders this.
- **Arabic and RTL:** Row text flips right to left; the handle stays Latin.

### COL-1631 Expanded item list limit

- **Parent / sub-features:** parent COL-1630, children COL-1631.1 to COL-1631.2
- **What it does:** States the cap on the item list.
- **Rules and edge cases:**
  1. Only the first 50 items are listed.
  2. Beyond 50 a last line says and N more items.
  3. A conflicting item shows a Take publisher version button.
  4. The item key is the channel item id, or the word mine and the title for learner made items.
  5. Two learner made items with the same title share a key (proposal: use the position).
  6. A test asserts the 50 cap and the more line.
- **Data:** local items.
- **API and events:** ShareChannelsPanel.
- **UI:** a list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1630
- **Acceptance:**
  - [ ] Cap 50.
  - [ ] Duplicate key risk.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] slice(0, 50) and the mine key are in the render.
- **Arabic and RTL:** Long titles are cut by CSS.

### COL-1632 Publish tab fields

- **Parent / sub-features:** parent COL-1610, children COL-1632.1 to COL-1632.2
- **What it does:** States the form controls.
- **Rules and edge cases:**
  1. The fields are Channel id, Title, Your public handle, an invite-only checkbox and an items JSON box.
  2. Unchecked means anyone with the manifest can subscribe.
  3. The label of the JSON box shows an example item with front and back.
  4. Create channel runs the create action.
  5. The created manifest shows in a box labelled to copy, which cannot be edited.
  6. A test asserts the checkbox maps to invite and link.
- **Data:** form state.
- **API and events:** ShareChannelsPanel.
- **UI:** a form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Five inputs.
  - [ ] Read only output.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the publish tab renders this.
- **Arabic and RTL:** Inputs accept right to left text.

### COL-1633 Subscribe tab fields

- **Parent / sub-features:** parent COL-1610, children COL-1633.1 to COL-1633.2
- **What it does:** States the Subscribe form.
- **Rules and edge cases:**
  1. The fields are a manifest JSON box and an optional Host URL.
  2. The URL label says it enables update checks.
  3. The placeholder shows an example URL.
  4. There is no invite token field, so an invite channel cannot be subscribed with a token through this tab.
  5. The button runs the local subscribe of COL-1612.
  6. A test asserts that no token field exists.
- **Data:** form state.
- **API and events:** ShareChannelsPanel.
- **UI:** a form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] No token field.
  - [ ] Host optional.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the subscribe tab renders only two fields.
- **Arabic and RTL:** URLs stay left to right.

### COL-1634 Update preview line

- **Parent / sub-features:** parent COL-1610, children COL-1634.1 to COL-1634.2
- **What it does:** States the preview shown before merging.
- **Rules and edge cases:**
  1. When the pasted manifest matches a subscription, a line shows added, changed and removed counts.
  2. The counts compare the last version of the stored manifest with the last version of the pasted one.
  3. The line says removed items are kept locally.
  4. If the text does not parse or no subscription matches, no line shows.
  5. The preview is recomputed on each render and parses the text several times (proposal: memoize).
  6. A test asserts the line for a one item change.
- **Data:** manifests.
- **API and events:** diffVersions.
- **UI:** a callout.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Latest vs latest.
  - [ ] No line on error.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] pendingDiff and the update tab do this.
- **Arabic and RTL:** Counts follow the locale digits.

### COL-1635 Merge result callout

- **Parent / sub-features:** parent COL-1610, children COL-1635.1 to COL-1635.2
- **What it does:** States the result text of a merge.
- **Rules and edge cases:**
  1. The button is labelled Merge update.
  2. The result lists added, updated, kept locally and conflicts, with the conflict ids in brackets when there are any.
  3. It ends with Now at version and the number.
  4. The callout is a warning when conflicts are above 0 and a success otherwise.
  5. The callout stays until the next action clears it.
  6. A test asserts the tone per case.
- **Data:** merge result.
- **API and events:** ShareChannelsPanel.
- **UI:** a callout.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Two tones.
  - [ ] Ids listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the update tab renders this.
- **Arabic and RTL:** None.
