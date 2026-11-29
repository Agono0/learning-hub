# 06.52 Page designer: making a second page that fits the first

Repo checked at commit e6988733. Template: `../00-entry-template.md`. Baseline read from the board code and page settings. Everything below is our design unless a Sources line says otherwise. First run is DSG-4000 and templates are DSG-3900s; this covers reuse once a user already has pages.

### DSG-5200 Copying a page as the base for a new one

- **Parent / sub-features:** child of DSG-2600, children DSG-5200.1 (copy), DSG-5200.2 (reset), DSG-5200.3 (limits)
- **What it does:** Lets a user build the second page from the first, since two pages usually differ in a few blocks.
- **Rules and edge cases:**
  - 1. Duplicating a page copies its blocks, settings and page source, and clears its title and access state (DSG-3903 rule 2 applies to copies too).
  - 2. The copy is placed directly after the original in the page list, named with a suffix the user can edit.
  - 3. The copy starts private, with no guest links, and counts as a new page against the board limit (DSG-4900).
  - 4. Bound values are not copied, only the bindings, and the copy reads them fresh (DSG-3803).
  - 5. Block notes are not copied, since a note belongs to the block it was written on (DSG-4401).
  - 6. A duplicate is one undoable step in the session and appears as a new page in history (DSG-4300).
  - 7. A test asserts a copy has no title, no guest link and no notes.
- **Data:** page copy payload.
- **API and events:** none.
- **UI:** a duplicate action in the page menu.
- **Repo placement:** board, page save.
- **Dependencies:** DSG-2600, DSG-3903.
- **Acceptance:**
  - [ ] Blocks, settings and source copied.
  - [ ] Title and access cleared.
  - [ ] No bound values and no notes.
  - [ ] One undoable step.
- **Test plan:** unit (copy payload), integration (duplicate and edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no page duplication rules.
- **Arabic and RTL:** The suffix and name field follow the user's language.

### DSG-5201 Reusing one block on several pages

- **Parent / sub-features:** child of DSG-5200, children DSG-5201.1 (copy), DSG-5201.2 (no link), DSG-5201.3 (limits)
- **What it does:** Keeps block reuse simple: a copied block is a separate block, and there is no shared block.
- **Rules and edge cases:**
  - 1. Copying a block between pages makes an independent block, and editing one never changes the other.
  - 2. There is no linked or master block, and no copy that follows an original.
  - 3. Copying between pages keeps the block's settings and its binding, and never its values.
  - 4. A block copied into a page with a different page source keeps its own binding where it has one, and reads the new page source where it does not.
  - 5. Copying a block into a page at its block limit is refused with the limit stated (DSG-4100).
  - 6. No copy says a block is synced, shared or linked between pages.
  - 7. A test asserts editing a copied block leaves the original unchanged.
- **Data:** block copy payload.
- **API and events:** none.
- **UI:** copy and paste actions between pages.
- **Repo placement:** board, block insertion.
- **Dependencies:** DSG-5200, DSG-3800.
- **Acceptance:**
  - [ ] Copies are independent.
  - [ ] No linked block exists.
  - [ ] Settings and bindings copied, values not.
  - [ ] Refused at the block limit.
- **Test plan:** unit (independence), integration (copy between pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross page block copy rules.
- **Arabic and RTL:** Not applicable beyond content direction.

### DSG-5202 Two pages that must agree

- **Parent / sub-features:** child of DSG-5200, children DSG-5202.1 (no sync), DSG-5202.2 (drift), DSG-5202.3 (limits)
- **What it does:** States that two pages built from the same base will drift apart, so nobody expects them to stay in step.
- **Rules and edge cases:**
  - 1. Pages are independent once copied, and there is no mechanism that keeps two pages in step.
  - 2. The page list does not mark pages that came from the same base, and no copy suggests a family or a set.
  - 3. Where a user wants two pages to share a style, the page tree is the supported route (DSG-5101).
  - 4. No copy says a change to one page reaches another.
  - 5. Drift is never reported as a problem and never prompts the user to reconcile pages.
  - 6. Deleting one page from a pair leaves the other untouched.
  - 7. A test asserts editing one page never writes to another.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the page settings help.
- **Repo placement:** strings.
- **Dependencies:** DSG-5200.
- **Acceptance:**
  - [ ] No sync between pages.
  - [ ] No family marking.
  - [ ] Page tree named as the style route.
  - [ ] Drift never reported.
- **Test plan:** unit (no cross page write), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.

### DSG-5203 A second page for a different purpose

- **Parent / sub-features:** child of DSG-5200, children DSG-5203.1 (guidance), DSG-5203.2 (source), DSG-5203.3 (limits)
- **What it does:** Answers the common second page case: a page for a different subject or a different kind of work.
- **Rules and edge cases:**
  - 1. A duplicated page keeps its page source, and changing the source is one action in its settings with the unbound state shown for blocks that lose a field (DSG-3800 rule 5).
  - 2. The designer does not ask what the page is for and does not tailor anything to a purpose.
  - 3. No copy recommends which blocks suit a review, a plan or a log.
  - 4. A page created from a template carries the template's source where it has one (DSG-3900 rule 5).
  - 5. Changing a copy's source never changes the original's source.
  - 6. The page settings show the current source in one line, so a copied page's source is visible before editing.
  - 7. A test asserts changing a copy's source leaves the original unchanged.
- **Data:** page source per page.
- **API and events:** none.
- **UI:** a source line in page settings.
- **Repo placement:** page settings.
- **Dependencies:** DSG-5200, DSG-3800.
- **Acceptance:**
  - [ ] Source kept on duplicate, changeable in one action.
  - [ ] No purpose questions.
  - [ ] No block recommendations.
  - [ ] Copy's source change is local.
- **Test plan:** unit (source isolation), integration (duplicate and change source).
- **Sources:** our design.
- **Baseline:** `[ ]` no guidance.
- **Arabic and RTL:** The source line is translated.

### DSG-5204 What reuse does not give you

- **Parent / sub-features:** child of DSG-5200, children DSG-5204.1 (no components), DSG-5204.2 (wording), DSG-5204.3 (limits)
- **What it does:** Keeps copying from being read as a component system or a design library.
- **Rules and edge cases:**
  - 1. There are no components, no instances and no overrides in the component sense.
  - 2. A saved template is the closest thing to reuse, and it is device local and layout only (DSG-3901).
  - 3. No copy calls a copied block a component, an instance or a symbol.
  - 4. No copy promises that a change to one block reaches its copies.
  - 5. No copy offers a shared library of blocks.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no designer string uses the words component, instance or symbol about blocks.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the help panel.
- **Repo placement:** strings.
- **Dependencies:** DSG-5201.
- **Acceptance:**
  - [ ] No components or instances.
  - [ ] Templates named as the reuse route.
  - [ ] No propagation promise.
  - [ ] No shared library.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
