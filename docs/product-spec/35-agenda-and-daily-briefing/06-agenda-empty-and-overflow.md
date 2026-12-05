# 35-06 Agenda empty and overflow states

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

### AGD-110 Empty agenda means done, and the screen says so

- **Parent / sub-features:** Parent: area 35. Children: none.
- **What it does:** When nothing is pending, `buildAgenda` returns an empty array. This is intended: the module comment says one row per real commitment and "nothing that isn't actually pending", and the first unit test asserts `[]` for a learner with full focus and a journaled day. The Next up card then returns `null` and draws nothing. The hero tile falls through to open loops and then to "Nothing is waiting for you" with the action "Start Daily Loop". So the empty state exists in the hero, but the Next up card itself leaves a gap with no sign that the day is complete.
- **Rules and edge cases:**
  1. An empty agenda must never be filled with a default row. The test "empty input produces an empty agenda (no fake items)" guards this.
  2. Empty means all of: no due cards, no exam in range, no in-progress lesson, focus at target, quest done or absent, journal done. Any one pending fact makes the list non-empty.
  3. A learner with no quest at all (null) and no data can still get a focus row and a journal row, so a brand new account is never empty on day one.
  4. The "all done" signal must be distinct from "failed to load". A failed request shows the danger callout "Couldn't load today's dashboard", never the empty state.
  5. The empty state must not claim completion while a focus session is running. `runningFocus` is in the payload, so the card can say "Focus running" instead.
  6. During loading there is no empty state. The page shows a skeleton with `aria-busy="true"`.
- **Data:** None. Reads `agenda.length` and `runningFocus` from the dashboard payload.
- **API and events:** `GET /api/dashboard`. No events.
- **UI:** Empty: a calm one-line "all done for today" in the Next up slot (proposal, not built). Loading: skeleton. Error: callout with retry. Offline: not verified for this card.
- **Repo placement:** `apps/web/src/components/dashboard/NextUpCard.tsx` (the `if (!item) return null` branch), `apps/web/src/components/dashboard/TodayHero.tsx` (`nextAction` fallback).
- **Dependencies:** AGD-103.
- **Acceptance:**
  - [ ] With every fact satisfied, `agenda` is `[]`.
  - [ ] With an empty agenda the Next up slot shows a done message (new) and not a blank space.
  - [ ] With a failed request the done message is not shown.
- **Test plan:** Existing unit test for `[]`; new component test for the card with `agenda: []`.
- **Sources:** `packages/core/tests/agenda.test.ts` (read), `apps/web/src/components/dashboard/NextUpCard.tsx` (read), `apps/web/src/components/dashboard/TodayHero.tsx` (read), `apps/web/app/page.tsx` (read, error and loading branches).
- **Baseline:** [x] `NextUpCard.tsx` renders the done message for an empty agenda and stays silent when facts were degraded. (Old baseline: empty array and hero fallback exist in `TodayHero.tsx`; the card renders nothing in `NextUpCard.tsx`.)
- **Arabic and RTL:** The done message needs an Arabic string once the copy exists. Layout uses flex, which mirrors under `dir="rtl"`.

### AGD-111 Row count under the handler and the "more after this" label

- **Parent / sub-features:** Parent: AGD-110. Children: none.
- **What it does:** The core builder has no total cap. The handler limits exams to 2 and passes at most 3 lessons, which the builder cuts to 2. So the agenda is at most 8 rows: 2 exams, 1 review, 2 lessons, 1 focus, 1 quest, 1 journal. The Next up card shows only the first row and a label "N more after this" where N is `agenda.length - 1`. The remaining rows have no list view in the card.
- **Rules and edge cases:**
  1. The count in the label must equal the rows that exist. After a refresh that drops a row, the label drops by one in the same render.
  2. Because the builder does not cap exams, a caller that passes 10 exams gets 10 rows. The cap lives in the handler query, so any other caller (MCP, CLI) must apply its own.
  3. If the first row is completed between refreshes, the next row becomes first and the label shifts. The learner may see the headline change without acting.
  4. The label must not show when there is one row. The card hides it when `more` is 0.
  5. A hard row cap is a `proposal` only; no cap number is adopted from anywhere.
  6. The full list is not visible in the card. A drill-down is not built.
- **Data:** None.
- **API and events:** `GET /api/dashboard` `agenda`.
- **UI:** Label text "N more after this" in the Next up header line, truncated by CSS on narrow screens.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts` (limits 2 and 3), `apps/web/src/components/dashboard/NextUpCard.tsx` (`more`).
- **Dependencies:** AGD-103, AGD-105.
- **Acceptance:**
  - [ ] With 8 pending rows, the label reads "7 more after this".
  - [ ] With 1 pending row, no label is shown.
  - [ ] With 10 exams passed straight to `buildAgenda`, 10 exam rows come back, documenting that the cap is the caller's.
- **Test plan:** Component test for the label; unit test for the uncapped builder.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read, `.limit(3)` and `.limit(2)`), `apps/web/src/components/dashboard/NextUpCard.tsx` (read), `packages/core/src/agenda.ts` (read).
- **Baseline:** [x] label and list view in `NextUpCard.tsx` both read `agendaMoreCount`; the builder is uncapped on purpose and the cap lives in the handler query, pinned by `next-up-card.test.ts`.
- **Arabic and RTL:** The label contains a number inside text. In RTL the number stays in Western digits as shipped; see AGD-115.
