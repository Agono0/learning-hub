# 38.06 Insight surfaces

**Status:** reachable - `apps/web/app/analytics/page.tsx` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file owns the route and the one screen that show insights. Hiding and ordering rules are 38.07.

### LSI-601 The "What helps you learn" section on Analytics

- **Parent / sub-features:** root of 38.06. Children: LSI-602.
- **What it does:** The Analytics page shows a panel titled "What helps you learn" as its first block, above today's counts. It lists the strongest personal correlations as cards and keeps the rest in a collapsed list. Each card shows the generated sentence, an arrow with `r=`, an evidence line (`n=` and `p=`), and the caveat line. A footer under the list states how the report was built, in core's own fixed sentences.
- **Rules and edge cases:**
  - 1. The panel is mounted once in `apps/web/app/analytics/page.tsx` inside a `Reveal` with stagger index 1, directly under the page header "Analytics".
  - 2. Data comes from `useQuery` with key `['insights', tzOffset]`, `apiGet(insightsUrl(tzOffset))` and a 5 minute `staleTime`; the URL carries the browser's `Date#getTimezoneOffset()` so the days are the learner's. Logging sleep and then opening Analytics within 5 minutes can still show the earlier report until a refetch.
  - 3. While loading, the panel shows "Crunching your logs..." under the header. The header and subtitle are already visible.
  - 4. The subtitle says the figures link logged sleep, exercise, mood and focus to outcomes, and adds the days-with-review-data suffix when under 10 days (LSI-301).
  - 5. Each card uses an up arrow for positive and a down arrow for negative, with a tone class: green for positive, amber for negative, neutral grey for none. Amber for negative does not mean bad; a negative link between focus minutes and reviews is not a warning.
  - 6. The numeric badge shows `r?.toFixed(2)`. A card always has a non-null r because only |r| of 0.3 or more reach the card list (LSI-701).
  - 7. A failed request renders "Could not load insights." with a Retry button that calls `refetch` (LSI-702), so a failure is never shown as an empty panel.
  - 9. The footer renders the method note (LSI-803) from catalog keys, not from the response: `insights.method.pairing`, `insights.method.pairing.nightBefore` when the report carries that pair, and `insights.method.checks`. English wording is unchanged; an Arabic page reads Arabic. Each paragraph takes its direction from its own text (`dir="auto"`) instead of a container `dir="ltr"`. It renders only once a report has loaded.
  - 10. The evidence line is built by `evidenceLine`: `n=..` always, `p=..` when r is not null, `p=<0.001` below that. It is one template string, so React does not split it into separate text nodes.
  - 8. The panel has no link to the logging screens, so a learner with n of 0 is told data is missing but is not shown where to add it.
- **Data:** client-side interface `InsightsResponse { ok, insights, daysWithRetention }` mirrored by hand from core.
- **API and events:** calls `GET /api/insights`. No events.
- **UI:** `InsightsSection`: panel, header with `Telescope` icon, subtitle, card grid (`sm:grid-cols-2`), `details` fold, `InsightsMethodNote` footer. States: loading text exists; empty and error are implicit; offline depends on the transport layer and is not specified.
- **Repo placement:** `apps/web/src/components/InsightsSection.tsx`; page `apps/web/app/analytics/page.tsx`; fetch helper `apiGet` in `@/lib/transport`.
- **Dependencies:** LSI-602, LSI-701.
- **Acceptance:**
  - [ ] The panel renders on `/analytics` with its header and the loading line while fetching.
  - [ ] Positive links show an up arrow and negative links a down arrow with r to two decimals.
  - [ ] Two refreshes within 5 minutes cause one network call.
