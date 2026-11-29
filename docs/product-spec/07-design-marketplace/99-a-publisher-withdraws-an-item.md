# 07.99 Design marketplace: a publisher takes an item down

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. A publisher leaving is MKT-9001; a link to a withdrawn item is MKT-9802.

### MKT-9900 Withdrawing a published item

- **Parent / sub-features:** child of MKT-4700, children MKT-9900.1 (the action), MKT-9900.2 (what stays), MKT-9900.3 (limits)
- **What it does:** Takes an item off the marketplace while keeping the publisher's work and everyone's installs.
- **Rules and edge cases:**
  - 1. Withdrawing an item removes it from browse, from search and from its address, and the app asks once before it goes.
  - 2. The item's blocks, its words and its screenshots stay with the publisher, so they can publish it again.
  - 3. People who installed the item keep it and keep drawing pages built on it.
  - 4. The app never deletes an item's record on a withdrawal and never frees its name for another publisher.
  - 5. Withdrawing is one press after the question, and the app never asks a second time.
  - 6. The app never tells the people who installed the item that it was withdrawn, on the rule in MKT-9001.
  - 7. A withdrawn item keeps its place in the publisher's own list with a line saying it is not listed.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's list, the listing page.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] Out of browse, search and address.
  - [ ] One question.
  - [ ] Publisher's work kept.
  - [ ] Installs keep working.
  - [ ] Record never deleted.
- **Test plan:** unit (withdraw, then read search, address and installs), check the publisher's list.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing state exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The line is translated.

### MKT-9901 Publishing a withdrawn item again

- **Parent / sub-features:** child of MKT-9900, children MKT-9901.1 (the return), MKT-9901.2 (what changes), MKT-9901.3 (limits)
- **What it does:** Puts a withdrawn item back on the marketplace without disturbing the people who installed it.
- **Rules and edge cases:**
  - 1. Publishing a withdrawn item again returns it to browse and search at the place its publish day gives it, not at the top.
  - 2. Its address works again as it did before, since the app kept the address through the withdrawal.
  - 3. The app never counts the return as a new item and never resets its publish day.
  - 4. An item returned after its licence changed keeps the newer licence for new installs, as MKT-9103 says of older ones.
  - 5. The app never tells the people who installed the item that it came back.
  - 6. A publisher may withdraw and return an item as often as they like, and the app keeps one record of it.
  - 7. Where the item's surfaces no longer match the app, the return is refused in one line, on the rule in MKT-8901.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's list.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-9900.
- **Acceptance:**
  - [ ] Returns at its publish day.
  - [ ] Address works again.
  - [ ] Not counted as new.
  - [ ] One record through repeats.
  - [ ] Surface mismatch refused.
- **Test plan:** unit (withdraw and return, read search and the address), check the publish day.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing state exists.
- **Arabic and RTL:** Direction independent.

### MKT-9902 Withdrawing an item someone else published with you

- **Parent / sub-features:** child of MKT-9900, children MKT-9902.1 (two publishers), MKT-9902.2 (the others), MKT-9902.3 (limits)
- **What it does:** Decides what one publisher can do to an item they share with another.
- **Rules and edge cases:**
  - 1. A publisher cannot withdraw an item another person published with them, and the app leaves the action out for them.
  - 2. Where all the publishers withdraw together, the item comes off as any withdrawn item does.
  - 3. A publisher who wants off an item removes their own name, as MKT-9001 says, and the item stays.
  - 4. The app never withdraws an item because one publisher left it.
  - 5. The app never asks the other publishers to agree before a withdrawal, since a withdrawal by all is one action by each.
  - 6. A withdrawn item's record keeps the names of everyone who published it.
  - 7. The app never shows a publisher's disagreement with another on a listing.
- **Data:** listing, publishers.
- **API and events:** none.
- **UI:** the publisher's list.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-9900.
- **Acceptance:**
  - [ ] Action absent for a shared item.
  - [ ] All withdrawing works.
  - [ ] Removing one's name leaves the item.
  - [ ] One leaving does not withdraw.
  - [ ] Names kept in the record.
- **Test plan:** unit (withdraw as one of two), check the action's absence.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared publishing exists.
- **Arabic and RTL:** Direction independent.

### MKT-9903 An item withdrawn by the app

- **Parent / sub-features:** child of MKT-9900, children MKT-9903.1 (when), MKT-9903.2 (the line), MKT-9903.3 (limits)
- **What it does:** States the one case where the app itself takes an item down, and what the publisher sees.
- **Rules and edge cases:**
  - 1. The app takes an item down only where a screenshot shows someone else's picture and the publisher does not remove it when asked, on the rule in MKT-8700.
  - 2. The publisher sees one line on their item saying it is not listed and what to do about it.
  - 3. The app never takes an item down for its words, its licence choice or how many people installed it.
  - 4. The app never reviews an item before it is listed, on the rule in MKT-9004, so no takedown happens on a review.
  - 5. A publisher who removes the picture may publish the item again, and the app does not keep it down.
  - 6. The app never names the person who asked for a takedown and never shows their words.
  - 7. The app keeps no queue of takedowns and no list of items it has taken down.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's list.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-9900.
- **Acceptance:**
  - [ ] One takedown reason.
  - [ ] One line to the publisher.
  - [ ] Nothing else taken down for.
  - [ ] Republishing after a fix works.
  - [ ] No queue or list.
- **Test plan:** unit (takedown path), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no takedown path exists.
- **Arabic and RTL:** The line is translated.

### MKT-9904 What a withdrawal does not do

- **Parent / sub-features:** child of MKT-9900, children MKT-9904.1 (no deletion), MKT-9904.2 (no notice), MKT-9904.3 (limits)
- **What it does:** Keeps a withdrawal from reading as a delete or as a message to the people who installed the item.
- **Rules and edge cases:**
  - 1. Withdrawing is not deleting: the item's record, its words and its screenshots stay, and the app offers no way to erase them from the marketplace.
  - 2. The app never sends a notice about a withdrawal to anyone, and no copy promises one.
  - 3. A reader's saved list keeps the item marked as no longer available, on the rule in MKT-9503.
  - 4. The app never removes an installed design from a user's app on a withdrawal.
  - 5. No copy calls a withdrawal a recall or says an item was unsafe.
  - 6. The app never tells a publisher how many people installed an item after they withdraw it.
  - 7. The help states in one sentence that withdrawing takes an item off the marketplace and keeps the work.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9900.
- **Acceptance:**
  - [ ] Not a delete.
  - [ ] No notices.
  - [ ] Saved item marked.
  - [ ] Installs untouched.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the record after a withdrawal.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing state exists.
- **Arabic and RTL:** The sentence is translated.
