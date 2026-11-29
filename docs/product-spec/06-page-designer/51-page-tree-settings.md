# 06.51 Page designer: settings that carry down a page tree

Repo checked at commit 6ee60a6f. Template: `../00-entry-template.md`. Baseline read from the board code, page settings and the guest link code. Everything below is our design unless a Sources line says otherwise. Guest links across a tree are DSG-2904; this covers how settings move between a parent page and its children.

### DSG-5100 A parent page and its children

- **Parent / sub-features:** child of DSG-2300, children DSG-5100.1 (tree), DSG-5100.2 (depth), DSG-5100.3 (limits)
- **What it does:** Defines a page tree in the designer, so a set of pages can share a style without being one page.
- **Rules and edge cases:**
  - 1. A page can have child pages, up to three levels deep, and a page has at most 20 children.
  - 2. A child page is an ordinary page: it can be opened, edited, shared and exported on its own.
  - 3. Moving a page into a tree never changes its content or its access state.
  - 4. A page cannot be its own ancestor, and a move that would create a loop is refused with the reason.
  - 5. Deleting a parent asks once about its children, offering to move them up a level or archive them with it.
  - 6. A tree is a designer concept only: a guest sees the pages they were given links to, not a tree (DSG-2904).
  - 7. A test asserts a loop move is refused and the tree is unchanged.
- **Data:** page parent and child links.
- **API and events:** none.
- **UI:** an indented page list in board settings.
- **Repo placement:** board, page settings.
- **Dependencies:** DSG-2300.
- **Acceptance:**
  - [ ] Three levels, 20 children.
  - [ ] Children are ordinary pages.
  - [ ] Loop moves refused.
  - [ ] Parent deletion asks about children.
- **Test plan:** unit (tree rules), integration (move and delete).
- **Sources:** our design.
- **Baseline:** `[ ]` no page tree.
- **Arabic and RTL:** The indented list mirrors; page titles keep their script.

### DSG-5101 Which settings a child inherits

- **Parent / sub-features:** child of DSG-5100, children DSG-5101.1 (inherited), DSG-5101.2 (not inherited), DSG-5101.3 (limits)
- **What it does:** Names exactly what a child page takes from its parent, so inheritance is a short list rather than a guess.
- **Rules and edge cases:**
  - 1. A child inherits four things: the page width, the type scale, the density and the icon style (DSG-200, DSG-201, DSG-205).
  - 2. A child never inherits blocks, block settings, the page source, the title, the access state or the guest links.
  - 3. A child that sets its own value for an inherited setting stops inheriting that one setting, and the others keep flowing.
  - 4. The child's settings panel marks each inherited value with the parent's name, so the source is visible.
  - 5. Changing a parent's value changes every child that still inherits it, and the change is one save on the parent.
  - 6. A child's own value is kept if the parent later changes, and the panel says the child overrides it.
  - 7. A test asserts a parent change reaches inheriting children only.
- **Data:** inherited values and overrides.
- **API and events:** none.
- **UI:** inherited markers in the child's settings.
- **Repo placement:** page settings, board.
- **Dependencies:** DSG-5100.
- **Acceptance:**
  - [ ] Four inherited settings only.
  - [ ] Blocks and access never inherited.
  - [ ] Per setting override.
  - [ ] Overrides survive parent changes.
- **Test plan:** unit (inheritance matrix), integration (parent change).
- **Sources:** our design.
- **Baseline:** `[ ]` no inheritance.
- **Arabic and RTL:** Inherited direction rules follow the parent; markers are translated.

### DSG-5102 Breaking inheritance

- **Parent / sub-features:** child of DSG-5101, children DSG-5102.1 (action), DSG-5102.2 (restore), DSG-5102.3 (limits)
- **What it does:** Makes it clear how a child stops inheriting, and how it can start again.
- **Rules and edge cases:**
  - 1. Editing an inherited value in a child breaks inheritance for that setting, and the panel states it in one line.
  - 2. A child can be restored to inheriting in one action, which takes the parent's current value and discards the child's own.
  - 3. Restoring asks once, naming that the child's own value will be lost.
  - 4. Breaking and restoring are undoable in the session (DSG-4302) and appear in page history as setting changes (DSG-4300).
  - 5. Breaking inheritance never changes the child's blocks or content.
  - 6. A moved child keeps its overrides and inherits the new parent for the settings it did not override.
  - 7. A test asserts restoring inheritance applies the parent's current value.
