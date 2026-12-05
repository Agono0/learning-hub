# 16.107 Event bus and engines

**Status:** reachable - `apps/web/src/server/engine/index.ts` exists and the import graph reaches it; `packages/core/tests/events.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the in process event bus, who emits and listens for its ten events, and how the listeners start. Bus behavior was observed by running a copy of the module, not the repo test runner; the emit and listener sites were found by reading the repo. Observed defects: async listener rejections escape, payloads are shared, eight of ten events have no app listener, achievements are announced from a read, listeners start only after certain requests.

### EVB-001 The event bus: what listeners can break even though errors are caught

- **Parent / sub-features:** EVB-000 platform events. Children EVB-002, EVB-003.
- **What it does:** The typed in process bus that carries ten events, tested for the cases its isolation promise does not cover.
- **Rules and edge cases:**
  1. Verified: the bus has `on`, `off`, `once`, `emit`, `listenerCount` and `eventNames`; `emit` runs listeners synchronously in registration order over a snapshot, and each call is wrapped so a listener that throws is logged (`[events] listener for "a" threw:`) and the others still run; `emit` with no listeners does nothing; there is one shared bus object for the process (`eventBus`) typed with ten events.
  2. Observed defect: an `async` listener that rejects is not isolated. The wrapper catches only synchronous throws, so the rejection escapes as an unhandled rejection (observed: the message `async boom` arrived on the process `unhandledRejection` hook, and nothing was logged by the bus); on a server that stops on unhandled rejections that ends the process, and elsewhere it is a console error with no event name.
  3. Observed defect: the payload object is shared between listeners and with the emitter: a listener that sets `x.n = 99` changes what the next listener sees and the emitter's own object (observed: the second listener saw 99 and the emitter's payload was 99), so one listener can change what another one receives.
  4. Observed: the same function added twice is called twice per event and one `off` removes only one of them (count 2 to 1); `once` with the same function twice fires it twice (it counted 2 over two emits, once for each registration) so a registration is not deduplicated by function.
  5. Observed: a listener added during an emit is not run for that emit (late count 0) and is run on the next (count 1); a listener removed during an emit is still run for that emit (the snapshot), which is the documented intent.
  6. Observed: re-entrant emits are allowed (a listener that emits the same event until a counter reaches 3 ran 4 times) and there is no depth guard: a listener that always re-emits ends by stack exhaustion, which the isolation wrapper catches and logs at an inner level, so no error reaches the caller and the process spends its stack before stopping (the count of log lines was not measured).
  7. Observed: `eventNames` lists only events that have listeners, so it is empty after the last unsubscribe; a thrown value that is not an Error (a string) is logged as is.
  8. Verified: dispatch is synchronous, so a slow listener delays the code that emitted, including the request that triggered a review; there is no timing or slow listener warning.
  9. Rule: the bus wraps listener results: if a listener returns a promise, the bus attaches a catch that logs the event name and the error and counts it; a rejection never becomes unhandled.
  10. Rule: the payload is frozen (a shallow `Object.freeze` in development builds, a copy per listener in production when the payload is an object under 1 KB) so one listener cannot change another's input.
  11. Rule: a nested emit depth over 8 is refused with a logged error naming the event, and the emit returns.
  12. Rule: a listener that takes over 50 ms in development logs its event name and duration (the 50 ms is a proposal).
  13. Rule: the log line includes the event name, the listener's name if it has one, and the error message and stack; the bus keeps the last 20 failures for a diagnostics screen (EVB-003).
- **Data:** No stored field. In memory: a ring of the last 20 listener failures `{ event, listenerName, message, at }` (proposal).
- **API and events:** The bus interface exists (`on`, `off`, `once`, `emit`, `listenerCount`, `eventNames`); proposed `failures()` returning the ring.
- **UI:** No screen; a diagnostics list in EVB-003.
- **Repo placement:** packages/core/src/events.ts (exists)
- **Dependencies:** EVB-002, EVB-003
- **Acceptance:**
  - [ ] An async listener that rejects logs the event name and does not reach `unhandledRejection`.
  - [ ] A listener that changes the payload does not change what the next listener sees.
  - [ ] A nested emit at depth 9 is refused and logged.
  - [ ] A listener slower than 50 ms is named in the development log.
  - [ ] The ring holds the last 20 failures.
  - [ ] The existing repo test cases stay green.
- **Test plan:** Tests (core): the repo cases listed in the sources stay; new: `async_rejection_escapes_today` (documents), `async_rejection_logged_with_event_name` (fails today), `payload_mutation_visible_to_later_listener_today` (documents), `payload_isolated_between_listeners` (fails today), `same_function_twice_called_twice_today` (documents), `off_removes_one_registration`, `once_same_function_twice_fires_twice_today` (documents), `listener_added_during_emit_runs_next_time`, `listener_removed_during_emit_still_runs_this_time`, `reentrant_emit_runs_nested` , `reentrant_depth_9_refused` (fails today), `string_throw_logged`, `event_names_only_with_listeners`, `slow_listener_logged_in_development` (fails today), `failures_ring_keeps_last_20`.
- **Sources:** `packages/core/src/events.ts` (142 lines, all read), `packages/core/tests/events.test.ts` (case names read: ordering, unsubscribe, off, once, no listener, counts, synchronous dispatch, throwing listener), `apps/web/src/server/engine/index.ts` (the two listeners and `ensureEnginesLoaded`), `packages/db/src/review-service.ts` (lines 392 to 420, the emits after a review commit), and the emit sites found by searching the repo for each event name (review service, cards routes, mindmap cards route, reading exposure route, focus route, quests route, goals route, habits routes in the web handlers and in `apps/server`, achievements route); core behavior was observed by running a copy (Node 22, type stripping, not the repo test runner), the rest by reading. Folders 14, 25 and 03 mention the bus; these entries add observed behavior only.
- **Baseline:** `[x]` the typed bus with snapshot dispatch and synchronous isolation exists with tests (read, core part run); async rejection handling, payload isolation, a depth guard, timing and the failure ring are `[ ]`; observed defects: async rejections escape, payloads are shared, no recursion guard.
- **Arabic and RTL:** No direction dependent behavior; log lines stay in English.

### EVB-002 Who emits and who listens: eight of ten events have no listener in the app

- **Parent / sub-features:** EVB-001, EVB-003.
- **What it does:** The emit sites and listeners for the ten platform events, found by searching the repo (not by running it).
- **Rules and edge cases:**
  1. Verified: `review.completed` is emitted once per reviewed card after the transaction commits (card id, grade, XP earned); `review.batch.completed` and `streak.updated` or `streak.broken` follow once per batch; `streak.broken` is emitted when the new current streak is lower than before, `streak.updated` when the current or the best value changed or there was no streak before.
  2. Verified: the streak facts come from the first result of the batch (`results[0]`), so a batch that spans midnight reports only the first card's streak state.
  3. Verified: `card.created` has four emit sites (the cards route twice, the mindmap cards route, the reading exposure route); `focus.completed` is emitted by the focus route only when XP was paid in that request (so a repeat completion does not emit), with the duration in milliseconds from the stored minutes; `quest.completed` by the quests route; `goal.completed` by the goals route; `habit.checked` by two routes, the web handler and the separate server app, each only when the habit was not already done that day.
  4. Verified: `achievement.unlocked` is emitted by the achievements `GET` route: an unlock is evaluated and written during a read request and the event is emitted then, so an achievement earned during a review is announced only when someone opens the achievements list, and two clients reading at once could both announce it (the write is inside the evaluating function; whether it can double count was not read, unverified).
  5. Verified: only two events have a listener inside the apps: `streak.broken` (a desktop notification, when the browser Notification object exists and permission was granted) and `review.completed` (a bridge that adds the earned XP to the learner's guild when they belong to one); the other eight, including `streak.updated`, `focus.completed`, `quest.completed`, `goal.completed`, `habit.checked`, `card.created` and `achievement.unlocked`, have no listener in the repo outside plugins (the plugin API hands plugins the same bus, read at `plugin-loader.ts` lines 95 and 145; no plugin was read).
  6. Verified: the listeners are registered only when `ensureEnginesLoaded` runs, and that function is called from three handlers (review, plugin contributions, timeline); a process that has served none of them has no listeners, so a streak lost before the first such request is announced to nobody; the separate server app (`apps/server`) emits `habit.checked` and was not found to load the engines.
  7. Rule: the event list is documented in one table (name, payload, emitted by, after what commit, listeners) generated from a test that searches the source for `emit('` and fails when an event has no row.
  8. Rule: events are emitted after the commit of the change they report and never inside a read request; `achievement.unlocked` moves to the code that unlocks (the review or habit service), and the achievements route only reads.
  9. Rule: a batch of reviews emits the streak fact from the last result, with the previous state taken before the first card.
  10. Rule: payload fields are never optional for a listener: each emit site is typed through the map (already so) and each event has an example payload in the test file.
  11. Rule: events with no listener are kept (plugins use them) but marked 'plugin only' in the table.
- **Data:** No stored field. The event table is a generated document (proposal) with columns name, payload keys, emit sites (file and line), listener sites.
- **API and events:** No route. Test `events_table_matches_source` reads the source files.
- **UI:** No screen; the table is a docs page.
- **Repo placement:** packages/core/src/events.ts, packages/db/src/review-service.ts, the route files named in the sources (exist)
- **Dependencies:** EVB-001, EVB-003
- **Acceptance:**
  - [ ] The events table lists ten events with at least one emit site each.
  - [ ] A new emit of an unlisted event fails the table test.
  - [ ] Opening the achievements list no longer emits any event.
  - [ ] A batch of 3 reviews over midnight emits the streak fact from the last card.
  - [ ] `achievement.unlocked` is emitted once per unlock.
  - [ ] The table marks 8 events as plugin only.
- **Test plan:** Tests (core and web, new; found by reading, not run): `events_table_matches_source`, `every_event_has_an_emit_site`, `achievements_get_emits_today` (documents), `achievements_get_emits_nothing` (fails today), `unlock_emits_from_the_writer_once`, `review_batch_streak_from_first_result_today` (documents), `review_batch_streak_from_last_result` (fails today), `focus_completed_only_when_xp_paid`, `habit_checked_not_emitted_when_already_done`, `streak_broken_when_current_drops`, `streak_updated_when_best_changes`, `emit_after_commit_in_review_service`, `eight_events_have_no_app_listener_today` (documents).
- **Sources:** `packages/core/src/events.ts` (142 lines, all read), `packages/core/tests/events.test.ts` (case names read: ordering, unsubscribe, off, once, no listener, counts, synchronous dispatch, throwing listener), `apps/web/src/server/engine/index.ts` (the two listeners and `ensureEnginesLoaded`), `packages/db/src/review-service.ts` (lines 392 to 420, the emits after a review commit), and the emit sites found by searching the repo for each event name (review service, cards routes, mindmap cards route, reading exposure route, focus route, quests route, goals route, habits routes in the web handlers and in `apps/server`, achievements route); core behavior was observed by running a copy (Node 22, type stripping, not the repo test runner), the rest by reading. Folders 14, 25 and 03 mention the bus; these entries add observed behavior only.
- **Baseline:** `[x]` the emit sites and two listeners exist (read); the generated table, moving the achievement emit, the last result streak and the plugin only marks are `[ ]`; observed defects by reading: achievements are announced from a read, batch streak uses the first card, and two events with listeners cover only desktop and guilds.
- **Arabic and RTL:** No direction dependent behavior; the notification text of the streak listener is English only ('streak lost'), which needs the translated strings of the settings folder.

### EVB-003 Starting the listeners: they exist only after certain requests, and the server app has none

- **Parent / sub-features:** EVB-001, EVB-002.
- **What it does:** The boot of the in app engines and what the two listeners do in each host.
- **Rules and edge cases:**
  1. Verified: `ensureEnginesLoaded` sets a module flag and registers two listeners once per process; it is called from request handlers of three routes, not at process start, so before the first call there are no listeners and a review that broke the streak before it notified nobody.
  2. Verified: the streak listener builds a desktop notification only when the global `Notification` exists and its permission is granted; in a server process the object does not exist, so the listener does nothing there; the notice 'Learning HUB - streak lost' with the body about starting again tomorrow is shown only in a browser page context, which cannot be the case for a handler running in the server (so in the static desktop build, where the handlers do not exist at all, the listener does not run either: API routes are dropped from the export).
  3. Verified: the guild bridge runs for every review with XP above 0: it reads the online identity, the learner's guild membership and adds the XP to the guild; every failure is caught and logged as `[engines] guild XP bridge failed:`, and a learner with no guild costs two reads per reviewed card, each run synchronously inside the review request (cost not measured).
  4. Verified: a batch of 50 reviewed cards emits 50 `review.completed` events one after another, so the guild bridge runs 50 times in the same request after the commit, one read and one write each, and the guild total can be wrong if one write fails (the others still run, and nothing retries).
  5. Verified: the listeners are not removed anywhere and are not registered twice (the flag), but in a development reload with a fresh module the flag resets and the old listeners remain on the old bus object (a hot reload detail, unverified).
  6. Rule: engines start with the server (one call at boot of each host: the web server and `apps/server`), not from three handlers; the call is still idempotent.
  7. Rule: the guild bridge sums the XP of a batch and adds it once from `review.batch.completed` (which gets a `xpEarned` total field, proposal), so a batch of 50 does one guild write.
  8. Rule: guild writes that fail are put in a retry list (up to 5 attempts over 10 minutes) and the failure is shown in diagnostics.
  9. Rule: the streak notification is sent through the platform's notification path of the host (the desktop shell or the push path), never from the server process; when no path exists, a banner shows on the next screen open: 'Your streak ended. One card restarts it.'
  10. Rule: a diagnostics screen lists the engines (name, started at, last event, failure count from EVB-001's ring), so a silent engine can be seen.
- **Data:** Proposed in memory: engine status `{ name, startedAt, lastEventAt, failures }`; a retry list for guild XP `{ guildId, alias, xp, attempts, nextAt }` (migration 091 placeholder if persisted).
- **API and events:** `ensureEnginesLoaded()` (exists in the web server); proposed a `startEngines()` call at boot in both hosts and `xpEarned` on `review.batch.completed`.
- **UI:** A diagnostics list of engines; a banner on the next open for a lost streak.
- **Repo placement:** apps/web/src/server/engine/index.ts and packages/db/src/review-service.ts (exist); the server app boot file (not read)
- **Dependencies:** EVB-001, EVB-002
- **Acceptance:**
  - [ ] Engines are running before the first request.
  - [ ] A batch of 50 reviews does one guild write.
  - [ ] A failed guild write is retried and then shown in diagnostics.
  - [ ] A lost streak with no notification path shows the banner on the next open.
  - [ ] `ensureEnginesLoaded` called twice registers two listeners in total.
  - [ ] The diagnostics list shows both engines.
- **Test plan:** Tests (web and core, new; by reading, not run): `listeners_absent_before_first_call_today` (documents), `engines_started_at_boot` (fails today), `ensure_twice_registers_once`, `streak_listener_noop_without_notification_object_today` (documents), `streak_banner_when_no_path` (fails today), `guild_bridge_skips_zero_xp`, `guild_bridge_per_card_today` (documents), `guild_bridge_one_write_per_batch` (fails today), `guild_bridge_failure_logged_and_next_card_runs`, `guild_failure_retried_5_times` (fails today), `server_app_loads_engines` (fails today), `diagnostics_lists_engines`.
- **Sources:** `packages/core/src/events.ts` (142 lines, all read), `packages/core/tests/events.test.ts` (case names read: ordering, unsubscribe, off, once, no listener, counts, synchronous dispatch, throwing listener), `apps/web/src/server/engine/index.ts` (the two listeners and `ensureEnginesLoaded`), `packages/db/src/review-service.ts` (lines 392 to 420, the emits after a review commit), and the emit sites found by searching the repo for each event name (review service, cards routes, mindmap cards route, reading exposure route, focus route, quests route, goals route, habits routes in the web handlers and in `apps/server`, achievements route); core behavior was observed by running a copy (Node 22, type stripping, not the repo test runner), the rest by reading. Folders 14, 25 and 03 mention the bus; these entries add observed behavior only.
- **Baseline:** `[~]` two listeners and an idempotent boot exist (read); boot at start, a batch sum, retries, a notification path, the banner and diagnostics are `[ ]`; observed defects by reading: listeners start only after three routes are used, per card guild writes, the notification can only work in a browser page.
- **Arabic and RTL:** The streak banner and any notification text come from the translated strings, with right to left layout for the banner.
