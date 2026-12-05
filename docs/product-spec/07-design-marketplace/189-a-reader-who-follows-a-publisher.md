# 07.189 Design marketplace: a reader who follows a publisher

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record a publisher account holds is MKT-4700 and following a category is MKT-16700. Follows are read through `packages/core/src/plugin.ts`.

### MKT-18900 A reader who follows a publisher

- **Parent / sub-features:** child of MKT-4700, children MKT-18900.1 (the follow), MKT-18900.2 (the publisher), MKT-18900.3 (limits)
- **What it does:** Keeps a reader's follow of a publisher quiet and separate from a saved item.
- **Rules and edge cases:**
  - 1. A reader who follows a publisher sees that publisher's items in their own list and the app never tells the publisher who follows them.
  - 2. The app never counts a follow as an install of any item, on the rule in MKT-13201.
  - 3. The app keeps a follow apart from a saved item, on the rule in MKT-9500.
  - 4. The app never shows a line about a follow to the publisher.
  - 5. The app keeps the publisher's own order of their items, on the rule in MKT-4700.
  - 6. The app never sends a notice to a reader who follows a publisher.
  - 7. A reader who unfollows keeps their saved items from that publisher.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the publisher page; states: followed, not followed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-4700, MKT-16700, MKT-9500.
- **Acceptance:**
  - [ ] Publisher not told.
  - [ ] Not counted as an install.
  - [ ] Follow apart from saved.
  - [ ] No notice sent.
  - [ ] Saved items kept after unfollowing.
- **Test plan:** unit (follow storage), manual script (follow a publisher and open their page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a publisher's items at commit 37105ab and no rule covers a reader following a publisher.
- **Arabic and RTL:** Direction independent.

### MKT-18901 A publisher who closes their account

- **Parent / sub-features:** child of MKT-18900, children MKT-18901.1 (the account), MKT-18901.2 (the follow), MKT-18901.3 (limits)
- **What it does:** Keeps a follow of a closed publisher from showing an empty page.
- **Rules and edge cases:**
  - 1. A follow of a publisher whose account is closed stops showing their items and the app never shows an empty list with their name.
  - 2. The app keeps the reader's own saved items from that publisher, on the rule in MKT-17501.
  - 3. The app never moves the follow to another publisher.
  - 4. The app never shows a line about a closed account.
  - 5. The app keeps the reader's own list of follows without the closed one.
  - 6. The app never sends a notice about the closing.
  - 7. A publisher who returns later is followed again only if the reader asks.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the reader's follows; states: publisher closed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18900, MKT-17501.
- **Acceptance:**
  - [ ] No empty page.
  - [ ] Saved items kept.
  - [ ] No follow moved.
  - [ ] Follow removed from the list.
  - [ ] Return needs a new follow.
- **Test plan:** unit (follow after a closure), manual script (follow a publisher whose account then closes).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a follow of a closed publisher at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18902 A publisher a reader follows and blocks

- **Parent / sub-features:** child of MKT-18900, children MKT-18902.1 (the block), MKT-18902.2 (the items), MKT-18902.3 (limits)
- **What it does:** Keeps a reader's own block of a publisher from hiding items they saved.
- **Rules and edge cases:**
  - 1. A reader who blocks a publisher stops seeing their items in results and the app never shows them in the reader's follows.
  - 2. The app keeps the reader's own saved items from that publisher where they were.
  - 3. The app never removes an installed item for a block, on the rule in MKT-11100.
  - 4. The app never tells the publisher that a reader blocked them.
  - 5. The app keeps the block on the reader's own account and the app never applies it to another reader.
  - 6. The app never shows a line about a block.
  - 7. A reader who unblocks sees the publisher's items in results again.
- **Data:** the reader's own block.
- **API and events:** none.
- **UI:** the publisher page; states: blocked.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18900, MKT-11100.
- **Acceptance:**
  - [ ] Items hidden from results.
  - [ ] Saved items kept.
  - [ ] Installed items kept.
  - [ ] Publisher not told.
  - [ ] Unblock restores results.
- **Test plan:** unit (block scope), manual script (block a publisher and search their items).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reader blocking a publisher at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18903 A reader who follows many publishers

- **Parent / sub-features:** child of MKT-18900, children MKT-18903.1 (the list), MKT-18903.2 (the reader), MKT-18903.3 (limits)
- **What it does:** Keeps a long list of follows usable without ranking publishers.
- **Rules and edge cases:**
  - 1. A reader who follows many publishers sees them in the order they followed them and the app never ranks them.
  - 2. The app keeps each publisher's own name as they set it.
  - 3. The app never shows a count of a publisher's followers.
  - 4. The app never groups publishers on its own.
  - 5. The app keeps a follow the reader made on another device, on the rule in MKT-14400.
  - 6. The app never shows a line about a long list.
  - 7. A reader who unfollows one publisher keeps the others in their own order.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the follows list; states: many follows.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18900, MKT-14400.
- **Acceptance:**
  - [ ] Follow order kept.
  - [ ] No ranking.
  - [ ] No follower count.
  - [ ] No grouping.
  - [ ] Unfollowing keeps the rest.
- **Test plan:** unit (follow list order), manual script (follow several publishers and open the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a long list of follows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18904 What a follow never does

- **Parent / sub-features:** child of MKT-18900, children MKT-18904.1 (no telling), MKT-18904.2 (no report), MKT-18904.3 (limits)
- **What it does:** Keeps a follow from telling a publisher, counting as an install or sending notices.
- **Rules and edge cases:**
  - 1. A follow never tells a publisher who follows them, on the rule in MKT-18900.
  - 2. The app never counts a follow as an install or as a reader for a publisher's numbers, on the rule in MKT-13201.
  - 3. The app never sends a notice to a reader for a follow.
  - 4. The app never reports which publishers a reader follows.
  - 5. The app never shares a follow with another reader.
  - 6. The app never adds a follow on the reader's behalf.
  - 7. The help states in one sentence that a follow keeps a publisher's items close and tells them nothing.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18900, MKT-13201.
- **Acceptance:**
  - [ ] Publisher not told.
  - [ ] Not counted.
  - [ ] No notices.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (follow a publisher and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a follow may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
