# 06.402 Page designer: the categorization widget and a last session that can be empty

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widget is `PrototypeExemplarWidget` in `apps/web/src/components/dashboard/widgets.tsx` (registry id `prototype-exemplar`, title "Categorization", half width), with `AccuracyCountUp` and the hook `useGsapCountUp` in `apps/web/src/lib/useGsapCountUp.ts`. Its data is `GET /api/prototype-exemplar` in `apps/web/src/server/handlers/prototype-exemplar/route.ts`, which reads `packages/db/src/repos/prototype-exemplar.ts`. The studio, the engine and its models belong to another lane and are not specified here. This file covers only what the dashboard shows. The sister widget is DSG-401 in `401-the-read-but-never-tested-widget-and-cards-that-do-not-clear-it.md`, and the dashboard contract is DSG-010 and DSG-006.

### DSG-40200 A session with no answers that shows as zero percent

- **Parent / sub-features:** child of DSG-010, children DSG-40200.1 (the empty save), DSG-40200.2 (the number), DSG-40200.3 (the band)
- **What it does:** Records that an empty round can be saved and then drawn as "0% accuracy", and sets what the widget shows for it.
- **Rules and edge cases:**
  - 1. The submission schema defaults both the typicality ratings and the classifications to empty records, so a body with only a set id is valid.
  - 2. The save action evaluates the submission on the server and stores it. No check in the route or in `saveSession` rejects a submission with no classifications.
  - 3. With no classified item the engine returns an overall accuracy of 0, and the composite index and band are still computed. The lowest band is the default, `featural_guesser`.
  - 4. The widget then shows a large 0, "% accuracy - last session", a CRI badge and the band label "Featural guesser", as if the person had failed every item.
  - 5. A round with no answers is not saved, or is saved with a flag, and the widget draws such a row as "no answers" and not as zero.
  - 6. The newest row wins, so one empty save hides a good earlier session until the next round.
  - 7. The accuracy is a whole number from 0 to 100 (the engine rounds it), so the widget needs no rounding of its own.
- **Data:** `prototype_exemplar_sessions.accuracy` and the stored metrics (`cri`, `overallAccuracy`, `maturityBand`).
- **API and events:** `POST /api/prototype-exemplar` with `action: saveSession`; `GET /api/prototype-exemplar`.
- **UI:** the widget's last session block; states: loading, error, last session, none.
- **Repo placement:** `packages/db/src/repos/prototype-exemplar.ts`, `apps/web/src/server/handlers/prototype-exemplar/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-010.
- **Acceptance:**
  - [ ] A submission with no classifications is refused or flagged.
  - [ ] The widget shows "no answers" for a flagged row.
  - [ ] A good session is not hidden by an empty one.
  - [ ] The accuracy needs no extra rounding.
  - [ ] The band label matches the stored band.
- **Test plan:** integration (save an empty submission, read the last session), component test (a row with 0 classified).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/prototype-exemplar/route.ts`, `packages/db/src/repos/prototype-exemplar.ts`, `packages/core/src/prototype-exemplar/prototype-exemplar-engine.ts`.
- **Baseline:** `[x]` the empty defaults, the absence of a guard in the two files named, the zero result and the default band as read; `[ ]` a refusal, a flag and a "no answers" state. Whether the studio page itself blocks an empty finish was not read in this pass (unverified).
- **Arabic and RTL:** The figure uses locale digits. "% accuracy" is translated as one phrase.

### DSG-40201 A failed history read that looks like a first visit

- **Parent / sub-features:** child of DSG-40200, children DSG-40201.1 (the route), DSG-40201.2 (the empty state), DSG-40201.3 (the retry)
- **What it does:** Sets what the widget tells the person when the database cannot be read, since the route hides that failure.
- **Rules and edge cases:**
  - 1. The GET wraps the history read in a try block and, on any error, sets the history to null. It then answers `ok: true` with no last session, an empty stats list and 0 sessions.
  - 2. The widget's error callout shows only when the request itself fails. A database error never reaches it.
  - 3. So a person with 40 saved sessions and a broken database sees "No categorization sessions yet" and a line that tells them what a session is, which is false for them.
  - 4. The route comment calls this the manual mode guarantee (the studio must open without a database). That is a good rule for the studio and a wrong answer for the widget.
  - 5. The route adds a field such as `historyAvailable: false` and the widget shows a short "history is not available right now" line with a retry.
  - 6. A retry is the query's own refetch, and the stale time of 60 seconds does not block a click.
  - 7. The failure is logged once per page load, not on each poll.
- **Data:** a new boolean in the GET response (proposal).
- **API and events:** `GET /api/prototype-exemplar`.
- **UI:** the empty block and a new unavailable block; states: first visit, history unavailable.
- **Repo placement:** `apps/web/src/server/handlers/prototype-exemplar/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40200.
- **Acceptance:**
  - [ ] A read failure sets a flag.
  - [ ] The widget shows a different block for it.
  - [ ] A retry is offered.
  - [ ] The studio still opens.
  - [ ] The failure is logged once.
- **Test plan:** unit (the route with a throwing repo), component test (the flag set and unset).
- **Sources:** `apps/web/src/server/handlers/prototype-exemplar/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the try block, the null history, the `ok: true` answer and the callout tied to the request alone; `[ ]` the flag, the block, the retry and the log.
- **Arabic and RTL:** The new line is translated.

### DSG-40202 A widget that loads every scenario to draw one number

