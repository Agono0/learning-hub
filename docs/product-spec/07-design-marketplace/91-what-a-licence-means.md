# 07.91 Design marketplace: what a licence line means

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`. Installing an item is MKT-8500; the surfaces a design uses are MKT-8900. This covers the one line about what a reader may do with a design.

### MKT-9100 The licence line on an item

- **Parent / sub-features:** child of MKT-8500, children MKT-9100.1 (the line), MKT-9100.2 (one choice), MKT-9100.3 (limits)
- **What it does:** States in one sentence what a reader may do with a design they install, in the app's own words.
- **Rules and edge cases:**
  - 1. An item carries one licence choice from two: use it in your own pages, or use it and share pages made with it.
  - 2. The licence is written as one plain sentence on the listing, in the app's words, and never as a name such as a licence title.
  - 3. The narrower choice is the default for a new item, so a publisher has to choose the wider one on purpose.
  - 4. A publisher sets the licence when publishing, and the app never changes it afterwards without the publisher doing so.
  - 5. The licence covers the design's blocks and its surfaces, and says nothing about an image a user puts in a page later.
  - 6. The app never shows a licence on an item that is not published.
  - 7. Where a publisher changes the licence, people who already installed the item keep the licence they installed under.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8500.
- **Acceptance:**
  - [ ] Two choices, one sentence.
  - [ ] Narrow default.
  - [ ] Publisher sets it.
  - [ ] Covers blocks and surfaces only.
  - [ ] Installed copies keep their terms.
- **Test plan:** unit (licence at install time), copy review of both sentences.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists and nothing states terms; `apps/web/src/lib/plugins.ts` loads a plugin the user already has.
- **Arabic and RTL:** Both sentences are translated.

### MKT-9101 A design installed and then shared

- **Parent / sub-features:** child of MKT-9100, children MKT-9101.1 (share), MKT-9101.2 (the other choice), MKT-9101.3 (limits)
- **What it does:** Decides what the app does when a user shares a page built on a design whose licence is the narrower one.
- **Rules and edge cases:**
  - 1. A page built on a narrower licence design can be shared with the people the user chooses, and the app does not block the share.
  - 2. The shared page shows the design's name at its foot in one line, so a reader can see where the page's blocks came from.
  - 3. The app never lets a user republish a design they installed as their own, under either licence choice.
  - 4. The app never charges for a share and never counts shares against a licence.
  - 5. A page built on a wider licence design shows the design's name at its foot in the same way, since the name is not a condition.
  - 6. The app never removes a design's name from a shared page, and a user cannot hide it.
  - 7. Where a design is unpublished later, a page built on it keeps drawing and keeps the name.
- **Data:** pages, shares.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** MKT-9100.
- **Acceptance:**
  - [ ] Sharing not blocked.
  - [ ] Design named at the foot.
  - [ ] No republishing an install.
  - [ ] Name shown under both choices.
  - [ ] Name cannot be hidden.
- **Test plan:** unit (share a page built on an installed design), read the foot line.
- **Sources:** our design.
- **Baseline:** `[ ]` no design is installed into a page today, so no share carries a name.
- **Arabic and RTL:** The foot line is translated and follows the page's direction.

### MKT-9102 A design with an image the publisher made

- **Parent / sub-features:** child of MKT-9100, children MKT-9102.1 (images), MKT-9102.2 (fonts), MKT-9102.3 (limits)
- **What it does:** Keeps the licence from appearing to grant rights in pictures or fonts a design shows in its preview.
- **Rules and edge cases:**
  - 1. A design carries no images of its own, so a licence never covers a picture.
  - 2. A design carries no fonts, as MKT-8904 says, so a licence never covers a typeface.
  - 3. A listing's screenshots are the publisher's own and are shown to describe the item, and the licence says nothing about them.
  - 4. The app never stores a screenshot for a reader to download, and a reader cannot take one out of the listing.
  - 5. Where a publisher's screenshot holds someone else's picture, the app takes it down when the publisher is asked to, on the rule in MKT-8700.
  - 6. The app never reads a licence out of a screenshot's contents.
  - 7. The licence line never uses the words copyright, trademark or rights, since the app grants nothing beyond the two choices.
- **Data:** listing, screenshots.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9100.
- **Acceptance:**
  - [ ] No image or font in a design.
  - [ ] Screenshots not downloadable.
  - [ ] Take down path named.
  - [ ] No rights language.
  - [ ] Licence covers blocks and surfaces.
- **Test plan:** copy review, check no download path for a screenshot.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record holds images or fonts.
- **Arabic and RTL:** Direction independent.

### MKT-9103 An item installed before its licence changed

- **Parent / sub-features:** child of MKT-9100, children MKT-9103.1 (kept terms), MKT-9103.2 (shown), MKT-9103.3 (limits)
- **What it does:** Keeps the terms a user installed under, and says which terms those were.
- **Rules and edge cases:**
  - 1. The terms a user installed under are kept with the install and never change when the listing's licence changes.
  - 2. The user's installed list shows the terms for each design in one line, so the user can see what applies.
  - 3. The app never asks a user to accept new terms for a design they already installed.
  - 4. Where a user installs the same design again after a licence change, the newest install carries the newer terms and the older install keeps its own.
  - 5. The app never removes an install because its terms are older.
  - 6. The listing shows the licence as it stands now and never a history of licences.
  - 7. Where a publisher unpublishes a design, the installed terms stay readable on the user's install.
- **Data:** installs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-9100.
- **Acceptance:**
  - [ ] Terms kept per install.
  - [ ] Terms shown in the installed list.
  - [ ] No re-acceptance asked.
  - [ ] Older install keeps its terms.
  - [ ] No licence history on the listing.
- **Test plan:** unit (install, change licence, read both installs), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** The line is translated.

### MKT-9104 What the licence does not do

- **Parent / sub-features:** child of MKT-9100, children MKT-9104.1 (no legal advice), MKT-9104.2 (no enforcement), MKT-9104.3 (limits)
- **What it does:** Keeps the app from presenting its two choices as legal terms or as something it enforces.
- **Rules and edge cases:**
  - 1. No copy calls the licence line legal, binding or a contract, since the app is stating what it allows in its own product.
  - 2. The app never checks whether a page follows a licence and keeps no report of a design used against its terms.
  - 3. A publisher cannot ask the app to take down a page built on their design, and the app points them to the take down path for a screenshot instead.
  - 4. The app never charges for a licence and never lets a publisher charge for one.
  - 5. No copy promises that the two choices cover every use a person could make of a design.
  - 6. The app never shows a licence on a design's preview where a reader cannot install it.
  - 7. The help states in one sentence that the licence says what the app allows, in the app's words.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9100.
- **Acceptance:**
  - [ ] No legal claim.
  - [ ] No enforcement.
  - [ ] No paid licence.
  - [ ] No completeness claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no enforcement path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no licence exists to enforce.
- **Arabic and RTL:** The sentence is translated.
