# 07.140 Design marketplace: following a publisher

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item's page is MKT-9100 and the front page is MKT-9400. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts` and stored through `packages/db/src/repos/online.ts`.

### MKT-14000 A user follows a publisher

- **Parent / sub-features:** child of MKT-9200, children MKT-14000.1 (the follow), MKT-14000.2 (the page), MKT-14000.3 (limits)
- **What it does:** Lets a user keep up with one publisher's items without looking for them by name each time.
- **Rules and edge cases:**
  - 1. A user follows a publisher with one control on the publisher's own page and the app never asks for a reason.
  - 2. The app shows the publisher's items on the front page under one heading and the app never shows them inside search results, on the rule in MKT-9400.
  - 3. The app never follows a publisher on its own and never follows one because the user installed an item.
  - 4. A user who follows a publisher sees the items that publisher lists after the follow and the app never shows the older ones as new.
  - 5. The app never shows a count of followers to anyone.
  - 6. The app never shows a line after a follow.
  - 7. A follow made while the app is offline is kept and sent when the app is back online.
- **Data:** follows (user_id, publisher_id, followed_at), migration 040.
- **API and events:** POST `/api/marketplace/follows` with the publisher id; emits `marketplace.follow.added`.
- **UI:** the publisher's page; states: followed, not followed, queued offline.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for publishers (path unknown at 37105ab).
- **Dependencies:** MKT-9200, MKT-9400, MKT-9100.
- **Acceptance:**
  - [ ] One control follows.
  - [ ] Items under one heading.
  - [ ] No automatic follow.
  - [ ] Only newer items shown as new.
  - [ ] No follower count.
- **Test plan:** unit (follow round trip), UI (publisher page), manual script (follow a publisher, then look at the front page).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a publisher at commit 37105ab and no follow between a user and a publisher exists.
- **Arabic and RTL:** The publisher's name follows the page's direction and the heading sits on the page's own side.

### MKT-14001 The items a followed publisher lists

- **Parent / sub-features:** child of MKT-14000, children MKT-14001.1 (the list), MKT-14001.2 (the order), MKT-14001.3 (limits)
- **What it does:** Shows a followed publisher's newest items in one short list, so a user can see what changed without a feed.
- **Rules and edge cases:**
  - 1. The items a followed publisher lists appear in one list ordered by the day they were listed, newest first.
  - 2. The app shows at most five items from one publisher and the app never fills the front page with one publisher.
  - 3. The app never shows an item the user already installed in that list.
  - 4. The app never shows an item that failed its content check, on the rule in MKT-12500.
  - 5. The app never shows a withdrawn item, on the rule in MKT-9900.
  - 6. The app never shows a line about a publisher with nothing new.
  - 7. A user who installs an item from the list sees it leave the list and the app never shows it twice.
- **Data:** items.publisher_id and items.listed_at read for the list.
- **API and events:** GET `/api/marketplace/follows/items` returns the newest items per followed publisher.
- **UI:** the front page; states: items shown, nothing new, item installed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for the front page (path unknown).
- **Dependencies:** MKT-14000, MKT-9400, MKT-12500.
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Five at most per publisher.
  - [ ] Installed items left out.
  - [ ] Withdrawn items left out.
  - [ ] Item leaves after install.
- **Test plan:** unit (list per publisher), manual script (follow a publisher with six items).
- **Sources:** our design.
- **Baseline:** `[ ]` no follow exists at commit 37105ab.
- **Arabic and RTL:** Item names follow the page's direction and the days use the page's own calendar.

### MKT-14002 A user who stops following a publisher

- **Parent / sub-features:** child of MKT-14000, children MKT-14002.1 (the stop), MKT-14002.2 (the page), MKT-14002.3 (limits)
- **What it does:** Ends a follow at once and takes that publisher's items off the front page.
- **Rules and edge cases:**
  - 1. A user who stops following a publisher sees that publisher's items leave the front page at once.
  - 2. The app keeps every item the user installed and the app never removes one on a stop.
  - 3. The app never asks the user to confirm a stop and never asks for a reason.
  - 4. The app never tells the publisher that a user stopped following.
  - 5. A stop made while offline is kept and sent when the app is back online.
  - 6. A user who follows the same publisher again sees only the items listed after the new follow.
  - 7. The app never shows a line after a stop.
- **Data:** the follow row removed on a stop.
- **API and events:** DELETE `/api/marketplace/follows/:publisherId`; emits `marketplace.follow.removed`.
- **UI:** the publisher's page; states: stopped, followed again.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14000, MKT-14001.
- **Acceptance:**
  - [ ] Items leave at once.
  - [ ] Installs kept.
  - [ ] No confirmation.
  - [ ] Publisher not told.
  - [ ] No line shown.
- **Test plan:** handler test (stop twice), manual script (stop, look at the front page, follow again).
- **Sources:** our design.
- **Baseline:** `[ ]` no follow exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14003 A publisher who leaves with followers

- **Parent / sub-features:** child of MKT-14000, children MKT-14003.1 (the follow), MKT-14003.2 (the words), MKT-14003.3 (limits)
- **What it does:** Ends a follow quietly when the publisher closes their account, without a message about it.
- **Rules and edge cases:**
  - 1. A follow ends when the publisher closes their account and the app never keeps the follow pointing at nobody.
  - 2. The app never shows the publisher's items on the front page after that, on the rule in MKT-13000.
  - 3. The app never shows a line saying a publisher left.
  - 4. The app never tells the user how many publishers they followed.
  - 5. The app never keeps the follow in a list the user can see.
  - 6. A user who had items from that publisher installed keeps them, on the rule in MKT-13000.
  - 7. The app never follows another publisher in its place.
- **Data:** follow rows removed when the publisher's account closes.
- **API and events:** none; the account closure path removes the rows.
- **UI:** the front page; states: publisher gone, nothing new.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14000, MKT-13000.
- **Acceptance:**
  - [ ] Follow ended.
  - [ ] Items off the front page.
  - [ ] No line shown.
  - [ ] No follower count.
  - [ ] Installs kept.
- **Test plan:** unit (follow removed on closure), manual script (close a publisher account, open the front page).
- **Sources:** our design.
- **Baseline:** `[ ]` no follow exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14004 What following never does

- **Parent / sub-features:** child of MKT-14000, children MKT-14004.1 (no message), MKT-14004.2 (no report), MKT-14004.3 (limits)
- **What it does:** Keeps a follow a quiet preference and never a subscription, a message or a number about the user.
- **Rules and edge cases:**
  - 1. The app never sends a message, a push or an email about a followed publisher's new item.
  - 2. The app never shows a follower count to a publisher and never shows one to a user.
  - 3. The app never reports a follow to a service and never sends a follow to the model features.
  - 4. The app never tells a publisher who follows them.
  - 5. The app never changes the order of search results because of a follow, on the rule in MKT-9400.
  - 6. The app never charges for a follow and never offers a paid follow.
  - 7. The help states in one sentence that a follow puts a publisher's newest items on the front page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14000, MKT-9400.
- **Acceptance:**
  - [ ] No message.
  - [ ] No follower count.
  - [ ] Nothing reported.
  - [ ] Search order unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path reads a follow, manual script (follow a publisher and wait for a new item).
- **Sources:** our design.
- **Baseline:** `[ ]` no follow exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