- **Parent / sub-features:** child of DSG-40200, children DSG-40202.1 (the payload), DSG-40202.2 (the stats), DSG-40202.3 (the cache)
- **What it does:** Sets how much the widget fetches, since the GET returns more than the widget reads.
- **Rules and edge cases:**
  - 1. The GET returns the full list of canonical categorization sets, the last session, day stats for seven days and the total count.
  - 2. The widget's type reads only the last session and the total. It ignores the scenarios and the stats.
  - 3. The scenarios come from a constant in the core package, so the cost is the JSON size on each fetch and not a query. Their size was not measured.
  - 4. The stats call is a day bucket query for seven days that the widget never draws.
  - 5. A query string such as `?view=widget` returns the last session and the total only. The studio keeps the full GET.
  - 6. The query key is `['prototype-exemplar', 'widget']`, which is separate from the studio's, so the two caches never share the result.
  - 7. The stale time is 60 seconds, and nothing invalidates the widget when a session is saved in the studio. The count and the figure may lag for up to a minute after the person returns to the dashboard (unverified for the studio's own invalidation).
- **Data:** the GET body.
- **API and events:** `GET /api/prototype-exemplar`.
- **UI:** none new.
- **Repo placement:** `apps/web/src/server/handlers/prototype-exemplar/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40201.
- **Acceptance:**
  - [ ] A widget view returns only what it reads.
  - [ ] The studio view is unchanged.
  - [ ] A save in the studio refreshes the widget.
  - [ ] The payload size is measured and written down.
  - [ ] The stats query is skipped for the widget.
- **Test plan:** integration (both views of the GET), component test (the key is invalidated on save).
- **Sources:** `apps/web/src/server/handlers/prototype-exemplar/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`, `packages/db/src/repos/prototype-exemplar.ts`.
- **Baseline:** `[x]` the four parts of the GET body, the widget's two used fields and the separate query key; `[ ]` a slim view, a measured size and an invalidation on save.
- **Arabic and RTL:** None. No text is involved.

### DSG-40203 A count up that starts from the last number it showed

- **Parent / sub-features:** child of DSG-40200, children DSG-40203.1 (the hook), DSG-40203.2 (motion), DSG-40203.3 (the suffix)
- **What it does:** Sets how the big figure animates and where it stays still.
- **Rules and edge cases:**
  - 1. `AccuracyCountUp` renders the final number from React and lets `useGsapCountUp` rewrite the text of the span with a tween when motion is allowed.
  - 2. With reduced motion, e-ink or server rendering the hook returns at once and the final number stays. This is the rule the code comment states and the code follows.
  - 3. The tween runs for 0.9 seconds with an ease out curve. It starts at the last value shown (kept in a ref) and not at 0, so a refetch that returns 82 after 78 counts from 78.
  - 4. The first mount counts from 0 to the value, and the number is rounded on each step.
  - 5. A failed load of the animation chunk leaves the final number as it is.
  - 6. The text "% accuracy - last session" is a sibling and never animates, so a screen reader reads a stable phrase. The number itself changes in a span that is not a live region, which is right for a figure that settles.
  - 7. The hook guards a bad end value (not finite, or 0 and below) by using 0, so a missing value shows as 0 and not as NaN.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the figure and its suffix; states: static, counting.
- **Repo placement:** `apps/web/src/lib/useGsapCountUp.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40200.
- **Acceptance:**
  - [ ] Reduced motion shows the final number only.
  - [ ] A refetch counts from the last value.
  - [ ] The suffix is static.
  - [ ] A failed chunk leaves the number.
  - [ ] A bad value shows 0.
- **Test plan:** component test (mock `motionOK`, a refetch from 78 to 82), unit (the hook with NaN).
- **Sources:** `apps/web/src/lib/useGsapCountUp.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the hook body, the 0.9 second ease out, the ref kept value, the guards and the static suffix as read; `[ ]` a test of the refetch case.
- **Arabic and RTL:** The span uses `String(Math.round(...))`, which gives Latin digits during the tween while the final React text may follow the locale. The two should match (unverified in a render).

### DSG-40204 Limits of the categorization widget

- **Parent / sub-features:** child of DSG-40203, children DSG-40204.1 (scope), DSG-40204.2 (labels), DSG-40204.3 (links)
- **What it does:** Holds the limits of what the dashboard says about a person's categorization.
- **Rules and edge cases:**
  - 1. The widget shows one session only. It has no trend, no set name and no count of sessions, though the GET returns the count.
  - 2. The CRI badge is shown as a bare number with no scale. The band label is the only explanation, and its cut points (40, 65, 85) are in the engine and not on the card.
  - 3. A band the label table does not know is shown as its raw key. The table has four keys and the engine's enum has four, so none is missing now.
  - 4. The date has a month and a day with no year, so a session from last year looks recent.
  - 5. "studio" in the header and "Continue training" below link to the same page, which is two links to one place.
  - 6. The widget has no settings (see DSG-006) and cannot be set to a given scenario.
  - 7. Nothing here claims what a band says about the person's learning in general, only about this round.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the widget.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40203, DSG-006.
- **Acceptance:**
  - [ ] The set name is shown.
  - [ ] The CRI has a scale or a hint.
  - [ ] A date from another year shows the year.
  - [ ] One link goes to the studio.
  - [ ] No claim goes past one round.
- **Test plan:** component test (a row from last year, an unknown band), manual script (read the card with no context).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/prototype-exemplar/prototype-exemplar-engine.ts`.
- **Baseline:** `[x]` one session, the bare CRI, the four band keys, the date without a year and the two links as read; `[ ]` a set name, a scale, a year and a single link.
- **Arabic and RTL:** The arrow in "studio" and in "Continue training" must point to the end side, which is left in right to left.
