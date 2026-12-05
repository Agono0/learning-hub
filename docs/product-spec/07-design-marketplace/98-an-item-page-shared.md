# 07.98 Design marketplace: an item page shared with someone

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Sharing an item page from the app is MKT-8600; saving an item is MKT-9500.

### MKT-9800 An item page sent to a person

- **Parent / sub-features:** child of MKT-8600, children MKT-9800.1 (the address), MKT-9800.2 (what opens), MKT-9800.3 (limits)
- **What it does:** Gives an item page an address a user can send, and opens the item for whoever has it.
- **Rules and edge cases:**
  - 1. An item page's address opens the listing for anyone holding it, since a published listing is meant to be seen.
  - 2. The address carries nothing about the reader who sent it, and the app never adds a sender's name to a link.
  - 3. An address to an unpublished item shows one line and no listing.
  - 4. The app never opens a listing differently for a person who arrived from a link, beyond showing the item.
  - 5. A link's address opens the item's current state and never the state it had when the link was sent.
  - 6. The app never counts how many times a link was opened and never tells a publisher about a share.
  - 7. A link opened on a device without the app shows the listing's words and its preview, and offers no install.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8600.
- **Acceptance:**
  - [ ] Address opens the listing.
  - [ ] Nothing about the sender in it.
  - [ ] Unpublished shows one line.
  - [ ] Current state shown.
  - [ ] No open counts.
- **Test plan:** unit (open a link to an unpublished item), check the link's contents.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing and no item address exist; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The listing draws in the reader's language and direction.

### MKT-9801 An item page opened by someone without the app

- **Parent / sub-features:** child of MKT-9800, children MKT-9801.1 (the words), MKT-9801.2 (no install), MKT-9801.3 (limits)
- **What it does:** Shows a reader without the app enough to decide, without pretending they can install.
- **Rules and edge cases:**
  - 1. A reader without the app sees the item's name, its publisher, its licence line, its block count and its surfaces.
  - 2. The preview draws the design's first ten blocks, as MKT-8902 sets out, and no screenshot gallery is shown in place of it.
  - 3. The install control is absent rather than refused, and the app never shows a disabled button.
  - 4. The app never asks a reader without the app to make an account and never collects an address.
  - 5. The page offers no saved list and no browsing, since there is no account behind it.
  - 6. The app never hides the item's words behind a sign in, and the listing reads whole.
  - 7. The page never claims the app is needed for anything beyond installing the design.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9800.
- **Acceptance:**
  - [ ] Facts shown.
  - [ ] Preview drawn.
  - [ ] Install control absent.
  - [ ] No account asked for.
  - [ ] Listing reads whole.
- **Test plan:** open an item address on a device without the app, read the page.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing route exists.
- **Arabic and RTL:** The page follows the reader's language.

### MKT-9802 A link to an item that was withdrawn

- **Parent / sub-features:** child of MKT-9800, children MKT-9802.1 (the line), MKT-9802.2 (installs), MKT-9802.3 (limits)
- **What it does:** Tells a reader plainly that an item is gone, and keeps what they installed working.
- **Rules and edge cases:**
  - 1. A link to a withdrawn item shows one line saying the item is no longer listed, and nothing about why.
  - 2. A reader who installed the item keeps it and sees it in their installed list, as MKT-9001 says of a publisher leaving.
  - 3. The app never shows a withdrawn item's words, its preview or its screenshots to a reader arriving from a link.
  - 4. The one line never names the publisher or the date of the withdrawal.
  - 5. The app never offers a reader a similar item in place of a withdrawn one.
  - 6. A publisher's own view of their withdrawn item keeps its words and its history, since they may publish it again.
  - 7. The app never keeps a withdrawn item in search results or in a category's browse.
- **Data:** listing, installs.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9800.
- **Acceptance:**
  - [ ] One line, no reason.
  - [ ] Installs keep working.
  - [ ] Nothing of the item shown.
  - [ ] No similar item offered.
  - [ ] Out of search and browse.
- **Test plan:** unit (withdraw an item, open its link, read an install), check search.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing state exists.
- **Arabic and RTL:** The line is translated.

### MKT-9803 An item page shared inside the app

- **Parent / sub-features:** child of MKT-9800, children MKT-9803.1 (the send), MKT-9803.2 (the words), MKT-9803.3 (limits)
- **What it does:** Sends an item's address from the app, with words the user writes and nothing the app writes for them.
- **Rules and edge cases:**
  - 1. Sending an item uses the device's own share with the item's address, and the app writes no message of its own.
  - 2. The app never names the recipient, never picks one and never sends on its own.
  - 3. Where the app offers a short line beside the address, it is the item's name and nothing more.
  - 4. The app never attaches a screenshot to a share and never sends a picture of the item.
  - 5. The app never counts a share and never tells the publisher that their item was sent.
  - 6. A user who cancels the device's share sends nothing, and the app says nothing about it.
  - 7. The app never remembers who a user sent an item to.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9800.
- **Acceptance:**
  - [ ] Device share only.
  - [ ] No message written by the app.
  - [ ] Recipient never chosen by the app.
  - [ ] No picture attached.
  - [ ] No share count.
- **Test plan:** device check of the share sheet, check the shared contents.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing page exists to share from.
- **Arabic and RTL:** The device's share follows its own language.

### MKT-9804 What sharing an item page does not do

- **Parent / sub-features:** child of MKT-9800, children MKT-9804.1 (no access), MKT-9804.2 (no tracking), MKT-9804.3 (limits)
- **What it does:** Keeps a shared link from granting anything beyond reading a published listing.
- **Rules and edge cases:**
  - 1. A link to an item grants no access to a page, a design's blocks or another person's work.
  - 2. The app never puts a reader's name, an account or a token in an item's address.
  - 3. The app never adds a part to the address to follow who opened it, and keeps no record of opens.
  - 4. A link never expires, since a published listing stays readable while it is published.
  - 5. The app never revokes a link a user sent, and withdrawing the item is how a listing stops being readable.
  - 6. No copy says a link is private, since a published listing is readable by anyone holding its address.
  - 7. The help states in one sentence that an item's address opens its listing for anyone who has it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9800.
- **Acceptance:**
  - [ ] No access granted.
  - [ ] Nothing about a reader in the address.
  - [ ] No tracking part.
  - [ ] No expiry.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the address's parts.
- **Sources:** our design.
- **Baseline:** `[ ]` no item address exists.
- **Arabic and RTL:** The sentence is translated.
