# 06.100 Page designer: a page's own address

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/` and the share route. Sharing a page is MKT-8600 from the marketplace side; a page's archive state is DSG-9600.

### DSG-10100 Naming a page's address

- **Parent / sub-features:** child of DSG-6000, children DSG-10100.1 (the address), DSG-10100.2 (change), DSG-10100.3 (limits)
- **What it does:** Gives a page an address a user can read and change, instead of a string of characters.
- **Rules and edge cases:**
  - 1. A page's address is made from its name when the page is made, in the letters and digits the name holds.
  - 2. A user may change the address from the page's settings, and the app refuses an address another of the user's pages already holds with one line.
  - 3. An address holds at most sixty characters and no spaces, and the app replaces a space with a joining mark rather than refusing.
  - 4. Where a name holds letters the address cannot carry, such as Arabic letters, the app uses a short number instead of guessing at a transliteration.
  - 5. Changing an address never changes the page's name, its blocks or its place in a collection.
  - 6. The app never reuses an address a page has given up, and the old address stops opening the page.
  - 7. A page's address is shown in the page's settings, and the app never shows it on the page itself.
- **Data:** page.
- **API and events:** none.
- **UI:** the page settings.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Address from the name.
  - [ ] Changeable, duplicates refused.
  - [ ] Sixty character cap.
  - [ ] Arabic names get a short number.
  - [ ] Name and blocks untouched.
- **Test plan:** unit (address build from names in both languages, duplicate refusal), check the old address after a change.
- **Sources:** our design.
- **Baseline:** `[ ]` a page has an identifier the app makes and no readable address a user can change.
- **Arabic and RTL:** An address is drawn left to right whatever the page's direction.

### DSG-10101 An address a reader was given

- **Parent / sub-features:** child of DSG-10100, children DSG-10101.1 (shared), DSG-10101.2 (after a change), DSG-10101.3 (limits)
- **What it does:** Decides what happens to a shared page's address when the owner changes it.
- **Rules and edge cases:**
  - 1. A page's address opens the page for a reader the owner shared it with, and for no one else.
  - 2. Where the owner changes the address, the old address stops working and a reader holding it sees one line saying the page has moved.
  - 3. The app never forwards an old address to the new one on its own, since forwarding would open a page to anyone holding the old link.
  - 4. A reader who was shared the page before the change keeps their access at the new address, since the share belongs to the page and not to the address.
  - 5. The one line never names the new address, so a reader without access learns nothing.
  - 6. A page's address is never shared by the app on the owner's behalf, and the app never mails an address to anyone.
  - 7. Where an address is changed while a reader is reading, their copy keeps drawing until they leave.
- **Data:** page, shares.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-10100.
- **Acceptance:**
  - [ ] Address opens for shared readers.
  - [ ] Old address says the page moved.
  - [ ] No forwarding.
  - [ ] Access kept through a change.
  - [ ] New address never named.
- **Test plan:** unit (change the address and read the old one), check a reader's access after a change.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists to open a page by address.
- **Arabic and RTL:** The one line is translated.

### DSG-10102 An address that looks like another

- **Parent / sub-features:** child of DSG-10100, children DSG-10102.1 (letters), DSG-10102.2 (case), DSG-10102.3 (limits)
- **What it does:** Keeps two addresses from looking the same to a reader's eye.
- **Rules and edge cases:**
  - 1. An address holds lower case letters, digits and the joining mark only, and the app draws a capital as its lower case letter.
  - 2. Two addresses that differ only in capitals are the same address, and the app refuses the second.
  - 3. An address holds no mark that looks like a letter, and the app refuses one that does, with one line.
  - 4. The app never suggests a different address when one is refused, and it never adds a number to make one fit.
  - 5. Where a name would make an address that another page holds, the page's address gets a short number at its end, and the app does not ask the user.
  - 6. The app never treats two addresses as the same because they look alike to it, and it compares them by their letters exactly.
  - 7. The app keeps no list of reserved addresses and never blocks a word a user wants.
- **Data:** page.
- **API and events:** none.
- **UI:** the page settings.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10100.
- **Acceptance:**
  - [ ] Lower case only.
  - [ ] Capitals do not make a new address.
  - [ ] Lookalike marks refused.
  - [ ] No suggestion on refusal.
  - [ ] Short number on a clash.
- **Test plan:** unit (address pairs that differ by case and by lookalike marks), check a name clash.
- **Sources:** our design.
- **Baseline:** `[ ]` no readable address exists.
- **Arabic and RTL:** Direction independent, since addresses are drawn left to right.

### DSG-10103 An address on a printed page

- **Parent / sub-features:** child of DSG-10100, children DSG-10103.1 (the foot), DSG-10103.2 (no address), DSG-10103.3 (limits)
- **What it does:** Decides what an address does on paper, where a reader cannot press it.
- **Rules and edge cases:**
  - 1. A printed page carries the page's address at the foot of each sheet, as DSG-9500 sets out, so a reader can type it later.
  - 2. The address prints as words and is never drawn as a code a device must read.
  - 3. A page without an address shared with the reader prints no address line.
  - 4. The app never prints an address the reader cannot open, since the address belongs to the page and not to the reader.
  - 5. The address line never includes the app's own domain more than once and never a part the user did not set.
  - 6. Where a page's address changed after a print, the paper keeps the address it was printed with.
  - 7. The app never counts a print against a page and keeps no record of a printed address.
- **Data:** page.
- **API and events:** none.
- **UI:** the browser print dialog.
- **Repo placement:** print styles.
- **Dependencies:** DSG-10100.
- **Acceptance:**
  - [ ] Address at the foot.
  - [ ] Words, not a code.
  - [ ] No line without an address.
  - [ ] No domain repeated.
  - [ ] Paper keeps its address.
- **Test plan:** print preview of a shared page, read the foot line.
- **Sources:** our design.
- **Baseline:** `[ ]` no print styles and no readable address exist.
- **Arabic and RTL:** The address is drawn left to right inside the foot line.

### DSG-10104 What a page address does not do

- **Parent / sub-features:** child of DSG-10100, children DSG-10104.1 (no guessable pages), DSG-10104.2 (no aliases), DSG-10104.3 (limits)
- **What it does:** Keeps an address from becoming a way to find a page nobody shared.
- **Rules and edge cases:**
  - 1. An address alone opens nothing; a page opens only for its owner and for the people it was shared with.
  - 2. The app never opens a page to anyone who types a name that looks like an address, and it never offers a list of addresses.
  - 3. A page holds one address and never a second one, and the app has no aliases.
  - 4. The app never makes an address from a page's blocks, its words or its author.
  - 5. The app never shows an address for a page the user cannot open.
  - 6. No copy calls a page's address a public link, since a page opens for the people it was shared with.
  - 7. The help states in one sentence that a page's address opens it for the people it was shared with.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10100.
- **Acceptance:**
  - [ ] Address alone opens nothing.
  - [ ] No address list.
  - [ ] One address per page.
  - [ ] Not built from content.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (open an address without a share).
- **Sources:** our design.
- **Baseline:** `[ ]` no readable address exists.
- **Arabic and RTL:** The sentence is translated.
