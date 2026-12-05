# 12.98 Channel panel history gaps

Repo facts checked at commit 37105ab by reading apps/web/src/components/ShareChannelsPanel.tsx lines 1 to 640. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1040 A re subscribe resets learner state

- **Parent / sub-features:** parent HIS-1030, children HIS-1040.1 to HIS-1040.2
- **What it does:** States the history loss of the Subscribe tab.
- **Rules and edge cases:**
  1. Subscribing to a channel already in the roster rebuilds its items from the latest version.
  2. Learner state and local edits in the old record are dropped.
  3. The old manifest history is replaced by the pasted one.
  4. There is no confirmation and no undo.
  5. A warning and a refusal when already subscribed are proposed.
  6. A test documents the loss.
- **Data:** stored record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1030
- **Acceptance:**
  - [ ] No confirm.
  - [ ] No undo.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] subscribe() filters the old record out.
- **Arabic and RTL:** None.

### HIS-1041 An update drops host and token

- **Parent / sub-features:** parent HIS-1040, children HIS-1041.1 to HIS-1041.2
- **What it does:** States a field loss on apply.
- **Rules and edge cases:**
  1. The saved record after an update keeps only manifest, items and version.
  2. The stored host URL and invite token are dropped.
  3. The banner then stops listing that channel as hosted.
  4. The member must subscribe again to get checks back, which resets the items (see HIS-1040).
  5. Keeping both fields is proposed.
  6. A test asserts that a record with a host loses it.
- **Data:** stored record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1040
- **Acceptance:**
  - [ ] Fields dropped.
  - [ ] Banner stops.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] applyUpdate builds the new record without them; the banner path keeps them.
- **Arabic and RTL:** None.

### HIS-1042 Skipped versions in between

- **Parent / sub-features:** parent HIS-1040, children HIS-1042.1 to HIS-1042.2
- **What it does:** States the version gap on the panel update.
- **Rules and edge cases:**
  1. The tab applies only the latest pasted version.
  2. A two version jump never runs the middle merge.
  3. An item removed then restored in between is not seen.
  4. The banner path uses apply-all and does not have this gap.
  5. The version number still moves to the latest.
  6. A test documents the gap.
- **Data:** versions.
- **API and events:** action apply.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1040
- **Acceptance:**
  - [ ] Latest only.
  - [ ] Banner differs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] applyUpdate sends only the latest version.
- **Arabic and RTL:** None.

### HIS-1043 Item titles in the panel

- **Parent / sub-features:** parent HIS-1040, children HIS-1043.1 to HIS-1043.2
- **What it does:** States how an item is named in the list.
- **Rules and edge cases:**
  1. The title is the first string among front, title, name and question.
  2. It is cut to 80 characters.
  3. An empty or missing value shows (untitled item).
  4. Other content types with different field names show the fallback.
  5. Names in another script count in characters, not bytes.
  6. A test asserts the order of the four fields.
- **Data:** item content.
- **API and events:** none.
- **UI:** a title.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1040
- **Acceptance:**
  - [ ] Four fields.
  - [ ] 80 chars.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] itemTitle does this.
- **Arabic and RTL:** The fallback text is English (proposal: localize).

### HIS-1044 Last sync time text

- **Parent / sub-features:** parent HIS-1040, children HIS-1044.1 to HIS-1044.2
- **What it does:** States how the last sync time is shown.
- **Rules and edge cases:**
  1. The time is the first 16 characters of the stored ISO text with T replaced by a space.
  2. It is shown in UTC as stored, not in the member's zone.
  3. It reads like 2026-11-29 21:14.
  4. A missing time shows no last sync text.
  5. A localized time is proposed.
  6. A test asserts the cut.
- **Data:** sync stats.
- **API and events:** none.
- **UI:** text.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1040
- **Acceptance:**
  - [ ] UTC text.
  - [ ] 16 chars.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the stats block does this.
- **Arabic and RTL:** Digits follow the locale (proposal).

### HIS-1045 Conflicts kept after an update

- **Parent / sub-features:** parent HIS-1040, children HIS-1045.1 to HIS-1045.2
- **What it does:** States what stays after an update with conflicts.
- **Rules and edge cases:**
  1. The update keeps the learner's text for a conflicting item and only the base is moved by the engine.
  2. The panel then shows the item as conflicting when the channel content still differs from the local text.
  3. Accepting the channel version overwrites the local text with no undo.
  4. The earlier local text is not stored for a later look (proposal: keep one step).
  5. The banner path shows conflicts kept yours only in its badge, once.
  6. A test asserts that accept replaces the local text.
- **Data:** local items.
- **API and events:** acceptChannelVersion.
- **UI:** badge.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** HIS-1040
- **Acceptance:**
  - [ ] Local kept.
  - [ ] Accept overwrites.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] panel code read; the engine accept behavior is taken from COL entries, not re read.
- **Arabic and RTL:** None.
