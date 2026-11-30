# 12.106 Channel history screen

Repo facts checked at commit 37105ab by reading apps/web/app/shared/detail/page.tsx in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1120 A history view exists for channels

- **Parent / sub-features:** parent HIS-1100, children HIS-1120.1 to HIS-1120.2
- **What it does:** States what a member can see today.
- **Rules and edge cases:**
  1. The detail page shows every published version with date, changelog and counts.
  2. It shows the items of each version when a row is opened.
  3. It is reachable from the hosting tab Browse link and by the address.
  4. It works for hosted channels and for browser subscriptions.
  5. It has no diff between two chosen versions and no restore.
  6. A test asserts that the page shows all versions.
- **Data:** manifest.
- **API and events:** /shared/detail.
- **UI:** a page.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Read only.
  - [ ] No diff pick.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the page exists and is read in full.
- **Arabic and RTL:** Dates stay in ISO form.

### HIS-1121 Version rows and the diff action

- **Parent / sub-features:** parent HIS-1120, children HIS-1121.1 to HIS-1121.2
- **What it does:** States that a diff exists but has no screen.
- **Rules and edge cases:**
  1. The web handler, the server routes, the CLI and MCP have a diff between two versions.
  2. The detail page shows only counts against the previous version.
  3. It gives no ids of added, removed or changed items.
  4. A pick two versions control is proposed.
  5. The counts match the diff for adjacent versions.
  6. A test compares the counts with the diff.
- **Data:** manifest.
- **API and events:** diff action.
- **UI:** counts.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** HIS-1120
- **Acceptance:**
  - [ ] Counts only.
  - [ ] No ids.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the page does not call diff.
- **Arabic and RTL:** Numbers follow the locale digits.

### HIS-1122 Subscription history is the publisher's

- **Parent / sub-features:** parent HIS-1120, children HIS-1122.1 to HIS-1122.2
- **What it does:** States whose history is shown.
- **Rules and edge cases:**
  1. For a subscription the versions are those in the stored manifest.
  2. The member's own applied versions and merge results are not shown.
  3. The applied version list lives in the apply result and in the sync log of the database.
  4. The browser has no such log (HIS-1034).
  5. A member history tab is proposed.
  6. A test documents the gap.
- **Data:** stored manifest.
- **API and events:** page.
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** HIS-1120
- **Acceptance:**
  - [ ] Publisher side.
  - [ ] No applied list.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page.tsx reads manifest and local version only.
- **Arabic and RTL:** None.

### HIS-1123 Date shown without time

- **Parent / sub-features:** parent HIS-1120, children HIS-1123.1 to HIS-1123.2
- **What it does:** States the date format of a version.
- **Rules and edge cases:**
  1. The publish time is cut to the first 10 characters.
  2. So two versions on the same day look alike.
  3. The order and the version number tell them apart.
  4. The full time is in the manifest.
  5. A time on hover is proposed.
  6. A test asserts the cut.
- **Data:** manifest.
- **API and events:** page.
- **UI:** text.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** HIS-1120
- **Acceptance:**
  - [ ] Date only.
  - [ ] Full in data.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] v.publishedAt.slice(0, 10).
- **Arabic and RTL:** Date stays Western digits unless localized.

### HIS-1124 Open row reads old content

- **Parent / sub-features:** parent HIS-1120, children HIS-1124.1 to HIS-1124.2
- **What it does:** States what an old version shows.
- **Rules and edge cases:**
  1. The open row shows each item's title and revision for that version.
  2. It shows no body text, so the member cannot read the old wording.
  3. The data is in the manifest and could be shown.
  4. A read only old text view is proposed.
  5. This is the base for a restore of a hosted channel.
  6. A test asserts that the open row has no body.
- **Data:** manifest.
- **API and events:** page.
- **UI:** a list.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** HIS-1120
- **Acceptance:**
  - [ ] Title only.
  - [ ] Data present.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the open row renders title and revision only.
- **Arabic and RTL:** Item text may be right to left.

### HIS-1125 The page and the engine count the same way

- **Parent / sub-features:** parent HIS-1120, children HIS-1125.1 to HIS-1125.2
- **What it does:** States a drift risk.
- **Rules and edge cases:**
  1. The page repeats the count logic of the analytics helper.
  2. Both compare content as JSON text.
  3. A change to one without the other would show two numbers.
  4. Using the helper in the page is proposed.
  5. A test comparing the page counts with the helper is proposed.
  6. Until then they match by reading both.
- **Data:** none.
- **API and events:** page, core.
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** HIS-1120
- **Acceptance:**
  - [ ] Two copies.
  - [ ] Match today.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] both read and compared.
- **Arabic and RTL:** None.
