# 10.113 Easy days in a weekly pattern

Header: repo read at branch head `4a244a99` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file adds the weekly pattern for lighter study days. The research record is `../research/anki-inventory-02-scheduling.md`, which marks Easy Days as verified: configurable lighter days that work with both FSRS and SM-2, changing only future intervals, never past ones. Interval fuzz is SCH-004 and the desired retention setting is SCH-003; this file covers neither.

### EZD-001 A deck can mark weekdays as easy, and only new intervals move

- **Parent / sub-features:** SCH-004's neighbour in the scheduling settings. Children: none.
- **What it does:** The owner of a deck picks which weekdays are lighter, and when the scheduler sets a card's next due day it avoids landing on those days where the interval allows, so a learner who needs a lighter Friday gets one without editing anything.
- **Rules and edge cases:**
  - 1. The setting is a weekday set per deck, each weekday normal or easy; the default is all normal, so no one's schedule changes until they choose.
  - 2. The setting acts on the interval the scheduler returns, so it needs no scheduler-specific logic; the source product's Easy Days work with both FSRS and SM-2 (verified in the research), while ours is the FSRS scheduler of SCH-001 only.
  - 3. Only intervals computed after the setting is saved are affected; every due date already set stays exactly where it was, and the screen says so before saving.
  - 4. A card is moved off an easy day only within the same slack window as fuzz (SCH-004); a short interval with no slack lands on the day it lands on, because an exact interval beats a lighter weekday.
  - 5. Weekdays are the learner's local weekdays under TZP-001, and the week start follows the learner's locale setting, never a hard-coded Monday or Sunday.
  - 6. A card due on an easy day is still reviewable; easy days shape scheduling, they do not block study or hide cards.
  - 7. On an exam day the freeze in XPD-002 applies as stated there; easy days do not override it.
  - 8. The streak rule in STA-002 is unchanged: an easy day still needs the same stated minimum to count.
- **Data:** a weekday set on the deck options record (`new`, one small value), migration placeholder 130; no card-level change.
- **API and events:** the deck options endpoint carries the weekday set; a change emits the existing deck-options-changed event with the new set.
- **UI:** a seven-chip weekday row in deck options with a one-line note: "Applies to new due dates only."
- **Repo placement:** the scheduler interval step in core (`new` clause), the deck options screen in web (`new`), tests (`new`).
- **Dependencies:** SCH-003 and SCH-004 families; TZP-001; STA-002; XPD-002.
- **Acceptance:**
  - [ ] Saving the setting changes no existing due date.
  - [ ] A new interval with slack avoids easy weekdays; one without slack does not move.
  - [ ] An easy-day card remains reviewable.
- **Test plan:** a before and after due-date snapshot test; a slack-window placement test; a weekday-by-zone test; a streak parity test.
- **Sources:** `../research/anki-inventory-02-scheduling.md` (Easy Days, marked verified there); our design for the rest.
- **Baseline:** `[ ]` weekday avoidance and the deck setting are new; the FSRS scheduler is `[x]` per SCH-001 and the fuzz next to it is `[ ]` per SCH-004.
- **Arabic and RTL:** The weekday chips follow the locale week start and order, and mirror in RTL; weekday names come from the locale calendar, including the Friday and Saturday weekend in regional locales.
