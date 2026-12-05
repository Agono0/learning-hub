# 10.59 Editing a card during a review session

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns fixing a card without leaving the session: a typo on the front, a wrong answer on the back, repaired at the moment it is seen. The review session is `04-review-session-and-card-state.md` (SES-001's family); flagging for later is `29-flagging-a-card-during-review.md` (FLG-001); card formats and the editor's rules are `05-card-formats-and-authoring.md` (CRD-001's family); the deck's change log is `52-a-decks-change-log.md` (CHS-001's family).

Read in the tree before writing:

- SES-004's family owns undo, including the rule that undo is refused when the card was edited between grade and undo; this file's edits trigger exactly that rule, and the session says so.
- CRD-001's family owns the editor's validation per type; the mid-session editor is the same editor with the same rules, in a smaller frame.
- FLG-001 is the alternative when the fix is not immediate: the edit action and the flag action sit one menu apart, like RSC-002's date-versus-snooze separation.

### EDR-001 The current card can be edited in place, and the session pauses around the edit

- **Parent / sub-features:** root of 10.59. Children EDR-002 (what happens to the pending grade), EDR-003 (the record).
- **What it does:** From the review screen, the learner can open the card's editor, fix the card, and return to the session at the same card; the session timer and queue wait, and the edit follows every rule the ordinary editor has.
- **Rules and edge cases:**
  - 1. The edit opens the same editor with the same per-type validation as CRD-001's family, because a mid-session editor with looser rules is where broken cards are born.
  - 2. The session pauses its timer while the editor is open, and says it paused, because a learner fixing a card should not pay for it in session stats (15's cognitive-load file owns the timer's meaning).
  - 3. The card returns to the session after the save at its same queue position, front side shown fresh, because the fix invalidates whatever the learner half-remembers of the old text.
  - 4. An edit that changes the card's type follows CFM-001's conversion rules, not this file's: the session refuses a type change mid-session with the reason and offers the flag instead, because conversion rewrites identity and a review queue is no place for surgery.
  - 5. The edit works offline and syncs like any other card edit (20's sync file), because a session on a train is exactly when typos get found.
  - 6. A test edits a card mid-session and asserts the pause, the fresh front and the queue position.
  - 7. A test attempts a type change and asserts the refusal with the flag offer.
  - 8. A test edits offline and asserts the edit syncs as an ordinary card edit.
- **Data:** no new tables; edits write `cards` through the ordinary editor path.
- **API and events:** the card write path (CRD-001's family). Events are the ordinary card-updated events; no new kinds.
- **UI:** an edit action on the review screen's card menu, beside the flag.
- **Repo placement:** `apps/flutter` review screen and card editor (`existing`), tests (`existing`).
- **Dependencies:** SES-002, CRD-001, CFM-001, FLG-001.
- **Acceptance:**
  - [ ] Same editor, same validation.
  - [ ] The timer pauses and says so.
  - [ ] The card returns with a fresh front.
  - [ ] Type changes are refused with the flag offered.
- **Test plan:** a pause test; a type-change test; an offline test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mid-session edit exists; FLG-001's flag is the only in-session path.
- **Arabic and RTL:** The menu and the pause note are translated.

### EDR-002 A pending grade on the old text is discarded, and the learner chooses again on the new text

- **Parent / sub-features:** EDR-001. Children EDR-002.1 (the discard rule), EDR-002.2 (the undo consequence).
- **What it does:** If the learner had seen the back or picked a grade before opening the editor, that grade is discarded; after the save, the card is answered fresh, because a grade given on one text cannot land on another.
- **Rules and edge cases:**
  - 1. A grade chosen before the edit is discarded silently and the card returns ungraded, because the alternative, applying an old grade to new text, writes a review row that describes a rep that never happened.
  - 2. A grade already confirmed (written to the log) before the edit stands, per SES-001's family: the log row describes the rep as it happened, and the edit does not rewrite history; the card simply returns to the queue only if the scheduler says so.
  - 3. The undo rule applies exactly: an edit between grade and undo refuses the undo and names the edit, per SES-004's family's stated rule, and the mid-session editor is one of the edits that triggers it.
  - 4. A card whose due was set by hand (RSC-001's family) keeps its hand-set date through an edit, because text and schedule are different facts and the edit touches one.
  - 5. A test grades, edits, and asserts the discarded grade and the fresh answer.
  - 6. A test confirms a grade, edits, and asserts the log row stands.
  - 7. A test edits between grade and undo and asserts the refusal names the edit.
- **Data:** none.
- **API and events:** the review-log write path. No new events.
- **UI:** the fresh-answer state after the return.
- **Repo placement:** `apps/flutter` review screen (`existing`), tests (`existing`).
- **Dependencies:** EDR-001, SES-001, SES-004, RSC-001.
- **Acceptance:**
  - [ ] Pending grades are discarded.
  - [ ] Confirmed grades stand as history.
  - [ ] The edit triggers the undo refusal rule.
  - [ ] Hand-set dates survive.
- **Test plan:** a discard test; a confirmed-grade test; an undo test.
- **Sources:** our design.
- **Baseline:** `[ ]` no grade-handling for mid-session edits exists.
- **Arabic and RTL:** No new strings beyond EDR-001.

### EDR-003 Every mid-session edit is on the card's and the deck's record like any other edit

- **Parent / sub-features:** EDR-001. Children EDR-003.1 (the record), EDR-003.2 (the session's honesty).
- **What it does:** A mid-session edit writes the deck's change log (CHS-001's family) like any edit, marked with its mid-session origin; the session-end summary counts edited cards alongside graded ones.
- **Rules and edge cases:**
  - 1. The change-log entry is an ordinary edit entry with a stated mid-session mark, because an edit's origin is useful history and an unmarked one is a mystery when the author does not remember making it.
  - 2. The session-end summary (SUM-001's family) counts cards edited during the session as its own line, never folded into the graded count, because an edit is not a rep and the summary's numbers must mean one thing each.
  - 3. Editing does not affect streaks, adherence or forecasts (24's and 12's files read the log), because those models read reviews, and an edit is not one.
  - 4. An edit made by a different device mid-session reaches the session as an ordinary sync conflict on the card (20's file), and the session shows the conflict state rather than editing blind, because two editors of one card deserve the same honesty as one.
  - 5. A test edits mid-session and asserts the marked change-log entry and the summary's edit line.
  - 6. A test asserts streaks and forecasts ignore the edit.
  - 7. A test syncs a foreign edit mid-session and asserts the conflict state.
- **Data:** the change-log entry's origin mark rides the existing change-log row (`new` field), migration number placeholder.
- **API and events:** the change-log write path (CHS-001's family). No new events.
- **UI:** the summary's edited line.
- **Repo placement:** core `packages/core/src/decks/change-log.ts` (`existing`), tests (`new`).
- **Dependencies:** EDR-001, CHS-001, SUM-001.
- **Acceptance:**
  - [ ] Edits are logged with their origin.
  - [ ] The summary counts edits separately.
  - [ ] Streaks and forecasts ignore edits.
  - [ ] Foreign edits surface as conflicts.
- **Test plan:** a log test; a stats test; a conflict test.
- **Sources:** our design.
- **Baseline:** `[ ]` no origin marks exist on edits.
- **Arabic and RTL:** The summary line is translated.
