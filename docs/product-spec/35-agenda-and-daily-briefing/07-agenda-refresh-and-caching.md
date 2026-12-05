# 35-07 Agenda refresh and caching

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

### AGD-112 Polling, focus refresh and invalidation

- **Parent / sub-features:** Parent: area 35. Children: none.
- **What it does:** The Today page reads `/api/dashboard` through a query keyed `queryKeys.dashboard` (`['dashboard']`). While the tab is visible it refetches every 30 seconds. It also refetches when the window regains focus. Hidden tabs do not poll. The agenda is rebuilt in full on each request, because it is computed in the handler and not stored. The query-keys file notes that the dashboard key is to be invalidated after any write that affects dashboard widgets.
- **Rules and edge cases:**
  1. After a review, a focus session or a journal save, the agenda must update without waiting 30 seconds. That depends on those writers invalidating `queryKeys.dashboard`. Which writers do so was not audited for this entry and is `unknown`.
  2. The polling callback reads `document.visibilityState`, so on a server render it returns false and nothing polls.
  3. A refetch that fails keeps showing the last good data in React Query's default behavior; the page shows the error callout only when there is no data at all. This was inferred from the page branches (`isError` checked before `!d`), so confirm before relying on it.
  4. Rows can change under the learner's finger: a refetch may remove the row just tapped. The link target is read at render, so a tap in flight still goes to the old target.
  5. Many tabs open at once multiply polling. No shared channel exists between tabs in this code.
  6. The handler does one aggregate pass per request with several queries and no cache header, so 30 second polling costs the same each time.
- **Data:** None stored. Client cache only.
- **API and events:** `GET /api/dashboard`. Event: none emitted; invalidation is client-side by query key.
- **UI:** No spinner on background refetch (the skeleton shows only when there is no data). Error: callout with "Try again" when retry can plausibly work.
- **Repo placement:** `apps/web/app/page.tsx` (`useQuery`, `refetchInterval`, `refetchOnWindowFocus`), `apps/web/src/lib/query-keys.ts`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Dependencies:** AGD-107.
- **Acceptance:**
  - [ ] A visible tab triggers a dashboard request about every 30 seconds.
  - [ ] A hidden tab triggers none.
  - [ ] Completing a review changes the agenda within one render after the write returns (needs the invalidation audit).
- **Test plan:** Component test with fake timers and a mocked `document.visibilityState`; manual script: finish a card review, watch the agenda row count.
- **Sources:** `apps/web/app/page.tsx` (read), `apps/web/src/lib/query-keys.ts` (read, dashboard key comment), `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] polling and focus refetch in `apps/web/app/page.tsx`; invalidation coverage unverified.
- **Arabic and RTL:** No direction-specific behavior.

### AGD-113 Partial payloads and failure isolation

- **Parent / sub-features:** Parent: AGD-112. Children: none.
- **What it does:** The agenda shares one request with streaks, XP, the quote, open loops and notifications. Any failing query, or a throw from either builder, fails the whole response. The learner then loses the agenda because, for example, the quote lookup failed. This entry defines the wanted behavior: the agenda survives a failure elsewhere.
- **Rules and edge cases:**
  1. A failure in streak, XP or quote must not remove the agenda. Each section gets its own guard and returns a safe default.
  2. A failure in a fact the agenda needs (due count, exams, lessons) may drop only the rows that depend on it, never fabricate them.
  3. A partial response must say which sections are missing, so the client can show "some items could not load" and not "all done".
  4. The empty state of AGD-110 must not show on a partial response.
  5. The `withRoute` wrapper in `@/lib/api` handles thrown errors; its exact status codes were not read and are `unknown`.
  6. No shared cache of the agenda exists. Adding one needs a key per day and per data revision, or the first refresh after a write shows stale rows.
- **Data:** Proposal: payload field `missing: string[]` (new, not built).
- **API and events:** `GET /api/dashboard`; optional new field only.
- **UI:** Partial: a small note under the Next up card. Error: unchanged callout.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/lib/api.ts` (`withRoute`, not read).
- **Dependencies:** AGD-110, AGD-112.
- **Acceptance:**
  - [ ] With the quote query forced to throw, the response still contains `agenda`.
  - [ ] With the lesson query forced to throw, the response has no lesson rows and lists "lessons" as missing.
- **Test plan:** Handler tests with mocked repo failures.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read), `apps/web/app/page.tsx` (read, `isError` branch).
- **Baseline:** [~] `route.ts` returns a `degraded` list and `NextUpCard.tsx` reads it; per-section coverage of every query is not re-verified here.
- **Arabic and RTL:** The partial note needs an Arabic string; layout mirrors under RTL.
