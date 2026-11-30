# 09.175 Channel version history view

Repo facts checked at commit 37105ab by reading apps/web/app/shared/detail/page.tsx in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1780 Version history list

- **Parent / sub-features:** parent COL-1770, children COL-1780.1 to COL-1780.2
- **What it does:** States the history panel.
- **Rules and edge cases:**
  1. The panel is titled Version history with the number of versions.
  2. Versions are listed newest first.
  3. The current version is marked (current).
  4. Each row shows the publish date cut to 10 characters, the changelog or no changelog, and the plus, minus and tilde counts.
  5. Each row ends with the item count and the first 8 characters of the checksum.
  6. A test asserts the order and the marker.
- **Data:** versions.
- **API and events:** page.
- **UI:** a list.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1770
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Checksum prefix.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the version history panel renders this.
- **Arabic and RTL:** Dates stay in ISO form.

### COL-1781 Counts per version

- **Parent / sub-features:** parent COL-1780, children COL-1781.1 to COL-1781.2
- **What it does:** States how the row counts are made.
- **Rules and edge cases:**
  1. Added is items whose id is not in the previous version.
  2. Removed is previous items missing from this version, and 0 for the first version.
  3. Changed is items with the same id and different content text.
  4. The first version counts all items as added.
  5. The counts match the analytics helper in core, written again in the page.
  6. A test asserts the first version row.
- **Data:** versions.
- **API and events:** page.
- **UI:** counts.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1780
- **Acceptance:**
  - [ ] Vs previous.
  - [ ] Copied logic.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the row code matches manifestAnalytics.
- **Arabic and RTL:** Numbers follow the locale digits.

### COL-1782 Expanding a version

- **Parent / sub-features:** parent COL-1780, children COL-1782.1 to COL-1782.2
- **What it does:** States the row detail.
- **Rules and edge cases:**
  1. A row toggles open on click, one at a time.
  2. The open row lists the items of that version with title and revision.
  3. Only the first 50 items show, with a line for the rest.
  4. Content of an old version is shown, not a diff.
  5. The list is read only; there is no restore button.
  6. A test asserts the 50 cap and no restore.
- **Data:** versions.
- **API and events:** page.
- **UI:** a list.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1780
- **Acceptance:**
  - [ ] One open.
  - [ ] No restore.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] expandedVersion and the sub list do this.
- **Arabic and RTL:** None.

### COL-1783 Checksum badge

- **Parent / sub-features:** parent COL-1780, children COL-1783.1 to COL-1783.2
- **What it does:** States what the badge is.
- **Rules and edge cases:**
  1. The badge shows the first 8 characters of the version checksum.
  2. The page does not verify the checksum.
  3. A tampered manifest shows its stored checksum as is.
  4. Verification is done on subscribe in the server and CLI, not here.
  5. A verify action exists in the web handler but this page does not call it.
  6. A test documents that no verify call runs.
- **Data:** checksum.
- **API and events:** page.
- **UI:** badge.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1780
- **Acceptance:**
  - [ ] Display only.
  - [ ] No verify call.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the page has no verify call.
- **Arabic and RTL:** Checksum is Latin text.

### COL-1784 Not found and loading states

- **Parent / sub-features:** parent COL-1770, children COL-1784.1 to COL-1784.2
- **What it does:** States the two blank states.
- **Rules and edge cases:**
  1. While loading the heading is Loading channel with the id and a loading line.
  2. If the id is unknown the heading is Channel not found.
  3. The error text sits in a warning callout.
  4. A cancelled load, for example after leaving, sets nothing.
  5. No retry button exists; a reload retries.
  6. A test asserts the two headings.
- **Data:** page state.
- **API and events:** page.
- **UI:** two states.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1770
- **Acceptance:**
  - [ ] Two headings.
  - [ ] No retry.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the early returns render these.
- **Arabic and RTL:** Texts are English.

### COL-1785 Local subscription copies show only the stored manifest

- **Parent / sub-features:** parent COL-1771, children COL-1785.1 to COL-1785.2
- **What it does:** States what a subscription view contains.
- **Rules and edge cases:**
  1. For a subscription the page shows the stored manifest, so versions the member has not fetched are absent.
  2. A pending update is not visible until the member updates.
  3. The local version badge warns when behind the manifest's own current version.
  4. Items shown are the publisher's items, not the member's edited local copy.
  5. So the page cannot show the member's own edits or conflicts.
  6. A test documents the publisher view.
- **Data:** stored manifest.
- **API and events:** page.
- **UI:** badges.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1771
- **Acceptance:**
  - [ ] Publisher view.
  - [ ] No edits shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the page reads manifest only and not localItems.
- **Arabic and RTL:** None.
