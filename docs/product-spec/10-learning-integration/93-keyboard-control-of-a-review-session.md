# 10.93 Keyboard control of a review session

Header: repo read at branch head `2e64153f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns grading without the mouse: the small fixed key set that runs a review session. The session and its grade buttons are `04-review-session-and-card-state.md` (SES-001, SES-003); undo is SES-004.

Read in the tree before writing:

- `apps/web/app/review/page.tsx` (exists) for the session surface
- `04-review-session-and-card-state.md` (SES-003) for the four grades

### KBD-001 A fixed key set reveals and grades, matches the on-screen buttons one to one, and is shown on the session screen

- **Parent / sub-features:** SES-001. Children KBD-001.1 (the keys), KBD-001.2 (the reference).
- **What it does:** Space or Enter reveals the back; the keys 1 through 4 grade again, hard, good and easy; Z undoes the last grade (SES-004); E opens the card editor. The same keys appear as hints on the buttons.
- **Rules and edge cases:**
  - 1. The set is fixed and small on purpose: reveal, four grades, undo, edit. No remapping and no chord layer, because a remappable study tool grows a settings page nobody maintains and a help desk question per mapping (the same restraint as CCS-001's themes).
  - 2. A key does exactly what its on-screen button does, through the same handler, so a keyboard grade and a click can never disagree (one path, tested once).
  - 3. While a text field inside the card or the editor has focus, the session keys stand down entirely, because typing a 3 into an answer must never grade the card.
  - 4. Number-row keys and the keypad both grade, because a learner on a laptop without a keypad and one on a desktop with one are the same learner.
  - 5. The hints show on the buttons for the first sessions and can be dismissed per device; dismissing never disables the keys, because the hints are teaching, not a mode.
  - 6. The reference sheet (question-mark key) lists the whole set in one small overlay, closable by the same key, because remembering is the learner's job and reminding is ours.
  - 7. Keys do nothing while the session is idle-paused (SES-008.1's family) or while a conflict notice is up (04's rule 8), because a key that acts through a blocking notice acts on a card the learner cannot see.
  - 8. Audio replay, where the card has audio (TTS-005's family), takes R; everything else about audio stays pointer-driven.
  - 9. A test grades a whole scripted session by keys alone and asserts the same revlog rows as the pointer path.
- **Data:** the hint-dismissal flag per device (`new` local-storage key; not synced, per the device-local display precedent).
- **API and events:** none.
- **UI:** the button hints and the overlay reference.
- **Repo placement:** one keymap module beside the review page (`apps/web`, `new`); the overlay in the same folder (`new`).
- **Dependencies:** SES-001, SES-003, SES-004; SES-008.1's family; TTS-005's family.
- **Acceptance:**
  - [ ] The fixed set works, matches the buttons through one handler, and stands down in text fields.
  - [ ] The overlay lists the set; hints dismiss per device without disabling keys.
- **Test plan:** the keys-only session parity test; a text-field standdown test.
- **Sources:** our design; the four-grade key row is common flashcard practice, adopted as a shape with no vendor's map copied.
- **Baseline:** [x] the review page and grade buttons exist; [ ] the keymap is new.
- **Arabic and RTL:** the overlay localizes its labels; the keys themselves are position keys, stated in the overlay, so direction changes nothing.

### KBD-002 The key set never grows per surface; other surfaces get keys only by their own entry

- **Parent / sub-features:** KBD-001.
- **What it does:** The browser, the deck list and the planner keep their pointer-first design until each gains its own spec entry with its own small set; this file's set never leaks into them by accretion.
- **Rules and edge cases:**
  - 1. A surface without a key set has no hidden bindings at all, because an undocumented binding is a support ticket wearing a trench coat.
  - 2. The overlay in a session lists only the session's keys, never a coming-soon section, because the sheet is a contract of what works now.
- **Data:** none.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** with KBD-001.
- **Dependencies:** KBD-001.
- **Acceptance:**
  - [ ] No hidden bindings anywhere; the overlay is complete and current.
- **Test plan:** a binding-inventory test against the keymap module.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.