- **Data:** override state.
- **API and events:** none.
- **UI:** a restore action per inherited setting.
- **Repo placement:** page settings.
- **Dependencies:** DSG-5101.
- **Acceptance:**
  - [ ] Editing breaks inheritance with a stated line.
  - [ ] One action restores.
  - [ ] Restore asks once.
  - [ ] Moved child keeps overrides.
- **Test plan:** unit (restore value), integration (move a child).
- **Sources:** our design.
- **Baseline:** `[ ]` no override controls.
- **Arabic and RTL:** The line and confirmation are translated.

### DSG-5103 Inheritance and shared pages

- **Parent / sub-features:** child of DSG-5100, children DSG-5103.1 (guest), DSG-5103.2 (editor), DSG-5103.3 (limits)
- **What it does:** Keeps inheritance from becoming a way to change a page someone else is looking at without a share action.
- **Rules and edge cases:**
  - 1. A guest sees the child's resolved values, never the parent's settings or the fact that it inherits.
  - 2. An editor with edit access can change a child's own value but cannot change the parent's value, since the parent is a different page.
  - 3. A parent change that reaches a shared child does not create a new guest link and does not change the child's access state.
  - 4. The owner is not told about a parent change reaching a shared child, since it is their own action.
  - 5. Revoking a child's access leaves its inheritance intact for when access is restored (DSG-4201 rule 5).
  - 6. A shared child never exposes the parent's title or structure through a guest view.
  - 7. A test asserts a guest payload for a child contains no parent identifier.
- **Data:** resolved values per child.
- **API and events:** none.
- **UI:** none beyond existing share screens.
- **Repo placement:** sharing, page settings.
- **Dependencies:** DSG-5101, DSG-2900.
- **Acceptance:**
  - [ ] Guests see resolved values only.
  - [ ] Editors cannot change the parent.
  - [ ] No new link on a parent change.
  - [ ] No parent identifier in a guest payload.
- **Test plan:** unit (payload check), integration (parent change on a shared child).
- **Sources:** our design.
- **Baseline:** `[ ]` no inheritance sharing rules.
- **Arabic and RTL:** Not applicable beyond resolved styles.

### DSG-5104 Inheritance and export

- **Parent / sub-features:** child of DSG-5100, children DSG-5104.1 (export), DSG-5104.2 (import), DSG-5104.3 (limits)
- **What it does:** Decides what an exported child page contains, since a file has no parent to inherit from.
- **Rules and edge cases:**
  - 1. An exported page writes its resolved values and never an inheritance reference.
  - 2. A re-imported page is a standalone page with no parent and the values it was exported with.
  - 3. The export states in its metadata that inherited values were written as fixed values, where the format allows.
  - 4. Exporting a parent never bundles its children into the same file.
  - 5. A child exported while the parent changes is exported with the values it had at export time.
  - 6. No copy says an exported page stays linked to its parent.
  - 7. A test asserts an export contains no parent identifier and no inheritance flag.
- **Data:** export payload.
- **API and events:** none.
- **UI:** the export action.
- **Repo placement:** export, page settings.
- **Dependencies:** DSG-5101, DSG-2800.
- **Acceptance:**
  - [ ] Resolved values only.
  - [ ] Re-import is standalone.
  - [ ] Parent never bundles children.
  - [ ] No inheritance flag in the file.
- **Test plan:** unit (payload), integration (export and import a child).
- **Sources:** our design.
- **Baseline:** `[ ]` no export rules.
- **Arabic and RTL:** The export follows the page's direction.

### DSG-5105 What inheritance does not do

- **Parent / sub-features:** child of DSG-5100, children DSG-5105.1 (no style sheets), DSG-5105.2 (wording), DSG-5105.3 (limits)
- **What it does:** Keeps inheritance from being read as a stylesheet, a theme or a shared design system.
- **Rules and edge cases:**
  - 1. Inheritance covers four settings and nothing else, and no copy calls it a theme, a style sheet or a design system.
  - 2. There is no cascade beyond the three levels, and no specificity rules.
  - 3. A change to a parent never reaches a page outside its tree.
  - 4. No copy says a tree keeps pages consistent, since a user can override everything.
  - 5. No copy offers a global style applied to every board.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no settings string mentions a cascade or a global style.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the page settings help.
- **Repo placement:** strings.
- **Dependencies:** DSG-5100.
- **Acceptance:**
  - [ ] Four settings only, stated.
  - [ ] No theme or cascade wording.
  - [ ] No cross tree effect.
  - [ ] No global style.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
