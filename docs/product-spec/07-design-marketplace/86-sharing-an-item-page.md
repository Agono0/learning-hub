# 07.86 Design marketplace: sharing an item page

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item route. Everything below is our design unless a Sources line says otherwise. The item page is MKT-3500 and links to an item are MKT-7100s; this covers sending one to someone.

### MKT-8600 Sharing a link to an item

- **Parent / sub-features:** child of MKT-3500, children MKT-8600.1 (share), MKT-8600.2 (link), MKT-8600.3 (limits)
- **What it does:** Lets a reader send an item to someone, since that is how an item travels.
- **Rules and edge cases:**
  - 1. The item page offers one share action that hands the page's address to the device's own share sheet.
  - 2. The address carries the item's identifier and nothing about the reader.
  - 3. The app never sends a message itself and never picks a recipient.
  - 4. The app never records that a link was shared.
  - 5. A test asserts the share action hands over the address.
  - 6. A test asserts no reader identifier in the address.
  - 7. A test asserts no record of sharing.
- **Data:** item address.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-3500
- **Acceptance:**
  - [ ] One share action.
  - [ ] Address only.
  - [ ] Never sends itself.
  - [ ] Nothing recorded.
- **Test plan:** unit (link shape), integration (share).
- **Sources:** our design.
- **Baseline:** `[ ]` no share action.
- **Arabic and RTL:** Addresses render left to right.

### MKT-8601 What a recipient sees

- **Parent / sub-features:** child of MKT-8600, children MKT-8601.1 (page), MKT-8601.2 (state), MKT-8601.3 (limits)
- **What it does:** Keeps a recipient's view of the page free of the sender's state.
- **Rules and edge cases:**
  - 1. A recipient sees the item page as any visitor does, with no sign of who sent the link.
  - 2. A recipient who already has the item sees the installed state for their own device only.
  - 3. The app never shows a recipient the sender's installs, reviews or purchases.
  - 4. The app never asks a recipient to sign in before showing the item (MKT-7100).
  - 5. A test asserts no sender information appears.
  - 6. A test asserts the recipient's own state.
  - 7. A test asserts the page opens signed out.
- **Data:** item page.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item route.
- **Dependencies:** MKT-8600
- **Acceptance:**
  - [ ] No sender information.
  - [ ] Recipient's own state.
  - [ ] Opens signed out.
  - [ ] Nothing personal.
- **Test plan:** integration (two accounts), unit (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a recipient.
- **Arabic and RTL:** The page mirrors.

### MKT-8602 A link to an item that changed

- **Parent / sub-features:** child of MKT-8600, children MKT-8602.1 (address), MKT-8602.2 (state), MKT-8602.3 (limits)
- **What it does:** Keeps a shared link working after the item changes under it.
- **Rules and edge cases:**
  - 1. An item's address stays the same when its version, price or description changes.
  - 2. A recipient opening an old link sees the current version and the current price, with no note about what changed.
  - 3. The app never opens a link at an old version of an item.
  - 4. A withdrawn item's link shows the withdrawn page (MKT-7101).
  - 5. A test asserts the address is stable across a version change.
  - 6. A test asserts the current price shows.
  - 7. A test asserts no old version opens.
- **Data:** item address, item version.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item route.
- **Dependencies:** MKT-8600
- **Acceptance:**
  - [ ] Address stable.
  - [ ] Current state shown.
  - [ ] No old version.
  - [ ] Withdrawn handled.
- **Test plan:** unit (address), integration (change then open).
- **Sources:** our design.
- **Baseline:** `[ ]` address stability unstated.
- **Arabic and RTL:** Not applicable.

### MKT-8603 Sharing from inside the app

- **Parent / sub-features:** child of MKT-8600, children MKT-8603.1 (one path), MKT-8603.2 (no message), MKT-8603.3 (limits)
- **What it does:** Uses one share path rather than a second one with its own behaviour.
- **Rules and edge cases:**
  - 1. The share action is the same path from the item page, the installed list and search results.
  - 2. The app never composes a message, a caption or a recommendation to send with the link.
  - 3. The app never opens a messaging app on the reader's behalf beyond the device share sheet.
  - 4. The app never shares an item the reader has not opened.
  - 5. A test asserts one path from three places.
  - 6. A test asserts no message is composed.
  - 7. A test asserts nothing is shared without an action.
- **Data:** item address.
- **API and events:** none.
- **UI:** the item page, installed list and search.
- **Repo placement:** item page, installed list.
- **Dependencies:** MKT-8600
- **Acceptance:**
  - [ ] One path.
  - [ ] No composed message.
  - [ ] Device share sheet only.
  - [ ] Never automatic.
- **Test plan:** unit (path), integration (three entry points).
- **Sources:** our design.
- **Baseline:** `[ ]` one path unstated.
- **Arabic and RTL:** The action is translated.

### MKT-8604 What sharing does not promise

- **Parent / sub-features:** child of MKT-8600, children MKT-8604.1 (no tracking), MKT-8604.2 (wording), MKT-8604.3 (limits)
- **What it does:** Keeps a shared link from becoming a referral or a tracked invitation.
- **Rules and edge cases:**
  - 1. The app records no opens, no clicks and no count of how many times a link was shared.
  - 2. The publisher is never shown who shared an item or how often.
  - 3. No copy calls a link a referral, an invite or a trackable link (MKT-7104).
  - 4. The help states that sharing hands over the item's address, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no open is recorded.
  - 7. A test asserts no share count exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8600
- **Acceptance:**
  - [ ] No tracking.
  - [ ] Nothing shown to publishers.
  - [ ] No referral wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
