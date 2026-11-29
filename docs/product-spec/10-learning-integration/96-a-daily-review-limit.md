# 10.96 A daily review limit

Header: repo read at branch head `7dde9efe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the ceiling on how many due reviews a deck serves in one day, and the honest arithmetic that comes with it. The new-card cap is DKC-004's family; the forecast is DKC-006's family; the maximum interval is `95-a-maximum-interval-per-deck.md` (MXI-001).

Read in the tree before writing:

- `06-decks-hierarchy-and-settings.md` (DKC-004, DKC-006) for the intake cap and the forecast
- `packages/db/src/schema.ts` (`decks`, line 93) for the settings shape

### DRL-001 A deck can serve at most a stated number of due reviews a day, and the unserved remainder is shown, not hidden

- **Parent / sub-features:** DKC-004. Children DRL-001.1 (the setting), DRL-001.2 (the remainder).
- **What it does:** Deck settings gain a maximum reviews per day; the day's session serves due cards up to it and then says the deck is done for the day, with the unserved count named.
- **Rules and edge cases:**
  - 1. The cap is off by default, because due reviews are the memory itself and capping them is a debt choice the learner should make awake.
  - 2. The setting names its cost at choosing time in one line: unserved reviews return tomorrow with interest, because a cap trades today's load for a bigger one and the forecast (DKC-006's family) shows it.
  - 3. Served order inside the cap follows the queue's ordinary order (SCH-006's family): most overdue first, so the cap spends the day's budget where the memory risk is highest.
  - 4. Unserved cards stay due; they are not pushed, snoozed or rescheduled, because the cap is a serving rule, not a date edit, and date edits belong to 51's family.
  - 5. Learning steps (SCH-005's family) and same-day re-shows never count against the cap and are never blocked by it, because a card mid-step is a review already in progress, and stopping it is how lapses are manufactured.
  - 6. The cap is per deck; the workspace cap on new cards (DKC-004 rule 1) has no review-side twin, and the entry says so, because one global review ceiling would let one deck's backlog starve another's maintenance.
  - 7. The day-done state (PLN-242) counts a capped day as done when the cap is reached, stating "capped" rather than "finished", because the streak should not punish the choice and should not lie about it either.
  - 8. A filtered session (SCH-006's family) may exceed the cap by explicit choice at start, with the line named, because an explicit override is a decision and a silent overflow is a bug.
  - 9. A test asserts the cap stops service at the number, learning steps continue past it, and the remainder is named.
- **Data:** a `max_reviews_per_day` nullable integer on deck settings (`new` column, migration 102).
- **API and events:** none; the queue query applies the cap.
- **UI:** the setting beside the new-card cap; the "done (capped)" state with the remainder count.
- **Repo placement:** the cap in the due-queue selector (`packages/core` study lane, `new` clause); the state line in `apps/web` (`new`).
- **Dependencies:** DKC-004, DKC-006's family; SCH-005's, SCH-006's families; PLN-242; 51's family.
- **Acceptance:**
  - [ ] The cap serves most-overdue first, never blocks in-step cards, and names its remainder.
  - [ ] The forecast shows the cap's cost; day-done says "capped".
- **Test plan:** the cap-boundary test; an in-step continuation test; a capped-day streak test.
- **Sources:** our design; a daily review ceiling is ordinary flashcard practice, adopted as a shape.
- **Baseline:** [x] the due-queue selector exists; [ ] no review cap exists today.
- **Arabic and RTL:** the setting and the cost line are plain Arabic; counts use locale digits.

### DRL-002 A chronic overflow tells the learner once, with the way out named

- **Parent / sub-features:** DRL-001.
- **What it does:** When the unserved remainder stays above a stated share of the cap for a stated run of days (`proposal`: the remainder exceeds the cap for 5 days straight), the deck screen says so once and names the options: raise the cap, lower the intake, or pause the deck.
- **Rules and edge cases:**
  - 1. The notice is once per run of days, dismissable, never daily, because a debt reminder that itself becomes daily noise teaches dismissal.
  - 2. The three options link to their own settings (DRL-001, DKC-004's family, 35's family), because a notice without doors is anxiety as a feature.
  - 3. The notice never touches settings itself, per the freeze family rule (FNZ-001 rule 6) that intake choices are the learner's.
- **Data:** the last-shown stamp beside the cap (`new` key in the same settings JSON).
- **API and events:** none.
- **UI:** the notice card on the deck screen.
- **Repo placement:** the card with the other suggestion surfaces (`new`).
- **Dependencies:** DRL-001; DKC-004; 35's family; FNZ-001.
- **Acceptance:**
  - [ ] Once per run, with doors, never self-applying.
- **Test plan:** a cadence test; a dismissal test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the notice localizes with its numbers in locale digits.
