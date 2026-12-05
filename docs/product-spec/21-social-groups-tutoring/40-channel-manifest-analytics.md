# 21.40 Channel manifest analytics

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/share-channels/analytics.ts` (74 lines, fully read): `manifestAnalytics` derives per version added, removed and changed counts by comparing item ids and JSON text of content with the previous version, lifetime sums, the current item count and a churn rate equal to touches over the sum of item counts across versions. Findings: content compare uses JSON text so key order matters; the first version counts all its items as added. Subscriber and proposal stats live in the db layer and were not read.

### SOC-2497 Analytics from the manifest alone

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** Everything shown about a channel's history comes from its manifest.
- **Rules and edge cases:**
  - 1. The result holds channel id, current version, item count, lifetime totals, per version activity and a churn rate.
  - 2. Subscriber sync results and proposal stats are in the db layer and not here.
  - 3. The function is pure and reads no clock.
  - 4. Item count is the item count of the current version, 0 when it is not found.
  - 5. Versions are listed oldest first.
  - 6. A manifest with no versions gives empty lists and 0.
  - 7. The numbers describe the channel and not any person.
  - 8. A test asserts an empty manifest gives zero totals.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`:`:1` to `:30` and `:63` to `:74`.
- **Dependencies:** SOC-2497.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/analytics.ts`:`:1` to `:30` and `:63` to `:74`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2498 Added, removed and changed per version

- **Parent / sub-features:** SOC-2497.
- **What it does:** Each version compares itself with the one before.
- **Rules and edge cases:**
  - 1. Added is an item id not in the previous version.
  - 2. Changed is an item whose content differs from the previous one.
  - 3. Removed is a previous item id missing from this version.
  - 4. The first version has no previous one, so all its items count as added and none removed.
  - 5. Finding: content is compared with JSON text, so the same content with keys in another order counts as changed.
  - 6. Each row also holds the version number, publish time, change note and item count.
  - 7. The page shows a small table per version.
  - 8. A test asserts version 1 with 3 items gives 3 added, and a key order swap gives 1 changed.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`:`:32` to `:54`.
- **Dependencies:** SOC-2497.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/analytics.ts`:`:32` to `:54`.
- **Baseline:** `[x]` exists, the key order finding open.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2499 Lifetime totals

- **Parent / sub-features:** SOC-2497.
- **What it does:** Totals add up all versions.
- **Rules and edge cases:**
  - 1. Lifetime added, removed and changed are the sums over versions.
  - 2. The first version's items count as added.
  - 3. Totals only grow as versions are published.
  - 4. They are labelled as activity and not as quality.
  - 5. Totals are shown to the channel owner and subscribers who can see the manifest.
  - 6. The sum is exact integers.
  - 7. Totals do not include proposals that were declined.
  - 8. A test with two versions asserts the sums.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`:`:55` to `:62`.
- **Dependencies:** SOC-2497.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/analytics.ts`:`:55` to `:62`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2500 Churn rate

- **Parent / sub-features:** SOC-2497.
- **What it does:** A single number says how often items are edited between publishes.
- **Rules and edge cases:**
  - 1. Churn is added plus removed plus changed over the sum of item counts of every version.
  - 2. Below 1 means a stable channel and above 1 means repeated edits, per the code comment.
  - 3. Finding: the first version adds every item, so a new channel starts near 1 before any real editing.
  - 4. A channel with no published items has churn 0.
  - 5. The screen explains the number in words.
  - 6. Churn is never a ranking of channels.
  - 7. The value is not rounded in code, the screen rounds.
  - 8. A test with one version of 4 items asserts churn 1 and an empty manifest asserts 0.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`:`:24` to `:30` and `:63` to `:73`.
- **Dependencies:** SOC-2497.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/analytics.ts`:`:24` to `:30` and `:63` to `:73`.
- **Baseline:** `[x]` exists, the explanation `[ ]`.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2501 What analytics must not show

- **Parent / sub-features:** SOC-2497.
- **What it does:** Channel numbers are about content and never rank people.
- **Rules and edge cases:**
  - 1. No subscriber list is derived here.
  - 2. No author score is derived here.
  - 3. No price or revenue field exists.
  - 4. The author handle is not part of the result.
  - 5. Per version rows are shown in time order, not sorted by a score.
  - 6. Channels are not ranked by churn or version count.
  - 7. Sync outcomes of one subscriber stay private to that subscriber.
  - 8. A test scans the result keys for rank, score and price and asserts none.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`:`:8` to `:30`.
- **Dependencies:** SOC-2497.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/analytics.ts`:`:8` to `:30`.
- **Baseline:** `[x]` the keys, the screen rules `[ ]`.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.

### SOC-2502 Reading history for study planning

- **Parent / sub-features:** SOC-2497.
- **What it does:** A learner can see what changed since they last synced.
- **Rules and edge cases:**
  - 1. The per version added, removed and changed counts feed a what is new line.
  - 2. A learner who is behind sees the versions they missed.
  - 3. The change note of each version is shown.
  - 4. The learner can skip versions, `proposal`.
  - 5. The line is shown before an update is applied.
  - 6. It gives counts only, never marks anyone's work as good or bad.
  - 7. The counts are the same for every subscriber.
  - 8. A test asserts a learner on version 1 of 3 sees two rows.
- **Data:** the channel manifest, no new tables here.
- **API and events:** none.
- **UI:** a channel page.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`:`:14` to `:23`.
- **Dependencies:** SOC-2497.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/analytics.ts`:`:14` to `:23`.
- **Baseline:** `[ ]` proposal over the existing data.
- **Arabic and RTL:** Titles and notes may be Arabic and are shown right to left.
