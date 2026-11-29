# 06.66 Page designer: a block that takes a reader somewhere

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from the block library, the block action code and the page routing. Everything below is our design unless a Sources line says otherwise. Sharing and guest views are DSG-4200s; this covers a block whose whole surface acts as a link.

### DSG-6600 What a block can link to

- **Parent / sub-features:** child of DSG-3000, children DSG-6600.1 (targets), DSG-6600.2 (where), DSG-6600.3 (limits)
- **What it does:** Lets a designer make a block open another page, since a page of links is the most common reason for a block to be tappable.
- **Rules and edge cases:**
  - 1. A block can link to another page in the same workspace, a page in a shared workspace the designer can open, or a page the designer has a link to.
  - 2. The target is stored as a page id, never as a title, so renaming the target does not break the link.
  - 3. The designer picks the target from a list of pages they can already open, and cannot paste an arbitrary address.
  - 4. A block can have one link target, and a second target replaces the first rather than being added.
  - 5. The block settings state the target's current title and whether the designer can still open it.
  - 6. A test asserts a renamed target still resolves and that a second target replaces the first.
  - 7. A test asserts no free text address can be set as a target.
- **Data:** block link target.
- **API and events:** none.
- **UI:** a target picker in block settings.
- **Repo placement:** board, blocks.
- **Dependencies:** DSG-3000.
- **Acceptance:**
  - [ ] Page targets only.
  - [ ] Stored as an id.
  - [ ] Picked from reachable pages.
  - [ ] One target per block.
- **Test plan:** unit (target resolution), integration (rename the target).
- **Sources:** our design.
- **Baseline:** `[ ]` no block link rule.
- **Arabic and RTL:** Titles render in their own direction.

### DSG-6601 A link to a page the reader cannot open

- **Parent / sub-features:** child of DSG-6600, children DSG-6601.1 (refused), DSG-6601.2 (state), DSG-6601.3 (limits)
- **What it does:** Keeps a link from telling a reader that a page exists but is closed to them.
- **Rules and edge cases:**
  - 1. Where the reader cannot open the target, the block acts as plain content and does nothing when tapped.
  - 2. The reader is not told the target exists, is private or is restricted, and no message appears.
  - 3. The link never reveals a page title the reader could not see by opening it.
  - 4. The designer sees a line saying the target is not open to readers of this page, so they can fix it before sharing.
  - 5. A shared page never grants access to a target, and a link is never a sharing mechanism.
  - 6. A test asserts nothing happens for a reader without access and that no title leaks.
  - 7. A test asserts the designer sees the line.
- **Data:** access to the target.
- **API and events:** none.
- **UI:** the block for a reader; a line for the designer.
- **Repo placement:** board, sharing.
- **Dependencies:** DSG-6600, DSG-4200.
- **Acceptance:**
  - [ ] Inert for a reader without access.
  - [ ] Nothing revealed.
  - [ ] Designer warned.
  - [ ] Link never grants access.
- **Test plan:** unit (access check), integration (share with a private target).
- **Sources:** our design.
- **Baseline:** `[ ]` no access rule for links.
- **Arabic and RTL:** The designer line is translated.

### DSG-6602 A link whose target was deleted

- **Parent / sub-features:** child of DSG-6600, children DSG-6602.1 (state), DSG-6602.2 (notice), DSG-6602.3 (limits)
- **What it does:** Handles a target that no longer exists, since a dead link on a page is easy to miss.
- **Rules and edge cases:**
  - 1. A block whose target was deleted keeps its content and does nothing when tapped.
  - 2. The block settings state that the target no longer exists and offer to pick another.
  - 3. The page's pre-share check names how many blocks link to a missing page (DSG-4500).
  - 4. The app never deletes the block, and never changes its content because the target is gone.
  - 5. A reader sees no error, since there is nothing for them to do.
  - 6. A test asserts the block is kept and marked for the designer and inert for a reader.
  - 7. A test asserts the pre-share check counts it.
- **Data:** link target.
- **API and events:** none.
- **UI:** block settings and the pre-share check.
- **Repo placement:** board, blocks.
- **Dependencies:** DSG-6600, DSG-4500.
- **Acceptance:**
  - [ ] Block kept.
  - [ ] Designer told.
  - [ ] Counted in the pre-share check.
  - [ ] No reader error.
- **Test plan:** integration (delete a target), unit (count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a deleted target.
- **Arabic and RTL:** The notice is translated.

### DSG-6603 How the link behaves when tapped

- **Parent / sub-features:** child of DSG-6600, children DSG-6603.1 (behaviour), DSG-6603.2 (keyboard), DSG-6603.3 (limits)
- **What it does:** Makes a linked block behave like a link for a pointer, a finger and a keyboard, since it looks like one.
- **Rules and edge cases:**
  - 1. The whole block surface is the target, and there is no smaller invisible hot spot inside it.
  - 2. The block is reachable by keyboard in reading order and opens with the same key a link uses (DSG-6200 rule 1 for order).
  - 3. The block states that it is a link to a screen reader, with the target's title read as the link's name.
  - 4. A long press, a right click and a copy action behave as they do on any link, and the address copied is the page's own address.
  - 5. The block never opens in a new window by default and offers no setting to choose.
  - 6. A test asserts the whole surface is the target and that the block is keyboard reachable.
  - 7. A test asserts the link is announced as a link with its title.
- **Data:** link target.
- **API and events:** none.
- **UI:** the block.
- **Repo placement:** board, blocks.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Whole surface tappable.
  - [ ] Keyboard reachable.
  - [ ] Announced as a link.
  - [ ] No new window setting.
- **Test plan:** unit (keyboard), integration (screen reader check).
- **Sources:** our design.
- **Baseline:** `[ ]` no interaction rule.
- **Arabic and RTL:** The link name renders in its own direction.

### DSG-6604 What a block link does not do

- **Parent / sub-features:** child of DSG-6600, children DSG-6604.1 (no outside), DSG-6604.2 (wording), DSG-6604.3 (limits)
- **What it does:** Keeps a block from being a way to send a reader off the app or to trigger an action.
- **Rules and edge cases:**
  - 1. A block never links to a website outside the app, and there is no external address field.
  - 2. A block never runs an action: it does not create a page, edit data, send anything or open a form.
  - 3. There is no tracking on a block link, no click count and no per reader record.
  - 4. No copy calls a block link a button that does something, since it only opens a page.
  - 5. The help states that a block can link to a page in the workspace, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no external address field and no click tracking exist.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] No external links.
  - [ ] No actions.
  - [ ] No tracking.
  - [ ] Page links only, stated.
- **Test plan:** copy review, unit (no external field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
