# 07.111 Design marketplace: taking a design off the device

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The installed list is MKT-10700 and plugin loading is `apps/web/src/lib/plugins.ts`. Nothing removes an installed design today.

### MKT-11100 Removing an installed design

- **Parent / sub-features:** child of MKT-10700, children MKT-11100.1 (the removal), MKT-11100.2 (the pages), MKT-11100.3 (limits)
- **What it does:** Takes a design off the device and leaves the pages that use it readable.
- **Rules and edge cases:**
  - 1. Removing a design takes it off the device and the app never keeps a copy.
  - 2. A page that used the design stays readable and shows the app's own look where the design was, and the app never blanks the page.
  - 3. The app never deletes a page because a design was removed.
  - 4. The app never asks a user to confirm a removal and never offers an undo.
  - 5. The app never removes a design a page needs without saying so first, and the line names the page count in the app's own words.
  - 6. The app never removes a design that is loading at that moment and never interrupts a page.
  - 7. The app never reports a removal and never shows a message after one.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] Gone from the device.
  - [ ] Pages still readable.
  - [ ] No page deleted.
  - [ ] No confirmation.
  - [ ] No message.
- **Test plan:** unit (page render after a removal), visual check of a page that used the design.
- **Sources:** our design.
- **Baseline:** `[ ]` no removal path exists for an installed design at commit 37105ab; `apps/web/src/lib/plugins.ts` only loads plugins.
- **Arabic and RTL:** Direction independent.

### MKT-11101 A design removed while its page is open

- **Parent / sub-features:** child of MKT-11100, children MKT-11101.1 (the open page), MKT-11101.2 (the next open), MKT-11101.3 (limits)
- **What it does:** Keeps an open page whole when its design goes away underneath it.
- **Rules and edge cases:**
  - 1. An open page keeps its look until the user leaves it, and the app never redraws it without the design mid-read.
  - 2. The app never closes the page and never asks the user to reload.
  - 3. The next time the page opens it shows the app's own look, and the app says nothing about the change.
  - 4. The app never shows a broken layout in place of the design.
  - 5. A page whose design is removed keeps its text, its blocks and its own settings.
  - 6. The app never reopens the page on its own to apply the change.
  - 7. The app never keeps the design in memory after the page closes.
- **Data:** pages, installed designs.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11100.
- **Acceptance:**
  - [ ] Open page unchanged.
  - [ ] Never closed.
  - [ ] Next open uses the app's look.
  - [ ] No broken layout.
  - [ ] Nothing kept in memory.
- **Test plan:** check a page open during a removal, unit (next open).
- **Sources:** our design.
- **Baseline:** `[ ]` no removal path exists for an installed design at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11102 Removing every design at once

- **Parent / sub-features:** child of MKT-11100, children MKT-11102.1 (the action), MKT-11102.2 (the pages), MKT-11102.3 (limits)
- **What it does:** Clears the installed designs in one action without touching pages or other settings.
- **Rules and edge cases:**
  - 1. Removing every design takes them all off the device in one action, and the app never leaves one behind.
  - 2. Every page stays readable in the app's own look, on the rule in MKT-11100.
  - 3. The app never touches the user's pages, habits or sessions in the same action.
  - 4. The app never keeps a list of what was removed and never offers to put it back.
  - 5. The app never asks a user to confirm the action, and the action sits at the end of the installed list.
  - 6. A device with no installed designs shows no such action.
  - 7. The app never runs the action on a schedule and never clears designs on its own.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11100.
- **Acceptance:**
  - [ ] All designs gone.
  - [ ] Pages readable.
  - [ ] Nothing else touched.
  - [ ] No restore list.
  - [ ] Hidden when empty.
- **Test plan:** unit (installed list after clearing), check other data unchanged.
- **Sources:** our design.
- **Baseline:** `[ ]` no removal path exists for an installed design at commit 37105ab.
- **Arabic and RTL:** The action's label is translated.

### MKT-11103 A design that comes back

- **Parent / sub-features:** child of MKT-11100, children MKT-11103.1 (the listing), MKT-11103.2 (the page), MKT-11103.3 (limits)
- **What it does:** Keeps a removed design installable again without pretending a page remembers it.
- **Rules and edge cases:**
  - 1. A removed design's listing still offers an install and the app never marks the design as previously installed.
  - 2. Installing it again adds it to the installed list at the end, on the rule in MKT-10700.
  - 3. The app never re-applies the design to a page that used it and never asks whether to.
  - 4. A user who installs it again chooses it for a page themselves, and the app never chooses for them.
  - 5. The app never keeps the design's old settings and never restores them.
  - 6. The app never counts reinstalls and never shows a count.
  - 7. The app never sends the user back to the page that used it.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the listing page, the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11100.
- **Acceptance:**
  - [ ] Listing installs again.
  - [ ] Added at the end.
  - [ ] Page untouched.
  - [ ] Old settings not restored.
  - [ ] No count.
- **Test plan:** unit (install, remove, install), check a page after the second install.
- **Sources:** our design.
- **Baseline:** `[ ]` no removal path exists for an installed design at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11104 What a removal never does

- **Parent / sub-features:** child of MKT-11100, children MKT-11104.1 (no notice), MKT-11104.2 (no account), MKT-11104.3 (limits)
- **What it does:** Keeps a removal a local act with no one else involved.
- **Rules and edge cases:**
  - 1. The app never tells a publisher that their design was removed from a device.
  - 2. The app never changes a listing's install count from a removal and never shows one.
  - 3. The app never needs an account to remove a design.
  - 4. The app never asks the user why they removed it.
  - 5. The app never blocks a reinstall after a removal.
  - 6. The app never removes a design from a second device when one device removes it.
  - 7. The help states in one sentence that removing a design takes it off this device only.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11100.
- **Acceptance:**
  - [ ] Publisher not told.
  - [ ] No install count.
  - [ ] No account needed.
  - [ ] No reason asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no request leaves the device on a removal.
- **Sources:** our design.
- **Baseline:** `[ ]` no removal path exists for an installed design at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
