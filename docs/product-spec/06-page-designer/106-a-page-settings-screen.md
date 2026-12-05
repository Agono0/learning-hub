# 06.106 Page designer: the page's settings screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. A block's appearance is DSG-9200; a page's gap is DSG-9202; a page's address is DSG-10100.

### DSG-10700 What the page settings hold

- **Parent / sub-features:** child of DSG-6000, children DSG-10700.1 (the controls), DSG-10700.2 (what is not there), DSG-10700.3 (limits)
- **What it does:** Gathers a page's own settings on one screen, with nothing about its blocks on it.
- **Rules and edge cases:**
  - 1. The page settings hold the page's name, its address, its gap and its archive state, in that order, and nothing else.
  - 2. Each control saves as the user changes it, and the app never asks the user to save the screen.
  - 3. The screen never holds a block's padding, its surface or its words, since those belong to the block.
  - 4. The app never offers a page a colour, a font, a background image or a width.
  - 5. A setting the user cannot change, because the page is read only, is absent rather than shown as dead.
  - 6. The screen closes on one press and returns the user to the page as it stands.
  - 7. The app never shows the page's block count or its word count on the settings screen.
- **Data:** page.
- **API and events:** none.
- **UI:** the page settings screen.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Four controls in order.
  - [ ] Saved as changed.
  - [ ] Nothing of a block on it.
  - [ ] No colour, font or width.
  - [ ] Absent controls on a read only page.
- **Test plan:** unit (settings on an editable and a read only page), visual check of the screen.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer's page header holds the page's actions and no settings screen exists.
- **Arabic and RTL:** The screen mirrors and its labels are translated.

### DSG-10701 A settings change that affects every block

- **Parent / sub-features:** child of DSG-10700, children DSG-10701.1 (the gap), DSG-10701.2 (undo), DSG-10701.3 (limits)
- **What it does:** Shows the user that a page setting changes the whole page, in one undo step.
- **Rules and edge cases:**
  - 1. Changing the page's gap redraws the page's blocks with the new gap, and the app does not touch the blocks' own padding.
  - 2. The change is one undo step, and undo restores the earlier gap with the blocks in their places.
  - 3. The app never asks the user to confirm a gap change and never shows a preview before it lands.
  - 4. A gap change is kept with the page and reaches a reader's copy on their next open, on the rule in DSG-10301.
  - 5. The app never applies a page's gap to another page and never offers to.
  - 6. Where a page is shared with editing, a gap change made by one person reaches the other as any edit does.
  - 7. The app never changes a block's surface to suit a new gap.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page settings screen.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10700.
- **Acceptance:**
  - [ ] Gap redraws the page.
  - [ ] Block padding untouched.
  - [ ] One undo step.
  - [ ] Reaches a reader on next open.
  - [ ] No surface changed.
- **Test plan:** unit (gap change with undo), check a reader's copy after a change.
- **Sources:** our design.
- **Baseline:** `[ ]` no page gap setting exists.
- **Arabic and RTL:** Direction independent.

### DSG-10702 The settings for a page the user does not own

- **Parent / sub-features:** child of DSG-10700, children DSG-10702.1 (a shared page), DSG-10702.2 (editing), DSG-10702.3 (limits)
- **What it does:** Decides what a person the page was shared with sees in its settings.
- **Rules and edge cases:**
  - 1. A reader who may only read a shared page opens no settings screen, and the app offers no control that would.
  - 2. A person the page was shared with for editing sees the page's name, address and gap and may change them.
  - 3. The app never shows the archive state to a person the page was shared with, since archiving is the owner's alone.
  - 4. A person who edits a shared page may not change its address, and the app leaves that control out for them.
  - 5. The app never shows a shared page's owner to a reader on the settings screen.
  - 6. A person whose share ends while the settings screen is open loses the screen on the next press, and the app keeps no change they made.
  - 7. The app never lets a person rename a page they were shared for editing, since a name is the owner's.
- **Data:** page, shares.
- **API and events:** none.
- **UI:** the page settings screen.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10700.
- **Acceptance:**
  - [ ] No settings for a read only share.
  - [ ] Name, address and gap for an editing share.
  - [ ] No archive state for a shared page.
  - [ ] Address left out.
  - [ ] No change kept after a share ends.
- **Test plan:** unit (settings as a reader and as an editor), check a share ending mid screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route and no settings screen exist.
- **Arabic and RTL:** The screen mirrors.

### DSG-10703 Settings on a phone

- **Parent / sub-features:** child of DSG-10700, children DSG-10703.1 (the sheet), DSG-10703.2 (the controls), DSG-10703.3 (limits)
- **What it does:** Opens the page settings as a sheet on a phone rather than a screen of its own.
- **Rules and edge cases:**
  - 1. The settings open as a sheet over the page, and the page's name stays in view behind it.
  - 2. The sheet holds the four controls and closes on a press outside it or on the control that closes it.
  - 3. The app never opens a keyboard when the sheet opens, since a name is changed on a second press.
  - 4. A gap control moves in steps a thumb can follow, and the app never opens a number field for it.
  - 5. The sheet never covers the whole screen and never scrolls, since four controls fit.
  - 6. The app never asks the user to confirm closing the sheet, since every control saves as it changes.
  - 7. A sheet opened on a small phone keeps all four controls in view at the largest text setting.
- **Data:** page.
- **API and events:** none.
- **UI:** the page settings sheet on a phone.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10700.
- **Acceptance:**
  - [ ] Sheet over the page.
  - [ ] Four controls.
  - [ ] No keyboard on open.
  - [ ] No number field for the gap.
  - [ ] No scrolling.
- **Test plan:** device check on a small phone at the largest text setting.
- **Sources:** our design.
- **Baseline:** `[ ]` no settings screen exists.
- **Arabic and RTL:** The sheet mirrors and its labels are translated.

### DSG-10704 What the settings screen does not offer

- **Parent / sub-features:** child of DSG-10700, children DSG-10704.1 (no templates), DSG-10704.2 (no export), DSG-10704.3 (limits)
- **What it does:** Keeps the settings screen from becoming a place to copy, export or restyle a page.
- **Rules and edge cases:**
  - 1. The screen offers no way to duplicate a page, to make one from a design or to export one, and those live elsewhere or nowhere.
  - 2. The screen holds no sharing controls, since sharing is a page action and not a setting.
  - 3. The app never offers a page a theme, a set of tokens or a look of its own.
  - 4. The screen never shows a page's creation day or the day it was last edited.
  - 5. The app never puts a page's settings into a shared page's copy, and a reader cannot see them.
  - 6. No copy calls the settings a page's properties, its metadata or its options.
  - 7. The help states in one sentence that a page's settings hold its name, its address, its gap and its archive state.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10700.
- **Acceptance:**
  - [ ] No duplicate, template or export.
  - [ ] No sharing controls.
  - [ ] No theme.
  - [ ] No dates.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the screen's controls against the entry.
- **Sources:** our design.
- **Baseline:** `[ ]` no settings screen exists.
- **Arabic and RTL:** The sentence is translated.
