# 10.107 Building a custom session

**Status:** reachable - `packages/core/src/review.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `e13f1962` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the general custom session: the learner picks a source (decks, tags, a search result or a saved set) and reviews just those cards, with a stated answer to whether the grades count. Reviewing ahead is `61-reviewing-ahead-of-schedule.md`; the bookmarked set is `37-bookmarked-cards.md`; exam drills are `07-exam-prep-and-mock-exams.md`'s family; the ordinary session is `04-review-session-and-card-state.md` (SES-001's family).

Read in the tree before writing:

- `61-reviewing-ahead-of-schedule.md` (the interval effect of grading cards outside their schedule)

### CSM-001 The learner assembles a session from a stated source, with size and order chosen up front

- **Parent / sub-features:** SES-001's family.
- **What it does:** A custom-session builder takes a source (one or more decks, tags, a browser search result or the bookmarked set), a card-state filter (due, new, suspended excluded by default, or everything), a size and an order, and opens a review over exactly that set.
- **Rules and edge cases:**
  - 1. The builder states the count of cards the source yields before the session starts, because "review my biology tag" promising four hundred cards is a different act than promising twelve (CBR-003's count-first discipline).
  - 2. Suspended cards are excluded unless the learner asks for them, because suspension is a promise (SES-005's family) and a custom session is not a back door around it.
  - 3. The order choices are the honest ones: as scheduled, shuffled, newest first, hardest first, stated plainly, because a hidden order makes the drill's difficulty a surprise.
  - 4. A source yielding zero cards says so and never opens an empty session, matching 06's empty-deck stance.
  - 5. The session itself is SES-001's session: same grading, same undo, same summary; nothing about the answers differs because the selection did.
  - 6. A test covers the count preview, suspended exclusion and the empty-source refusal.
- **Data:** none; the selection is built from existing queries (CBR-001's search, tags, bookmarks).
- **API and events:** `POST /api/sessions/custom` with the selection (`new`); event `session.custom.started`.
- **UI:** the builder sheet (source, filter, size, order, count) opening into the ordinary review screen.
- **Repo placement:** the selection query in `packages/core/src/study-session/` (`new` beside `sessionFingerprint`), the route (`apps/web`, `new`), the sheet in the deck and browser surfaces (`edit`).
- **Dependencies:** SES-001's family; CBR-001; SES-005's family; 37's family.
- **Acceptance:**
  - [ ] The count is previewed; suspended cards stay out unless asked; the session runs on SES-001's rails.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** `[~]` per-set sessions exist (37, 42); the general builder is `[ ]`.
- **Arabic and RTL:** the sheet mirrors; the order labels localize.

### CSM-002 Whether the grades count is the learner's stated choice, with the safe default

- **Parent / sub-features:** CSM-001.
- **What it does:** The builder names the session's effect before it starts: grades count toward scheduling (the default for due cards) or the session is practice-only and writes no scheduling change, and the choice is one visible line, not a settings hunt.
- **Rules and edge cases:**
  - 1. Practice-only still writes review records marked as practice, because the history of having drilled is true and useful, but those rows never move `due`, stability or difficulty, and stats that count reviews list them separately (STC-008's caveat discipline).
  - 2. For not-yet-due cards, the counting choice carries 61's interval effect with it, and the line says so in words, because grading early is a real grade with a real consequence.
  - 3. The choice is per session, never a global toggle, because a global switch is forgotten and becomes a silent wrong (TWN-001's announce discipline).
  - 4. A test covers practice-only leaving `due` untouched and the stats separation.
- **Data:** review rows gain a `practice` flag in a new migration `0109_practice_reviews`.
- **API and events:** the grade path respects the flag; event `session.custom.completed` with the mode.
- **UI:** the one-line choice in the builder and a practice mark on the session summary.
- **Repo placement:** the review write path (`packages/core/src/review.ts`, `edit`), the migration with the others.
- **Dependencies:** CSM-001; 61's family; STC-008's family.
- **Acceptance:**
  - [ ] Practice-only never moves scheduling; the mark survives in stats as separate.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] no practice flag exists on reviews.
- **Arabic and RTL:** the choice line localizes.
