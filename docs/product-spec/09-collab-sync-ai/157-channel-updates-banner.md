# 09.157 Channel updates banner

Repo facts checked at commit 37105ab by reading apps/web/src/components/ChannelUpdatesBanner.tsx in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1600 Banner states per channel

- **Parent / sub-features:** parent COL-1590, children COL-1600.1 to COL-1600.2
- **What it does:** States the states one row can show.
- **Rules and edge cases:**
  1. The states are idle, checking, current, updates, applying, applied and error.
  2. Idle shows only the title and local version.
  3. Checking shows Checking text; applying shows Applying text.
  4. Current shows the Up to date badge.
  5. Updates shows the count, the changelog line and an Apply updates button.
  6. A test asserts the badge and button per state.
- **Data:** row state.
- **API and events:** ChannelUpdatesBanner.
- **UI:** a row per channel.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Seven states.
  - [ ] One button.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the component renders these states.
- **Arabic and RTL:** Labels are English (proposal: localize); the row flips right to left.

### COL-1601 Which channels appear

- **Parent / sub-features:** parent COL-1600, children COL-1601.1 to COL-1601.2
- **What it does:** States who is listed.
- **Rules and edge cases:**
  1. Only subscriptions with a recorded host are shown.
  2. With none, the banner renders nothing.
  3. The header shows the count with the word hosted.
  4. A channel with no host is checked nowhere in this banner.
  5. The title and local version come from the stored record.
  6. A test asserts that a hostless subscription is hidden.
- **Data:** stored subscriptions.
- **API and events:** ChannelUpdatesBanner.
- **UI:** header badge.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** COL-1590
- **Acceptance:**
  - [ ] Hosted only.
  - [ ] Count in header.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] hosted = subs.filter(hostBaseUrl).
- **Arabic and RTL:** The count is shown in Arabic digits when the locale uses them.

### COL-1602 Check on load

- **Parent / sub-features:** parent COL-1600, children COL-1602.1 to COL-1602.2
- **What it does:** States when the banner checks.
- **Rules and edge cases:**
  1. It checks every hosted subscription once per roster load.
  2. The roster key is each channel id, an at sign and the local version, joined with a bar.
  3. A new key, for example after an apply, triggers a new round of checks.
  4. The same key does not repeat, so there is no timer or poll.
  5. A manual Check again button shows after current, error or applied.
  6. A test asserts that one load makes one request per channel.
- **Data:** roster key.
- **API and events:** ChannelUpdatesBanner.
- **UI:** one request each.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** COL-1600
- **Acceptance:**
  - [ ] No timer.
  - [ ] Roster key.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the roster effect and check do this.
- **Arabic and RTL:** None.

### COL-1603 Pending count and the changelog line

- **Parent / sub-features:** parent COL-1600, children COL-1603.1 to COL-1603.2
- **What it does:** States how the update badge is built.
- **Rules and edge cases:**
  1. The pending count is the host's current version minus the local version.
  2. If the host is not ahead, or returns nothing, the row is current.
  3. So a manifest whose versions have gaps still shows a count based on the numbers.
  4. The changelog line lists every version above the local one as v and the number, with a colon and its changelog when it has one.
  5. The pieces are joined with a middle dot.
  6. A test asserts a count of 2 and the joined line.
- **Data:** manifest.
- **API and events:** ChannelUpdatesBanner.
- **UI:** the badge.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** COL-1600
- **Acceptance:**
  - [ ] Subtraction.
  - [ ] Joined line.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] check and the updates branch do this.
- **Arabic and RTL:** The middle dot is neutral in right to left text.

### COL-1604 Applying a pending update

- **Parent / sub-features:** parent COL-1600, children COL-1604.1 to COL-1604.2
- **What it does:** States how an apply changes the stored record.
- **Rules and edge cases:**
  1. Apply sends apply-all with the channel id, local version, local items and the new manifest.
  2. On success it writes the new manifest, items and the merge new version into the stored record for that channel.
  3. It reloads the roster from storage before the write, so another tab's change is kept.
  4. It updates the row to applied with the merge counts.
  5. The text says conflicts kept yours when the conflict count is above 0, with the singular for 1.
  6. A test asserts the stored version equals the merge new version.
- **Data:** stored record.
- **API and events:** ChannelUpdatesBanner.
- **UI:** applied badge.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** COL-1600
- **Acceptance:**
  - [ ] Reload then write.
  - [ ] Conflicts kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] apply does this; a failed storage write is ignored.
- **Arabic and RTL:** None.

### COL-1605 Failure messages

- **Parent / sub-features:** parent COL-1600, children COL-1605.1 to COL-1605.2
- **What it does:** States the error texts of the banner.
- **Rules and edge cases:**
  1. A request that fails shows Sync failed with the error text.
  2. If the error has no text the check says the host could not be reached.
  3. If the apply has no text it says the update could not be applied.
  4. The error row keeps the Check again button.
  5. A stored record is untouched by a failed apply.
  6. A test asserts the two default texts.
- **Data:** row state.
- **API and events:** ChannelUpdatesBanner.
- **UI:** a callout.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`
- **Dependencies:** COL-1600
- **Acceptance:**
  - [ ] Two defaults.
  - [ ] Retry button.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] check and apply set these texts.
- **Arabic and RTL:** Texts are English (proposal: localize).
