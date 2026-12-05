# 07.90 Design marketplace: who published an item

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and `packages/core/src/plugin.ts`. The publisher's own page is MKT-4700; a publisher removing a screenshot is MKT-8700.

### MKT-9000 The name on an item

- **Parent / sub-features:** child of MKT-4700, children MKT-9000.1 (the name), MKT-9000.2 (no badges), MKT-9000.3 (limits)
- **What it does:** Shows the name the publisher chose, and nothing that reads as a check of who they are.
- **Rules and edge cases:**
  - 1. An item shows its publisher's chosen name beside the item's own name, and the two never merge into one line.
  - 2. The app shows no check, no badge and no word such as verified, official or trusted beside a publisher's name.
  - 3. A publisher's name is words the publisher wrote and never a link to another site.
  - 4. The app never infers a publisher from an email domain or a name that looks like a company.
  - 5. Where a publisher has changed their name, every item shows the new name and the old one is not kept on the item.
  - 6. Two publishers may hold the same name, and the app never blocks a name for being taken.
  - 7. An item whose publisher has left shows the name they published under, with no other mark.
- **Data:** listing, publisher.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] Name shown beside the item's.
  - [ ] No badge or check.
  - [ ] Name is words only.
  - [ ] No inference from a domain.
  - [ ] Old name not kept.
- **Test plan:** unit (publisher rename), copy review of one listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher record exists; `packages/core/src/plugin.ts` describes a plugin a user loads themselves, and no one publishes anything.
- **Arabic and RTL:** Names in Arabic read right to left in place.

### MKT-9001 An item published by two people

- **Parent / sub-features:** child of MKT-9000, children MKT-9001.1 (two names), MKT-9001.2 (one leaves), MKT-9001.3 (limits)
- **What it does:** Shows two publishers on one item without deciding whose item it is.
- **Rules and edge cases:**
  - 1. An item may name up to three publishers, shown in the order the publishers set.
  - 2. Each named publisher may edit the item, and none of them is marked as the owner on the listing.
  - 3. Where one publisher leaves, their name comes off and the item stays with the rest.
  - 4. Where the last publisher leaves, the item comes off the marketplace and its installs keep working for the people who installed it.
  - 5. The app never transfers an item to a new publisher on its own and never hands it to whoever installed it most.
  - 6. A publisher cannot remove another publisher from an item, and only the person themselves comes off.
  - 7. The listing shows the publishers' names in one line, separated by commas, and never as a stack of cards.
- **Data:** listing, publishers.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9000.
- **Acceptance:**
  - [ ] Up to three names.
  - [ ] No owner mark.
  - [ ] Last publisher leaving unpublishes.
  - [ ] Installs keep working.
  - [ ] No automatic transfer.
- **Test plan:** unit (remove a publisher, remove the last one), check an installed copy after unpublishing.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher record and no shared ownership.
- **Arabic and RTL:** The comma separated line follows the reader's direction.

### MKT-9002 A publisher's other items

- **Parent / sub-features:** child of MKT-9000, children MKT-9002.1 (the list), MKT-9002.2 (order), MKT-9002.3 (limits)
- **What it does:** Lets a reader see what else a publisher made, without a profile page or a follow.
- **Rules and edge cases:**
  - 1. An item shows up to six other items by the same publishers at its foot, newest first.
  - 2. The list leaves out the item being read and leaves out items the reader already installed.
  - 3. The app has no follow, no subscribe and no notice when a publisher publishes again.
  - 4. A publisher with one item shows no list at all rather than a list of one.
  - 5. The list shows each item's name and its block count, and no screenshot.
  - 6. The app never ranks the list by how many people installed an item.
  - 7. Where a publisher's other items are all unpublished, the list does not appear.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9000.
- **Acceptance:**
  - [ ] Six at most.
  - [ ] Current item left out.
  - [ ] Installed items left out.
  - [ ] No follow.
  - [ ] No list for one item.
- **Test plan:** unit (list build), check a publisher with two items.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing page exists to carry such a list.
- **Arabic and RTL:** The list mirrors and names are translated.

### MKT-9003 A publisher name that is not a name

- **Parent / sub-features:** child of MKT-9000, children MKT-9003.1 (what is refused), MKT-9003.2 (length), MKT-9003.3 (limits)
- **What it does:** Keeps a publisher's name from carrying an address, a link or a sales pitch.
- **Rules and edge cases:**
  - 1. A publisher's name is at most forty characters and holds words, digits and spaces only.
  - 2. A name holding a link, an email address or a phone number is refused when the publisher sets it, with one line saying what a name may hold.
  - 3. The app never turns a name into a link and never reads a domain out of it.
  - 4. A name that repeats the app's own name is refused, since a publisher is not the app.
  - 5. A name is set by the publisher and never by a reader, and the app offers no way to suggest a name.
  - 6. The app never shows a name in capitals where the publisher wrote it in lower case, and it never adds a title.
  - 7. Where a name is refused, the publisher keeps the name they had and the item keeps showing it.
- **Data:** publisher.
- **API and events:** none.
- **UI:** the publisher settings.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-9000.
- **Acceptance:**
  - [ ] Forty character cap.
  - [ ] No links, addresses or numbers.
  - [ ] Name never linkified.
  - [ ] App's own name refused.
  - [ ] Old name kept on refusal.
- **Test plan:** unit (name validation across the refusals), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher settings exist.
- **Arabic and RTL:** Names in Arabic are accepted and counted by character.

### MKT-9004 What the publisher name does not mean

- **Parent / sub-features:** child of MKT-9000, children MKT-9004.1 (no check), MKT-9004.2 (no guarantee), MKT-9004.3 (limits)
- **What it does:** Stops a reader from reading a publisher's name as a promise about an item.
- **Rules and edge cases:**
  - 1. No copy says an item is checked, reviewed, safe or approved by the app or by its publisher.
  - 2. The app never reviews an item before it is listed and keeps no queue of items waiting for a look.
  - 3. No copy says a publisher's other items are good, since a name is not a record.
  - 4. A reader cannot rate a publisher, and the app shows no score beside a name.
  - 5. The app never hides an item because its publisher is new, and it never sorts a new publisher lower.
  - 6. No copy uses the words official, certified or partner for a publisher.
  - 7. The help states in one sentence that an item comes from a person and is not checked by the app.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9000.
- **Acceptance:**
  - [ ] No review claim.
  - [ ] No review queue.
  - [ ] No publisher score.
  - [ ] No ranking by newness of publisher.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no review state sits on a listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing state exists.
- **Arabic and RTL:** The sentence is translated.
