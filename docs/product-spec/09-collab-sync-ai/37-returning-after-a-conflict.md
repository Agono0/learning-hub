# 09.37 Returning to a page after a conflict

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`), HIS-040 (conflicts are shown, never dropped), HIS-260 (every conflict leaves a record), HIS-261 (the learner's conflict list), COL-173 (a page that changes while you are away), COL-211 (a member's private layer). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member closes a laptop mid-edit and comes back to a page two people changed. The conflict record exists and the resolution is done, but the return itself has no stated shape: what opens, what is marked and what the member is asked. These entries define that return.

### COL-400 What opens when a member returns to a conflicted page

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-400.1 to COL-400.3
- **What it does:** Opens the page at its current state with a single banner naming the conflicts resolved while the member was away.
- **Rules and edge cases:**
  1. The page opens at the current content, never at the member's last local copy.
  2. A banner names the count of conflicts resolved on this page since the member's last visit, with a link to the conflict list (HIS-261).
  3. A conflict that kept the member's own version is stated separately from one that kept another version.
  4. The banner is dismissible and does not return for the same set of conflicts.
  5. A page with no conflicts opens with no banner.
  6. A test asserts the two counts and that the banner does not reappear after dismissal.
- **Data:** reads the conflict records; no new table.
- **API and events:** page read includes the counts; no new event.
- **UI:** one banner above the page with the two counts and a link.
- **Repo placement:** `packages/core/src/conflict-return/banner.ts` (new); page component.
- **Dependencies:** HIS-260, HIS-261, COL-173.
- **Acceptance:**
  - [ ] The page opens at current content.
  - [ ] The banner names two counts.
  - [ ] Dismissal is remembered.
  - [ ] No conflicts means no banner.
- **Test plan:** unit tests over the counts; a dismissal test; a component test.
- **Sources:** none external.
- **Baseline:** [ ] No return banner exists; the conflict list is the only surface.
- **Arabic and RTL:** The banner sentence is Arabic-ready with Western digits.

### COL-401 Showing where the member's text went

- **Parent / sub-features:** parent COL-400, children COL-401.1 to COL-401.2
- **What it does:** Marks the blocks that changed during the member's absence, so they can find their own words or their replacement.
- **Rules and edge cases:**
  1. Each block changed by a resolved conflict carries a marker for 7 days (proposal).
  2. The marker states one of: your text kept, your text replaced, your text kept as a version.
  3. Opening the marker shows the record for that block, with both texts where they survive (HIS-262).
  4. A marker inside a block the member cannot read is not shown (COL-211).
  5. The markers are per member, so two members see different markers on the same page.
  6. A test asserts the three marker kinds and the per-member difference.
- **Data:** per-member marker state; no new table.
- **API and events:** page read includes markers for the reader.
- **UI:** a marker in the block gutter with a popover.
- **Repo placement:** `packages/core/src/conflict-return/markers.ts` (new).
- **Dependencies:** COL-400, HIS-262, COL-211.
- **Acceptance:**
  - [ ] Markers last 7 days.
  - [ ] Three kinds are distinguished.
  - [ ] Markers are per member.
  - [ ] A hidden block has no marker.
- **Test plan:** unit tests per kind; a per-member test; a privacy test.
- **Sources:** none external; the 7-day marker window is our proposal.
- **Baseline:** [ ] No per-block marker exists for a member returning to a changed page.
- **Arabic and RTL:** Marker labels are Arabic-ready; block text keeps its own direction.

### COL-402 When the member's text was kept as a version

- **Parent / sub-features:** parent COL-400, children COL-402.1 to COL-402.2
- **What it does:** Offers one action to bring a kept version back, and states what that does to the current content.
- **Rules and edge cases:**
  1. The action restores the member's version as a new version, never as an overwrite (HIS-021).
  2. The confirmation names the block and the time of the kept version.
  3. A restore of a kept version notifies the page's other editors once (HIS-344).
  4. A member who can no longer edit the page sees the version read-only and no action.
  5. A kept version that expired under retention shows the expired state with no action (HIS-022).
  6. A test asserts the new-version behaviour and the expired state.
- **Data:** none.
- **API and events:** `POST /api/pages/:id/versions/:versionId/restore`.
- **UI:** a restore action in the marker popover.
- **Repo placement:** `packages/core/src/conflict-return/restore.ts` (new).
- **Dependencies:** COL-401, HIS-021, HIS-344, HIS-022.
- **Acceptance:**
  - [ ] A restore creates a new version.
  - [ ] The confirmation names block and time.
  - [ ] Editors are notified once.
  - [ ] An expired version shows the expired state.
- **Test plan:** unit tests over the restore; a notification test; an expiry test.
- **Sources:** none external.
- **Baseline:** [ ] A kept version is reachable only through the version list.
- **Arabic and RTL:** The confirmation sentence uses the learner's calendar setting.

### COL-403 A conflict the member never saw

- **Parent / sub-features:** parent COL-400, children COL-403.1 to COL-403.2
- **What it does:** Handles a conflict resolved on another device of the same member, so two devices do not each report a different story.
- **Rules and edge cases:**
  1. A conflict between two of the member's own devices is reported once, on the device that did not resolve it.
  2. The banner on that device names the other device by its label, not by a long id.
  3. Resolving on either device clears the banner on both at the next sync.
  4. A conflict between the member's device and another member's edit is reported on every device of the member.
  5. The record holds one entry, not one per device.
  6. A test asserts one banner for a two-device conflict and one record.
- **Data:** device id on conflict records (HIS-263); no new table.
- **API and events:** sync read includes the flag.
- **UI:** a banner naming the other device.
- **Repo placement:** `packages/core/src/conflict-return/devices.ts` (new).
- **Dependencies:** COL-400, HIS-263, HIS-032.
- **Acceptance:**
  - [ ] A two-device conflict reports once.
  - [ ] The other device is named by label.
  - [ ] Resolving clears both banners.
  - [ ] One record per conflict.
- **Test plan:** two-device tests; a label test; a record-count test.
- **Sources:** none external.
- **Baseline:** [ ] Device identity exists for sync; the return path does not use it.
- **Arabic and RTL:** Device labels are Arabic-ready.

### COL-404 A page that changed but did not conflict

- **Parent / sub-features:** parent COL-400, children COL-404.1 to COL-404.2
- **What it does:** States what a member sees when the page changed while they were away without any conflict, so silence is not mistaken for no change.
- **Rules and edge cases:**
  1. A changed page shows the catch-up line with the count of changed blocks and the last editor.
  2. The line appears only when the member's last visit is older than the last change.
  3. The line is separate from the conflict banner and both can appear at once.
  4. A member who edited the page from another device sees the line, because the change is theirs but still happened.
  5. The line names no content.
  6. A test asserts the line's condition and that both surfaces can coexist.
- **Data:** reads the member's marker and the page's last change (COL-270).
- **API and events:** page read includes the line data.
- **UI:** one line under the page title.
- **Repo placement:** `packages/core/src/conflict-return/changed.ts` (new).
- **Dependencies:** COL-400, COL-270, COL-271.
- **Acceptance:**
  - [ ] The line appears only for a change after the last visit.
  - [ ] Both surfaces can appear together.
  - [ ] The line names no content.
  - [ ] An own-device change still shows the line.
- **Test plan:** unit tests over the condition; a coexistence test; a component test.
- **Sources:** none external.
- **Baseline:** [ ] No changed-since line exists on a page.
- **Arabic and RTL:** The line is one Arabic-ready sentence.

### COL-405 The return is not a modal

- **Parent / sub-features:** parent COL-400, children COL-405.1 to COL-405.2
- **What it does:** Fixes the shape: no modal, no forced review of every conflict, no blocking until conflicts are acknowledged.
- **Rules and edge cases:**
  1. Nothing about the return blocks editing; the member can type immediately.
  2. There is no acknowledgement action and no review-all gate.
  3. The banner and markers are dismissible one at a time.
  4. A member can leave the page with unresolved markers; they expire on their own.
  5. The return never opens the conflict list automatically.
  6. A test asserts editing is possible with a banner present and that no modal mounts.
- **Data:** none.
- **API and events:** none.
- **UI:** banner and markers only, with no blocking surface.
- **Repo placement:** `packages/core/src/conflict-return/banner.ts`; page component.
- **Dependencies:** COL-400, HIS-261, COL-205.
- **Acceptance:**
  - [ ] Editing works with a banner present.
  - [ ] No acknowledgement action exists.
  - [ ] No modal mounts.
  - [ ] Markers expire without action.
- **Test plan:** a mount test; an editing test; an expiry test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because no return surface exists.
- **Arabic and RTL:** Copy is Arabic-ready; the rules are direction-neutral.
