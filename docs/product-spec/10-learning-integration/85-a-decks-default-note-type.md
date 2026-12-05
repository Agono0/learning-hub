# 10.85 A deck's default note type

**Status:** reachable - `packages/core/src/cards.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns which note type new cards in a deck take when nothing says otherwise. Note types are 18's family; adding cards is CRD-001's family; deck settings are DKC-002's family.

Read in the tree before writing:

- `cards.type` names the note type per card (line 120); `decks` settings (line 93) carry no default. Every add flow currently picks a type per act; a deck default removes the repeated choice for decks with one shape.

### DNT-001 A deck can declare a default note type, and every add flow into that deck preselects it, still changeable per card

- **Parent / sub-features:** root of 10.85, beside DKC-002. Children DNT-002 (the inheritance rules), DNT-003 (changing the default).
- **What it does:** Deck settings gain a default note type; the manual add form, quick capture and CSV import into that deck preselect it, overridable per act.
- **Rules and edge cases:**
  - 1. The default preselects, never locks: the type picker stays one tap away, per the no-lock-in discipline, because a default that cannot be overridden per card is a straitjacket on the one card that needs another shape.
  - 2. The default must be a type that exists and is valid for cards (18's family), validated at set time, because a dangling default name is an error every add flow would inherit.
  - 3. A deck with no declared default keeps the current behavior (the last-used or basic type per the add flow's own rule), stated, because the default is an addition, not a new requirement.
  - 4. The default applies to cards added to the deck, never retroactively to existing cards, because changing old cards' types is a data migration wearing a settings label.
  - 5. A test sets the default and adds cards through each flow, asserting the preselect and the override.
- **Data:** `deck_settings.default_note_type` (`new` column, migration placeholder 075).
- **API and events:** the deck settings write path. Event `deck.default_note_type_changed`.
- **UI:** the type setting in deck settings; the preselected picker in add flows.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-002, CRD-001.
- **Acceptance:**
  - [ ] Preselects, never locks.
  - [ ] Validated at set time.
  - [ ] Future cards only.
- **Test plan:** a three-flows test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-deck type default exists.
- **Arabic and RTL:** The setting is translated.

### DNT-002 Subdecks inherit the nearest declared default, and the card's real type is always the one stored on the card

- **Parent / sub-features:** DNT-001. Children DNT-002.1 (inheritance), DNT-002.2 (the stored truth).
- **What it does:** An add into a subdeck without its own default uses the nearest ancestor's; once the card exists, `cards.type` is the only truth about its type.
- **Rules and edge cases:**
  - 1. Inheritance walks up the deck tree to the nearest declared default, per the deck-settings inheritance discipline (06's family), because a subdeck is a refinement of its parent and its defaults should read that way.
  - 2. The inheritance resolves at add time and writes the resolved type onto the card, never a reference, because a card whose type re-resolves when an ancestor's setting changes is a card that mutates without anyone touching it.
  - 3. Moving a card between decks never changes its type, per the move family's rules (44's file), because the card's type is its own fact and the deck's default is about new arrivals.
  - 4. A test adds into a nested deck and asserts the nearest-default resolution with the stored card type.
- **Data:** no new storage beyond DNT-001.
- **API and events:** the add paths.
- **UI:** the settings screen states the inheritance where the default is set.
- **Repo placement:** core `packages/core/src/cards.ts` (`new`), tests (`new`).
- **Dependencies:** DNT-001, DKC-001.
- **Acceptance:**
  - [ ] Nearest ancestor wins.
  - [ ] Resolved at add time, stored.
  - [ ] Moves never change type.
- **Test plan:** an inheritance test.
- **Sources:** our design.
- **Baseline:** `[ ]` no inheritance rule exists.
- **Arabic and RTL:** The settings note is translated.

### DNT-003 Changing the default states its future-only effect, and removing the type from the workspace refuses while it is any deck's default

- **Parent / sub-features:** DNT-001. Children DNT-003.1 (the change rule), DNT-003.2 (the deletion guard).
- **What it does:** Editing the default affects future adds only, stated on the settings screen; deleting a note type (18's family) is refused while any deck names it as default.
- **Rules and edge cases:**
  - 1. The change rule is future-only with the fact stated beside the setting, because an owner changing a default deserves to know the old cards stay as they are without asking.
  - 2. The deletion guard refuses with the decks listed, per the dependency-honesty discipline, because deleting a type that three decks promise new cards is an error those decks would surface one add at a time.
  - 3. Renaming a note type updates the defaults that name it, per the rename family's follow-through rule, because a renamed type with stale default pointers is the dangling-default bug wearing a rename.
  - 4. A test attempts deletion of an in-use default and asserts the refusal with the deck list; a test renames and asserts the defaults follow.
- **Data:** no new storage.
- **API and events:** the note-type write paths.
- **UI:** the refusal dialog with the deck list.
- **Repo placement:** core `packages/core/src/notetypes.ts` (`new`), tests (`new`).
- **Dependencies:** DNT-001, CRD-001.
- **Acceptance:**
  - [ ] Future-only, stated.
  - [ ] Deletion refused with the list.
  - [ ] Renames follow through.
- **Test plan:** a guard test; a rename test.
- **Sources:** our design.
- **Baseline:** `[ ]` no default-related guards exist.
- **Arabic and RTL:** The refusal is translated.
