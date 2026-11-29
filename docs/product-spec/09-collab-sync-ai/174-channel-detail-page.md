# 09.174 Channel detail page

Repo facts checked at commit 37105ab by reading apps/web/app/shared/detail/page.tsx in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1770 Detail page route

- **Parent / sub-features:** parent COL-1610, children COL-1770.1 to COL-1770.2
- **What it does:** States how the detail page is addressed.
- **Rules and edge cases:**
  1. The route is /shared/detail with a channelId query parameter.
  2. It is a query parameter, not a path segment, because the native apps ship a static export that cannot pre render ids known only at runtime.
  3. A missing id shows the heading Channel not found with the text No channel id was given.
  4. The page has a link back to Shared Materials.
  5. The page works inside a Suspense boundary for the search params.
  6. A test asserts the missing id text.
- **Data:** none.
- **API and events:** /shared/detail.
- **UI:** a page.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Query param.
  - [ ] Static export.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page.tsx and its header comment say this.
- **Arabic and RTL:** Heading flips right to left.

### COL-1771 Where the detail page finds a channel

- **Parent / sub-features:** parent COL-1770, children COL-1771.1 to COL-1771.2
- **What it does:** States the lookup order.
- **Rules and edge cases:**
  1. It first asks the web handler host-get for a hosted channel.
  2. If that returns a manifest the source is hosted, shown as a hosted here badge.
  3. Otherwise it reads the browser subscriptions for the same channel id.
  4. A subscription shows a local version badge, in the warning tone when behind.
  5. If neither has it the heading is Channel not found and the text says it is neither hosted here nor in the subscriptions.
  6. A test asserts the order.
- **Data:** manifest.
- **API and events:** host-get.
- **UI:** a manifest.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1770
- **Acceptance:**
  - [ ] Hosted first.
  - [ ] Then local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] load() does this.
- **Arabic and RTL:** None.

### COL-1772 Hosted lookup that fails

- **Parent / sub-features:** parent COL-1771, children COL-1772.1 to COL-1772.2
- **What it does:** States what a failed host lookup does.
- **Rules and edge cases:**
  1. Any error from the host lookup is swallowed and the page tries the local store.
  2. A host lookup answered 404 may throw in the transport and take the same path (the transport was not read).
  3. A malformed local value is ignored the same way.
  4. The page does not use the tolerant parser of HIS-1030.
  5. A bad stored entry without a manifest can throw on find and is caught.
  6. A test asserts the fall through.
- **Data:** none.
- **API and events:** load().
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1771
- **Acceptance:**
  - [ ] Errors swallowed.
  - [ ] Own parser.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the catch blocks are read; the transport status handling was not.
- **Arabic and RTL:** None.

### COL-1773 Header and badges

- **Parent / sub-features:** parent COL-1770, children COL-1773.1 to COL-1773.2
- **What it does:** States the top of the page.
- **Rules and edge cases:**
  1. The title is the channel title and the subtitle is the description, else the channel id.
  2. Badges show the type, visibility and current version.
  3. A hosted channel adds hosted here.
  4. A subscription adds the local version.
  5. The author handle follows with by.
  6. A test asserts the description fallback.
- **Data:** manifest.
- **API and events:** page.
- **UI:** badges.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1770
- **Acceptance:**
  - [ ] Fallback subtitle.
  - [ ] Four badges.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the header block renders this.
- **Arabic and RTL:** Handles stay Latin.

### COL-1774 Current items list

- **Parent / sub-features:** parent COL-1770, children COL-1774.1 to COL-1774.2
- **What it does:** States the item list.
- **Rules and edge cases:**
  1. The list shows the items of the current version.
  2. Each item shows a title, a short preview, its id and its revision.
  3. The title is the first text among front, title, name and question, cut to 120 characters, else (untitled item).
  4. The preview lists up to four text fields as key and value cut to 60 characters, joined by a middle dot.
  5. Only the first 100 items show, with a line giving the total.
  6. A test asserts the 100 cap.
- **Data:** items.
- **API and events:** page.
- **UI:** a list.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1770
- **Acceptance:**
  - [ ] Cap 100.
  - [ ] Preview of 4.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the current items panel renders this.
- **Arabic and RTL:** Item text may be right to left.

### COL-1775 Panel and detail differ in title cut

- **Parent / sub-features:** parent COL-1774, children COL-1775.1 to COL-1775.2
- **What it does:** States a small inconsistency.
- **Rules and edge cases:**
  1. The panel cuts an item title to 80 characters.
  2. The detail page cuts it to 120.
  3. Both use the same four field names.
  4. A shared helper is proposed.
  5. A member may see one title cut differently on the two screens.
  6. A test documents both limits.
- **Data:** none.
- **API and events:** both screens.
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx`
- **Dependencies:** COL-1774
- **Acceptance:**
  - [ ] 80 vs 120.
  - [ ] Copied helper.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] two copies of itemTitle with different cuts.
- **Arabic and RTL:** None.
