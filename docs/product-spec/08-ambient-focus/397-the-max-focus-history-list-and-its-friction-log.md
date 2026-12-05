# 08.397 Ambient focus: the Max Focus history list and its friction log

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The list is `apps/web/src/components/MaxFocusSessionHistory.tsx`, shown at `apps/web/app/focus/page.tsx` line 1273, fed by `apps/web/src/server/handlers/focus/max/history/route.ts`, which calls `listMaxFocusSessions` and `listMaxFocusExits` in `packages/db/src/repos/focus-lock.ts`. Session records and stats in general are AMB-900, and the exit flow is AMB-39200 and AMB-39500.

### AMB-39700 Reflections listed apart from their sessions

- **Parent / sub-features:** child of AMB-900, children AMB-39700.1 (the join), AMB-39700.2 (the list), AMB-39700.3 (limits)
- **What it does:** Records that the exit reflections show in a second list with no session beside them, and sets how a reflection is tied to the block it came from.
- **Rules and edge cases:**
  - 1. A reflection shows under the session it belongs to, by the session id the exit row holds.
  - 2. A reflection with no session id is kept in the second list, headed by its date.
  - 3. A session that was left early and has no reflection shows a line saying none was recorded.
  - 4. A session that ran to the end shows no reflection line at all.
  - 5. The reflection text is shown as plain text and never as markup.
  - 6. The second list heading stays "Exit reflections (friction log)" for those with no session.
  - 7. A test makes three sessions, exits two, and finds each reflection under its own session.
- **Data:** the session row and the friction event row.
- **API and events:** `GET /api/focus/max/history`.
- **UI:** the focus page history panel; states: with reflection, without, no session.
- **Repo placement:** `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Dependencies:** AMB-39200.
- **Acceptance:**
  - [ ] Reflection under its session.
  - [ ] No-session rows kept apart.
  - [ ] Missing reflection said.
  - [ ] Plain text only.
  - [ ] Finished sessions show none.
- **Test plan:** component test (three sessions, two exits), manual script (exit a block with a reflection and open the list).
- **Sources:** `apps/web/src/components/MaxFocusSessionHistory.tsx`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the exit row type carries `sessionId`, and the component draws the sessions list and the exits list as two separate `ul` elements; `[ ]` the component never reads `sessionId` of an exit, so no reflection sits beside its session, at commit 37105ab.
- **Arabic and RTL:** The reflection is shown in the writer's own direction.

### AMB-39701 Two lists, two different limits

- **Parent / sub-features:** child of AMB-39700, children AMB-39701.1 (the limit), AMB-39701.2 (the query), AMB-39701.3 (limits)
- **What it does:** Records how the history limit reaches both lists and what the page does when the lists cover different spans.
- **Rules and edge cases:**
  - 1. The query takes a `limit` from 1 to 100 and defaults to 20, as `historyQuerySchema` has it.
  - 2. The same number cuts both lists, so 20 sessions come with 20 exits.
  - 3. The exits list can reach back further than the sessions list, or less far, because exits are not always one per session.
  - 4. A reflection older than the oldest session shown is marked "earlier block" and not left bare.
  - 5. The page asks for the default and has no "show more" control.
  - 6. A limit of 0 or 101 is refused with a plain line, as the route does now.
  - 7. A test asks for 5 and finds 5 sessions and at most 5 exits.
- **Data:** none beyond the two lists.
- **API and events:** the same route.
- **UI:** the history panel; a "show more" control that asks for 50 and then 100.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/history/route.ts`.
- **Dependencies:** AMB-39700.
- **Acceptance:**
  - [ ] Limit 1 to 100.
  - [ ] Default 20.
  - [ ] Older reflections marked.
  - [ ] Show more present.
  - [ ] Out of range refused.
