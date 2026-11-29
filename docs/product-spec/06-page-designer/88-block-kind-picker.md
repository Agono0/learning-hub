# 06.88 Page designer: choosing a block kind

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the designer shell and the block registry. Everything below is our design unless a Sources line says otherwise. The block registry is DSG-200 and block settings are DSG-1100s; this covers the list a user picks from.

### DSG-8800 The list of block kinds

- **Parent / sub-features:** child of DSG-200, children DSG-8800.1 (list), DSG-8800.2 (order), DSG-8800.3 (limits)
- **What it does:** Shows every block kind the app has, once each, so a user is not hunting for one that is not there.
- **Rules and edge cases:**
  - 1. The picker lists every block kind the app can draw, once each, with its name.
  - 2. The list is ordered by name in the user's locale and does not change between visits.
  - 3. The picker never shows a block kind the app cannot draw and never hides one it can.
  - 4. A kind that needs another item installed is listed and states that it needs it (MKT-8200).
  - 5. A test asserts every registered kind appears once.
  - 6. A test asserts the order is stable across two visits.
  - 7. A test asserts no unregistered kind appears.
- **Data:** block registry.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell, block registry.
- **Dependencies:** DSG-200
- **Acceptance:**
  - [ ] Every kind once.
  - [ ] Stable order.
  - [ ] Nothing hidden.
  - [ ] Nothing unregistered.
- **Test plan:** unit (list), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no block picker.
- **Arabic and RTL:** The picker mirrors and is translated.

### DSG-8801 Finding a kind in the picker

- **Parent / sub-features:** child of DSG-8800, children DSG-8801.1 (search), DSG-8801.2 (no match), DSG-8801.3 (limits)
- **What it does:** Lets a user type to narrow the list, since a long list of names is slow to scan.
- **Rules and edge cases:**
  - 1. The picker holds one field that narrows the list to kinds whose names match what was typed.
  - 2. The match is on the name in the user's language and is not case sensitive.
  - 3. A search with no match states that no block kind matches, and the list does not change.
  - 4. The app never reorders the list by how often a kind was used.
  - 5. A test asserts narrowing works.
  - 6. A test asserts the no match line.
  - 7. A test asserts no frequency ordering.
- **Data:** block registry.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8800
- **Acceptance:**
  - [ ] Narrowing works.
  - [ ] Case insensitive.
  - [ ] No match stated.
  - [ ] No frequency order.
- **Test plan:** unit (search), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no search in the picker.
- **Arabic and RTL:** The field mirrors.

### DSG-8802 Choosing a kind

- **Parent / sub-features:** child of DSG-8800, children DSG-8802.1 (add), DSG-8802.2 (close), DSG-8802.3 (limits)
- **What it does:** Adds the chosen block and closes the picker, so one action does one thing.
- **Rules and edge cases:**
  - 1. Choosing a kind adds that block to the page and closes the picker.
  - 2. The new block takes focus, so the next key press acts on it (DSG-7903).
  - 3. The picker never stays open after a choice and never asks a second question.
  - 4. The app never adds a kind the user did not choose.
  - 5. A test asserts one block is added per choice.
  - 6. A test asserts the picker closes.
  - 7. A test asserts the new block has focus.
- **Data:** block registry.
- **API and events:** none.
- **UI:** the block picker and grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8800
- **Acceptance:**
  - [ ] One block added.
  - [ ] Picker closes.
  - [ ] New block focused.
  - [ ] No second question.
- **Test plan:** unit (add), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no picker close rule.
- **Arabic and RTL:** Not applicable.

### DSG-8803 The picker at the page's block limit

- **Parent / sub-features:** child of DSG-8800, children DSG-8803.1 (refused), DSG-8803.2 (message), DSG-8803.3 (limits)
- **What it does:** States the limit before a user picks, rather than after the block fails to land.
- **Rules and edge cases:**
  - 1. At the page's block limit the picker states the limit and offers no kinds.
  - 2. The message states the limit as a number, in the user's digits (DSG-7600).
  - 3. The picker is not opened on its own to deliver the message, and the add action states it instead.
  - 4. The app never adds a block past the limit.
  - 5. A test asserts no kinds at the limit.
  - 6. A test asserts the number in the message.
  - 7. A test asserts nothing is added past the limit.
- **Data:** block count.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8800, DSG-7600
- **Acceptance:**
  - [ ] No kinds at the limit.
  - [ ] Limit stated.
  - [ ] Nothing added past it.
  - [ ] No automatic open.
- **Test plan:** unit (limit), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule at the limit.
- **Arabic and RTL:** The message uses locale digits.

### DSG-8804 What the picker does not do

- **Parent / sub-features:** child of DSG-8800, children DSG-8804.1 (no suggestions), DSG-8804.2 (wording), DSG-8804.3 (limits)
- **What it does:** Keeps the picker from recommending a block or growing a marketplace for blocks.
- **Rules and edge cases:**
  - 1. The picker never suggests a kind, never marks one as popular or new and never shows a recommended block.
  - 2. The picker offers no link to install another block kind and no store.
  - 3. No copy calls a kind a widget, an element or a component.
  - 4. The help states that the picker lists the block kinds the app has, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no suggestion field exists.
  - 7. A test asserts no store link exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8800
- **Acceptance:**
  - [ ] No suggestions.
  - [ ] No store link.
  - [ ] No widget wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