- **Test plan:** component test with a mocked `apiGet` for loading, one card, fold only and failure; a visual check of the amber negative tone; a manual script that logs sleep then reloads Analytics.
- **Sources:** `apps/web/src/components/InsightsSection.tsx`, `apps/web/app/analytics/page.tsx`; read.
- **Baseline:** [x] section, mount, loading, error and empty states exist; [x] evidence line and method footer added in this pass.
- **Arabic and RTL:** title, subtitle and loading text are English literals in the component. The grid and flex rows mirror under `dir="rtl"`, but the arrow icons point up and down so they need no flip. The evidence line and the method footer are numbers and Latin tokens, so both sit in an `ltr` block with `text-start` rather than relying on the surrounding direction; the card sentence itself still needs an isolate when it is localized (LSI-501).

### LSI-602 GET /api/insights contract

- **Parent / sub-features:** child of LSI-601.
- **What it does:** One read-only route returns the whole report as JSON. The Next.js file is a one-line shim and the real handler is runtime neutral, so the same logic can run in the server app.
- **Rules and edge cases:**
  - 1. The response is `{ ok: true, insights: Insight[], daysWithRetention: number, includesNightBeforePair: boolean, comparisonsTested: number }`. The two fixed sentences are catalog keys now, not response fields: core ships the pairing mode as data and the surfaces translate the sentence. Each insight carries `id, label, r, n, direction, statement, caveat, reliable, pValue, confidence, rankR, outlierSensitive, lagDays`. There is no pagination and the list length is 6, or 7 with `includeNextDaySleep`.
  - 2. The handler is wrapped in `withRoute`, which supplies the common error handling; its exact failure body is not described here because it was not read.
  - 3. The route takes one optional input, `tzOffset` (minutes, `Date#getTimezoneOffset()` convention), read by `tzOffsetFromQuery`; a missing or invalid value means UTC. A client cannot pass a window, a metric or a different set of pairs.
  - 4. The handler does four SQL reads (physio, mood, focus, reviews) and one pure compute per call. With a 60 day window each read is small, but nothing is cached server side.
  - 5. The response is not zod-validated before returning, unlike `/api/insights/untested`, which parses `untestedMaterialResponseSchema`. A shape drift between core and the client interface would be caught only by types.
  - 6. The `/api/insights/untested` route shares the path prefix but is a different feature (read material never tested). It is not part of this folder and is not described here.
  - 7. The route reads personal logs, so it calls `requirePrincipal(req, { capability: 'insights.read' })` before any query: the caller is the verified session (or an in-process hub call, or an API key whose scopes name the capability), never a query field. An anonymous caller gets 401 `auth_required`; a session for an actor that is not the owner gets 403 `not_owner`.
  - 8. The route is GET only, so a mistaken POST is a method error from the framework.
- **Data:** none stored.
- **API and events:** `GET /api/insights`, shim `apps/web/app/api/insights/route.ts`, handler `apps/web/src/server/handlers/insights/route.ts`.
- **UI:** consumed only by `InsightsSection`.
- **Repo placement:** handler and shim as above; core compute `packages/core/src/insights.ts`; client `apps/web/src/components/InsightsSection.tsx`.
- **Dependencies:** LSI-101, LSI-102, LSI-201.
- **Acceptance:**
  - [x] The response contains `ok: true`, six insights, an integer `daysWithRetention`, and the two fixed notes.
  - [x] A caller with no session gets 401 `auth_required`.
  - [ ] A database with no logs returns six insights, each with r null.
  - [ ] The shim re-exports the handler `GET` unchanged.
- **Test plan:** handler test on an empty database and on a seeded one; a schema test to add a zod response schema in core (`new`); compare the client interface to the core type with a type test.
- **Sources:** `apps/web/src/server/handlers/insights/route.ts`, `apps/web/app/api/insights/route.ts`, `apps/web/src/server/handlers/insights/untested/route.ts`; read.
- **Baseline:** [x] route and shim exist; [x] the handler is gated by `requirePrincipal` and an owner-session test covers it; [ ] response schema validation not built.
- **Arabic and RTL:** the payload carries English strings; locale-aware text would require message ids instead of finished sentences.
