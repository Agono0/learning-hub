# 12.104 Channel version analytics

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/analytics.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1100 Per version activity

- **Parent / sub-features:** parent HIS-1090, children HIS-1100.1 to HIS-1100.2
- **What it does:** States how each version's activity is counted.
- **Rules and edge cases:**
  1. Each version is compared with the one before it.
  2. Added is items whose id is new, changed is same id with different content text, removed is previous items now gone.
  3. The first version has no previous one, so all its items count as added and none as removed.
  4. The row also has the version, publish time, changelog and item count.
  5. Versions are listed oldest first.
  6. A test asserts the first version counts.
- **Data:** manifest.
- **API and events:** manifestAnalytics.
- **UI:** a list.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`
- **Dependencies:** HIS-1090
- **Acceptance:**
  - [ ] Vs previous.
  - [ ] First all added.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] analytics.ts does this.
- **Arabic and RTL:** Times follow the locale.

### HIS-1101 Lifetime totals

- **Parent / sub-features:** parent HIS-1100, children HIS-1101.1 to HIS-1101.2
- **What it does:** States the totals.
- **Rules and edge cases:**
  1. Lifetime added, removed and changed are sums over all versions.
  2. The first version's items count in added.
  3. So lifetime added is at least the first item count.
  4. An item edited five times counts five in changed.
  5. The totals ignore the learner side.
  6. A test asserts a five edit sum.
- **Data:** manifest.
- **API and events:** manifestAnalytics.
- **UI:** totals.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Sums.
  - [ ] First counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the reduce does this.
- **Arabic and RTL:** Numbers follow the locale digits.

### HIS-1102 Churn rate

- **Parent / sub-features:** parent HIS-1100, children HIS-1102.1 to HIS-1102.2
- **What it does:** States the formula.
- **Rules and edge cases:**
  1. Churn is the touches divided by the published item slots.
  2. Touches are lifetime added, removed and changed.
  3. Slots are the sum of item counts across all versions.
  4. With no slots churn is 0.
  5. The comment says below 1 is stable and above 1 means repeated edits; the first version alone gives exactly 1.
  6. A test asserts the first version only gives 1.
- **Data:** manifest.
- **API and events:** manifestAnalytics.
- **UI:** a number.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Touches over slots.
  - [ ] First gives 1.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the formula is in analytics.ts; the comment about below 1 is loose for one version.
- **Arabic and RTL:** Shown as a percent in the panel.

### HIS-1103 Item count

- **Parent / sub-features:** parent HIS-1100, children HIS-1103.1 to HIS-1103.2
- **What it does:** States how the current count is read.
- **Rules and edge cases:**
  1. The count is the number of items in the version named as current.
  2. A current number with no version gives 0.
  3. The channel id and current number are echoed.
  4. The version list is part of the result but the panel shows only the summary lines.
  5. A per version view is proposed.
  6. A test asserts 0 for a missing current.
- **Data:** manifest.
- **API and events:** manifestAnalytics.
- **UI:** fields.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Current only.
  - [ ] List unused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] analytics.ts and the panel show this.
- **Arabic and RTL:** None.

### HIS-1104 The panel does not list versions

- **Parent / sub-features:** parent HIS-1100, children HIS-1104.1 to HIS-1104.2
- **What it does:** States the unused data.
- **Rules and edge cases:**
  1. The analytics result has the per version list with changelogs.
  2. The panel line shows the version, items, lifetime and churn only.
  3. The detail page shows counts per version but not item ids (HIS-1120).
  4. A per version id list is proposed.
  5. The diff action exists for two chosen versions (COL-1571).
  6. A test documents the unused field.
- **Data:** analytics.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Data unused.
  - [ ] Diff exists.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the panel reads only the summary fields.
- **Arabic and RTL:** None.

### HIS-1105 Analytics read cost

- **Parent / sub-features:** parent HIS-1100, children HIS-1105.1 to HIS-1105.2
- **What it does:** States the cost of the call.
- **Rules and edge cases:**
  1. The function compares every version with the one before, so it grows with versions times items.
  2. Each compare builds a map of the previous items.
  3. Content is compared as JSON text.
  4. A large channel with many versions is not measured.
  5. A cap or a cache is proposed.
  6. A test with 100 versions would measure it (proposal).
- **Data:** manifest.
- **API and events:** manifestAnalytics.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/analytics.ts`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Linear in size.
  - [ ] Unmeasured.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the loops are in analytics.ts.
- **Arabic and RTL:** None.
