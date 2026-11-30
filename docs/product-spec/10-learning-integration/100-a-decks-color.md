# 10.100 A deck's color

Header: repo read at branch head `97c4baef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small mark that tells decks apart at a glance: a deck can carry a color from a stated palette. The deck list is `87-ordering-the-deck-list.md` (DLO-001); the theme-only stance this borrows is `92-card-styling-stays-with-the-app.md` (CCS-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` (`decks`, line 93) for the settings shape

### DCL-001 A deck picks a color from the app's tested palette, shown on its row and its session header

- **Parent / sub-features:** DLO-001's surfaces. Children DCL-001.1 (the pick), DCL-001.2 (the display).
- **What it does:** Deck settings offer a palette of stated colors; the chosen one marks the deck's row in the list and the header of its sessions.
- **Rules and edge cases:**
  - 1. The palette is fixed and small (`proposal`: eight colors plus none), each tested for contrast in both app themes, because an author-picked hex that vanishes in dark mode is the same defect CCS-001 refuses on cards.
  - 2. The color is a marker, never information: nothing about study state is ever shown by color alone, and the row's counts stay text, because color-as-meaning excludes the color-blind learner.
  - 3. The mark is a chip or a strip beside the deck name, never a full-row wash, because a rainbow list is a distraction with a settings page.
  - 4. The choice syncs as deck settings do; it is the deck's, so every device and, on a shared deck (DKC-007's family), every subscriber's own copy picks its own, because the mark is organization, not content.
  - 5. The default is none, and none looks like every deck does today, because a feature that rearranges the list on arrival is a bug with good intentions.
  - 6. Sub-decks inherit nothing: each deck's color is its own, because a parent wash over children re-creates the row-wash problem one level down.
  - 7. A test sets a color and asserts the chip renders in both themes with the stated contrast pair.
- **Data:** a `color` key on the deck's settings JSON (`new` key inside the existing record; no migration).
- **API and events:** none; the row render reads it.
- **UI:** the palette row in deck settings; the chip in the list; the session header mark.
- **Repo placement:** the palette constant in `packages/core` (`new` list); the chip in `apps/web` (`new`).
- **Dependencies:** DLO-001's surfaces; CCS-001's stance; DKC-007's family.
- **Acceptance:**
  - [ ] Palette only, tested contrast, marker never meaning, default none.
  - [ ] Syncs as settings; a shared deck's color is the subscriber's own choice.
- **Test plan:** the contrast render test; a sync test.
- **Sources:** our design; a small fixed palette is the ordinary safe shape for list markers.
- **Baseline:** [ ] verify the deck settings JSON accepts a new key without a shape bump.
- **Arabic and RTL:** the chip sits on the reading-start side; palette names localize.

### DCL-002 The palette never grows per user and the list offers no per-workspace color rules

- **Parent / sub-features:** DCL-001.
- **What it does:** There is no custom hex input and no workspace-level color policy; this entry states both refusals and their shared reason.
- **Rules and edge cases:**
  - 1. Custom colors are refused for the same reason as custom CSS on cards (CCS-001): one author's taste is every reader's contrast bug.
  - 2. A workspace cannot assign or require deck colors, because decks are the learner's study surface, not the workspace's brand surface (the same split as 14/89's form branding rules, which live on the published side only).
  - 3. If the palette ever grows, it grows by app update with the same contrast testing, stated here so a future "just add one" has its bar written down.
- **Data:** none.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** with DCL-001.
- **Dependencies:** DCL-001; CCS-001; 14/89's family.
- **Acceptance:**
  - [ ] No hex input exists; no workspace color policy exists.
- **Test plan:** a settings-surface grep asserting no free-color field.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.