- **Test plan:** route test (limit 5, 0 and 101), manual script (make 25 sessions and read the list).
- **Sources:** `apps/web/src/server/handlers/focus/max/history/route.ts`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` `limit` is coerced, bounded 1 to 100 and defaults to 20, and one value is passed to both repo calls, while the repo defaults are 20 and 50; `[ ]` the page has no "show more" and no mark for an older reflection, at commit 37105ab.
- **Arabic and RTL:** The numbers use the reader's digits.

### AMB-39702 The list that cannot say how a block ended before it ended

- **Parent / sub-features:** child of AMB-39700, children AMB-39702.1 (the badge), AMB-39702.2 (the running state), AMB-39702.3 (limits)
- **What it does:** Records the badges for how a block ended, and sets what a block that never recorded its end shows.
- **Rules and edge cases:**
  - 1. The labels are "ran to completion", "exited with PIN + reason", "unlocked, battery low", "unlocked, watchdog failure" and "unlocked, tamper detected", from `EXIT_REASON_LABELS`.
  - 2. Their tones are success, warning, warning, danger and danger, from `EXIT_REASON_TONES`.
  - 3. A session with no end time shows a pulsing "running" badge, as the component does now.
  - 4. A session with no end time that began more than its planned time plus an hour ago shows "never closed" and not "running".
  - 5. An exit reason the label list does not know shows as the raw word in a neutral tone.
  - 6. The actual minutes show only when the session has them.
  - 7. A test lists a session started 6 hours ago with no end and finds "never closed".
- **Data:** the session row's end time, exit reason and actual minutes.
- **API and events:** the same route.
- **UI:** the history row badges; states: each reason, running, never closed, unknown.
- **Repo placement:** `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Dependencies:** AMB-39600.
- **Acceptance:**
  - [ ] Five labels with tones.
  - [ ] Running shown.
  - [ ] Never closed shown.
  - [ ] Unknown reason neutral.
  - [ ] Actual minutes only when set.
- **Test plan:** component test (every reason, a stale open session), manual script (kill the app in a block and open the list next day).
- **Sources:** `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Baseline:** `[x]` the labels, tones, neutral fallback with the raw word and the pulsing "running" badge for a null end time are in the component; `[ ]` `running` is only `endedAt === null`, so a block that crashed shows as running for good, at commit 37105ab.
- **Arabic and RTL:** The labels are translated and the dates use the reader's locale.

### AMB-39703 Reading the history as the person who left early

- **Parent / sub-features:** child of AMB-39700, children AMB-39703.1 (the tone), AMB-39703.2 (the words), AMB-39703.3 (limits)
- **What it does:** Sets the tone of the list for the person who exited a block and is reading the record of it.
- **Rules and edge cases:**
  - 1. An exit with a PIN is a warning tone and not a danger one, as the code has it, because it was a choice.
  - 2. The app does not count exits or give a streak of locked blocks on this list.
  - 3. The empty text says locked blocks will be listed here, as the component does now.
  - 4. The error callout shows the message of the failure or a plain "try again" line.
  - 5. The loading state is two grey bars with no text.
  - 6. A reflection with no text shows "(no reflection recorded)", as the code does now.
  - 7. A test loads the list with the route failing and finds the callout.
- **Data:** none new.
- **API and events:** none.
- **UI:** the history panel; states: loading, error, empty, filled.
- **Repo placement:** `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Dependencies:** AMB-39702.
- **Acceptance:**
  - [ ] PIN exit is a warning.
  - [ ] No counts or streaks.
  - [ ] Empty text shown.
  - [ ] Error callout shown.
  - [ ] Missing reflection line shown.
- **Test plan:** component test (loading, error, empty), manual script (open the page with no sessions).
- **Sources:** `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Baseline:** `[x]` the loading skeleton, the danger callout with the error message, the empty state and the "(no reflection recorded)" fallback are in the component; the no-counts rule is this spec's choice and the code has no counts, at commit 37105ab.
- **Arabic and RTL:** The row order follows the direction of the page.

### AMB-39704 Limits of the history list

- **Parent / sub-features:** child of AMB-39700, children AMB-39704.1 (the limits), AMB-39704.2 (the data), AMB-39704.3 (checks)
- **What it does:** Holds the limits of the history list.
- **Rules and edge cases:**
  - 1. Only sessions whose mode is `max` are listed, as the repo query filters.
  - 2. Only friction rows whose trigger is `max_focus_exit` are listed.
  - 3. The standard sessions of AMB-39600 are never shown here.
  - 4. The list is read only, and no row can be removed from it.
  - 5. The state field and the tier field are returned and the tier shows, while the state does not.
  - 6. The route has no user filter and serves the one local person.
  - 7. The friction log is append only and the list never edits it.
- **Data:** none new.
- **API and events:** none new.
- **UI:** none new.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** AMB-39700.
- **Acceptance:**
  - [ ] Max sessions only.
  - [ ] Exit rows only.
  - [ ] Read only.
  - [ ] Tier shown.
  - [ ] Log never edited.
- **Test plan:** unit (a standard and a max session, one list), manual script (try to delete a row from the page).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/max/history/route.ts`.
- **Baseline:** `[x]` `listMaxFocusSessions` filters on `mode` equal to `max` and `listMaxFocusExits` filters on trigger `max_focus_exit`; the append-only claim comes from the route comment and the code has no update call in these functions, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
