# 06.127 Page designer: a page that will not open

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A failed save is DSG-8400, an offline page is DSG-8800 and a deleted page is DSG-6200. No load failure path exists for a page at this commit.

### DSG-12800 A page whose blocks will not load

- **Parent / sub-features:** child of DSG-2100, children DSG-12800.1 (the screen), DSG-12800.2 (the words), DSG-12800.3 (limits)
- **What it does:** Tells a user a page could not be opened in one line and leaves the list reachable.
- **Rules and edge cases:**
  - 1. A page that will not load shows one line in the app's own words and a way back to the list.
  - 2. The app never shows an empty page with no explanation and never shows a blank frame.
  - 3. The line never shows an error code, an address or a file name.
  - 4. The app never retries on its own and never asks the user to try again.
  - 5. The app never keeps a half loaded page on screen.
  - 6. The app never removes the page from the list because it will not open.
  - 7. The app never sends a report about the failure.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] One line, app's words.
  - [ ] Way back to the list.
  - [ ] No error code.
  - [ ] No retry.
  - [ ] Page kept in the list.
- **Test plan:** unit (page that fails to load), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no page load failure path exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### DSG-12801 A page that opens with some blocks missing

- **Parent / sub-features:** child of DSG-12800, children DSG-12801.1 (the page), DSG-12801.2 (the block), DSG-12801.3 (limits)
- **What it does:** Keeps a page readable when one of its blocks cannot be read, without hiding the gap.
- **Rules and edge cases:**
  - 1. A page opens with the blocks it can read and shows one line where a block could not be read.
  - 2. The line sits in the block's own place and the app never moves the other blocks together.
  - 3. The app never drops the block silently and never shows nothing where it was.
  - 4. The line never shows the block's own content and never shows a code.
  - 5. The app never saves the page without the block and never rewrites what it could not read.
  - 6. A page with several unreadable blocks shows one line per block and the app never shows one line for all of them.
  - 7. The app never asks the user to fix the block.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12800.
- **Acceptance:**
  - [ ] Readable blocks shown.
  - [ ] Line in place.
  - [ ] Nothing dropped silently.
  - [ ] Nothing saved over it.
  - [ ] One line per block.
- **Test plan:** unit (page with one unreadable block), visual check of the gap.
- **Sources:** our design.
- **Baseline:** `[ ]` no page load failure path exists at commit 37105ab.
- **Arabic and RTL:** The line follows the page's direction.

### DSG-12802 A page that will not open while offline

- **Parent / sub-features:** child of DSG-12800, children DSG-12802.1 (the page), DSG-12802.2 (the words), DSG-12802.3 (limits)
- **What it does:** Keeps a page that was never opened on the device from reading as broken.
- **Rules and edge cases:**
  - 1. A page never opened on the device shows one line about being offline and the app never shows the load failure line.
  - 2. A page opened before shows the copy on the device, on the rule in DSG-8800.
  - 3. The app never shows a page it has no copy of and never shows an empty frame.
  - 4. The app never keeps a page waiting on the network and never shows a spinner that does not end.
  - 5. The line names the state in the app's own words and the app never names the network.
  - 6. The app never retries on its own and never asks the user to check their connection.
  - 7. A page that opens after the connection returns shows its content and the app says nothing about the wait.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12800.
- **Acceptance:**
  - [ ] Offline line used.
  - [ ] Cached copy shown.
  - [ ] No empty frame.
  - [ ] No endless spinner.
  - [ ] No retry.
- **Test plan:** unit (offline open of a page never opened), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no offline page path exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### DSG-12803 A page that will not open for a reader

- **Parent / sub-features:** child of DSG-12800, children DSG-12803.1 (the reader), DSG-12803.2 (the owner), DSG-12803.3 (limits)
- **What it does:** Keeps a shared page that will not open from showing the owner's own failure line.
- **Rules and edge cases:**
  - 1. A reader of a shared page sees one line in the app's own words and the app never shows the owner's own error.
  - 2. The line never says the page is broken and never blames the owner.
  - 3. The app never shows the page's blocks in part to a reader.
  - 4. The app never asks the reader to contact the owner.
  - 5. The owner's own view of the same page follows DSG-12800 and the app never shows one line to both.
  - 6. The app never keeps the shared page's address in the reader's list.
  - 7. The app never counts failed opens.
- **Data:** pages.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** page view.
- **Dependencies:** DSG-12800.
- **Acceptance:**
  - [ ] Reader's own line.
  - [ ] No blame.
  - [ ] Nothing shown in part.
  - [ ] Nothing asked of the reader.
  - [ ] No counts.
- **Test plan:** unit (shared page that fails), visual check as a reader.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared page exists in the app at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's language.

### DSG-12804 What a failed open never does

- **Parent / sub-features:** child of DSG-12800, children DSG-12804.1 (no data loss), DSG-12804.2 (no message), DSG-12804.3 (limits)
- **What it does:** Keeps a page that will not open from taking anything with it.
- **Rules and edge cases:**
  - 1. A failed open never deletes a page and never changes its stored blocks.
  - 2. The app never marks a page as broken in the list.
  - 3. The app never sends a message about a page that will not open.
  - 4. The app never shows the failure on the app's own home screen.
  - 5. The app never keeps a page from being edited after a failed open.
  - 6. The app never counts failed opens and never reports one.
  - 7. The help states in one sentence that a page that will not open is left as it was.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12800.
- **Acceptance:**
  - [ ] Nothing deleted.
  - [ ] Not marked broken.
  - [ ] No messages.
  - [ ] Not shown elsewhere.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (page values after a failed open).
- **Sources:** our design.
- **Baseline:** `[ ]` no page load failure path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
