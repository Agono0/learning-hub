# 35-03 Agenda ordering and density

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

### AGD-105 Fixed priority order and stable ties

- **Parent / sub-features:** Parent: area 35. Children: none.
- **What it does:** Rows are sorted by `priority` ascending: exam 0, review 1, lesson 2, focus 3, quest 4, journal 5. The module comment gives the reason: exams carry deadlines, due cards are the daily engine, unfinished lessons use the pull of an open loop, and the supporting loop closes the day. Within one priority the order is the order rows were pushed, so exams stay soonest first (as the caller passes them) and lessons stay most recent first.
- **Rules and edge cases:**
  1. Priorities are constants in the builder, not user settings. A user cannot reorder the kinds today.
  2. Ties must keep input order. `Array.prototype.sort` is stable in current engines, and the order test relies on rows of different priority only, so a same-priority tie test is new.
  3. Because rows are pushed in priority order, the final sort is a safety net. If a new kind is added out of order the sort still places it correctly.
  4. Two exams on the same day tie. Their relative order is whatever the database returned, which is by date only, so ties between same-date exams are not deterministic across databases. A secondary key such as title or id is not built.
  5. The first row is what the Next up card shows. A reorder therefore changes the headline action, so any new priority needs a test on the first row.
  6. An exam far in the future still outranks a review (see AGD-108).
- **Data:** `AgendaItem.priority: number`. No stored order.
- **API and events:** `GET /api/dashboard` `agenda` array is already sorted. No events.
- **UI:** Next up card shows `agenda[0]`. The count "N more after this" is `agenda.length - 1`.
- **Repo placement:** `packages/core/src/agenda.ts` (`buildAgenda`), `apps/web/src/components/dashboard/NextUpCard.tsx`. Tests: `packages/core/tests/agenda.test.ts`.
- **Dependencies:** AGD-103.
- **Acceptance:**
  - [ ] A full input yields kinds in the order exam, review, lesson, focus, quest, journal (covered by the current test).
  - [ ] Two lessons keep the order the caller passed.
  - [ ] Two exams passed in order A, B return A before B.
- **Test plan:** Unit tests; add a tie-order test and a first-row test.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read), `apps/web/src/components/dashboard/NextUpCard.tsx` (read).
- **Baseline:** [x] ordering in `packages/core/src/agenda.ts`, tested by "orders exams before reviews before lessons before the loop".
- **Arabic and RTL:** No direction-specific behavior. Order is by priority, not by text.

### AGD-106 Hero tile and agenda disagree on what comes first

- **Parent / sub-features:** Parent: AGD-105. Children: none.
- **What it does:** AS-BUILT: `nextAction` in `TodayHero.tsx` picks due cards first, then the top agenda row, then an open loop, then a calm default. The agenda puts exams before reviews. So with an exam in 2 days and 5 due cards, the hero says "5 cards are ready to review" while the Next up card, which reads `agenda[0]`, says the exam. The divergence is against a sibling surface, the Next up card, which reads `agenda[0]`, and against the ordering comment in `agenda.ts`; no owned entry is involved. It stays open for reconciliation.
- **Rules and edge cases:**
  1. One surface must be the single source of "what next". The hero and the card should read one function.
  2. If the exam-first rule is kept, the hero's due-card branch must yield to an exam with `daysLeft` at or below a threshold. The threshold is a `proposal`, not an existing number.
  3. If review-first is kept, the agenda priorities for exam and review must be swapped, and the module comment and the ordering test must change with them.
  4. The hero re-sorts `d.agenda` itself before taking the first item. That sort is redundant while the server already sorts.
  5. Both surfaces read the same payload, so they cannot disagree because of timing, only because of rules.
  6. When `agenda` is missing from an older cached payload, the hero uses `d.agenda ?? []` and falls through to open loops, so the fix must keep that guard.
- **Data:** None.
- **API and events:** None.
- **UI:** Hero tile (`TodayHeroTile`) and Next up card must show the same title when both render.
- **Repo placement:** `apps/web/src/components/dashboard/TodayHero.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `packages/core/src/agenda.ts`.
- **Dependencies:** AGD-105.
- **Acceptance:**
  - [ ] With an exam in 2 days and 5 due cards, the hero title and the Next up title are the same string.
  - [ ] With no exam and 5 due cards, both surfaces lead with the review.
- **Test plan:** Unit test on `nextAction` with a fixture payload, compared with `data.agenda[0]`.
- **Sources:** `apps/web/src/components/dashboard/TodayHero.tsx` (read, `nextAction`), `apps/web/src/components/dashboard/NextUpCard.tsx` (read), `packages/core/src/agenda.ts` (read).
- **Baseline:** [x] `nextAction` in `TodayHero.tsx` sorts the agenda and shows the review copy only when the top row is a review; `today-hero-next-action.test.ts` covers it.
- **Arabic and RTL:** No direction-specific behavior.

### AGD-121 Next up card anatomy and its progress dots

- **Parent / sub-features:** Parent: AGD-105. Children: none.
- **What it does:** `NextUpCard` takes the first agenda row and shows it as one section with `aria-label="Next up"`: an icon chosen by kind, a small header line with a greeting, the title, the optional detail, three progress dots, and one link button whose verb depends on kind. The greeting comes from `greetingFor(hour)`: "Still up" before 5, "Good morning" before 12, "Good afternoon" before 18, otherwise "Good evening". The button goes to the row `href`.
- **Rules and edge cases:**
  1. The dots read Reviews, Focus and XP. Each is done when `reviewsToday`, `focusMinutesToday` or `xpToday` is above zero. One minute of focus turns the Focus dot on while the agenda focus row is still pending, so the dot means "started", not "target met".
  2. Each dot carries hidden text "(done)" or "(not yet)", so the state is not color-only.
  3. The icon and verb maps are keyed by `AgendaItem['kind']` and typed as records, so a new kind fails type checking until both maps are extended.
  4. The greeting uses the browser local hour, while the agenda day is UTC (see AGD-107).
  5. The title and detail are truncated by CSS; the full text is not available on hover in the current markup.
  6. The card returns nothing for an empty agenda (see AGD-110).
- **Data:** Reads `agenda`, `reviewsToday`, `focusMinutesToday`, `xpToday` from the dashboard payload. No stored state.
- **API and events:** None beyond `GET /api/dashboard`. The button is a plain link.
- **UI:** Icons from `lucide-react`. The row stacks on narrow screens and sits inline from the `sm` breakpoint. Empty: nothing. Loading and error are handled by the page.
- **Repo placement:** `apps/web/src/components/dashboard/NextUpCard.tsx`. Tests: none found for this component.
- **Dependencies:** AGD-105, AGD-110.
- **Acceptance:**
  - [ ] `greetingFor(4)`, `greetingFor(5)`, `greetingFor(12)` and `greetingFor(18)` return "Still up", "Good morning", "Good afternoon", "Good evening".
  - [ ] Each of the six kinds renders a non-empty verb and an icon.
  - [ ] A learner with 10 focus minutes and a pending focus row sees the Focus dot on.
- **Test plan:** Unit test for `greetingFor`; component test per kind.
- **Sources:** `apps/web/src/components/dashboard/NextUpCard.tsx` (read), `apps/web/app/page.tsx` (read, imports it), `packages/core/src/agenda.ts` (read, kinds).
- **Baseline:** [x] `apps/web/src/components/dashboard/NextUpCard.tsx`; no test file located.
- **Arabic and RTL:** The `ArrowRight` icon and the inline-end button must mirror under RTL; greeting and verbs need strings (see AGD-115).
