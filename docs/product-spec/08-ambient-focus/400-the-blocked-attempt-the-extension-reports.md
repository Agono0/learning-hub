# 08.400 Ambient focus: the blocked attempt the extension reports

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The decision is `decideFriction` and `buildFrictionReport` in `apps/extension/src/friction.ts`, wired in `apps/extension/src/service-worker.ts` to `chrome.webNavigation.onBeforeNavigate`, and received by `POST /api/friction` in `apps/web/src/server/handlers/friction/route.ts`. The sync that holds the lock is AMB-39900, and the history list that reads the friction log is AMB-39700.

### AMB-40000 One event per blocked page, and the frames that make more

- **Parent / sub-features:** child of AMB-39900, children AMB-40000.1 (the event), AMB-40000.2 (the frames), AMB-40000.3 (limits)
- **What it does:** Records that every navigation start is judged by its address alone, and sets which navigations count as a person's attempt.
- **Rules and edge cases:**
  - 1. A top level navigation to a blocked site makes one event, as the file comment says.
  - 2. A navigation inside an embedded frame, such as an advert on an allowed page, makes no event, because the person did not go there.
  - 3. The decision reads the frame id of the navigation and the service worker passes only top level ones.
  - 4. A reload of a blocked page makes a new event, and a quick repeat within a few seconds is merged into one.
  - 5. A page the rules redirect to the block page makes no second event, because the block page is an extension address.
  - 6. The event has the domain in lower case with a leading `www.` removed by `normalizeDomain`.
  - 7. A test sends a frame navigation to a blocked site and finds no event.
- **Data:** the friction event.
- **API and events:** `POST /api/friction`.
- **UI:** none, silent by the file's own contract.
- **Repo placement:** `apps/extension/src/service-worker.ts` and `apps/extension/src/friction.ts`.
- **Dependencies:** AMB-39900.
- **Acceptance:**
  - [ ] One event for a top level attempt.
  - [ ] None for frames.
  - [ ] Quick repeats merged.
  - [ ] Block page never counted.
  - [ ] Domain normalized.
- **Test plan:** unit (a frame navigation, two repeats), manual script (open an allowed page with a blocked advert).
- **Sources:** `apps/extension/src/service-worker.ts`, `apps/extension/src/friction.ts`.
- **Baseline:** `[x]` the listener calls `decideFriction(state.lastKnownLock, details.url, Date.now())`, and `decideFriction` skips non http schemes and loopback hosts; `[ ]` the listener reads only `details.url`, with no frame id check and no merge of repeats, so a blocked frame address would count, and `buildDnrRules` redirects `main_frame` navigations only, so a blocked frame is not blocked and an event for it would report something the rules let through, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-40001 The four reasons for no event

- **Parent / sub-features:** child of AMB-40000, children AMB-40001.1 (the reasons), AMB-40001.2 (the mirror), AMB-40001.3 (limits)
- **What it does:** Records the four reasons a navigation makes no event, and keeps the decision in step with the blocking rules.
- **Rules and edge cases:**
  - 1. No event when there is no lock or it is not active, and the reason is `not-in-session`.
  - 2. No event when the end time is missing or past, and the reason is `session-expired`.
  - 3. No event for an address that does not parse or is not http or https, and the reason is `loopback-page`.
  - 4. No event for `localhost`, `127.0.0.1`, `::1` or any `.localhost`, the same carve out as the net rules.
  - 5. No event for a domain the allowlist lets through, using `isDomainAllowed`, and the reason is `domain-not-blocked`.
  - 6. The label `loopback-page` is also used for an address that does not parse, which the spec records as a naming flaw and not a rule.
  - 7. A test runs each case and finds the stated reason.
- **Data:** none stored.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/extension/src/friction.ts`.
- **Dependencies:** AMB-40000.
- **Acceptance:**
  - [ ] Not in session.
  - [ ] Session expired.
  - [ ] Non http skipped.
  - [ ] Loopback skipped.
  - [ ] Allowed domain skipped.
- **Test plan:** unit in `apps/extension/tests/friction.test.ts` for each reason, manual script (visit an allowed site in a block).
- **Sources:** `apps/extension/src/friction.ts`.
- **Baseline:** `[x]` the function returns `not-in-session`, `session-expired`, `loopback-page` and `domain-not-blocked` as listed and mirrors `isDomainAllowed`, and the type holds exactly those four reason strings; `[ ]` an unparseable address returns the `loopback-page` reason, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-40002 An event the history list never shows

- **Parent / sub-features:** child of AMB-40000, children AMB-40002.1 (the trigger), AMB-40002.2 (the link), AMB-40002.3 (limits)
- **What it does:** Records that the extension's events carry the trigger `distraction` and the history list reads only `max_focus_exit`, and sets where a person reads them.
- **Rules and edge cases:**
  - 1. The extension sends `trigger: 'distraction'`, `proceeded: false`, `delaySec: 0` and a reflection "Extension blocked attempt: " plus the domain.
  - 2. The history list reads rows whose trigger is `max_focus_exit` only, so these rows do not appear in it.
  - 3. The honesty log, `GET /api/friction`, lists the last 20 rows of any trigger, and that is where they appear.
  - 4. The history list adds a short line per block: how many blocked attempts, and the three most visited domains.
  - 5. The event carries no session id, so a link to a block is made by time, between the start and end of a session.
  - 6. The count line says "attempts" and is not a score or a streak, as AMB-39703 holds.
  - 7. A test records two attempts in a block and finds the line "2 blocked attempts".
- **Data:** the friction rows and the session times.
- **API and events:** `GET /api/friction`, `GET /api/focus/max/history`.
- **UI:** the history row line; states: none, some.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/history/route.ts` and `apps/web/src/components/MaxFocusSessionHistory.tsx`.
- **Dependencies:** AMB-39700.
- **Acceptance:**
  - [ ] Event fields as listed.
  - [ ] History line added.
  - [ ] Honesty log still lists them.
  - [ ] Linked by time.
  - [ ] No score.
- **Test plan:** route test (two attempts inside a session window), manual script (visit a blocked site twice in a block).
- **Sources:** `apps/extension/src/friction.ts`, `apps/web/src/server/handlers/friction/route.ts`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` `buildFrictionReport` sends those four fields, the route accepts `distraction` and stores `sessionId` as null when none is sent, and `listMaxFocusExits` filters on `max_focus_exit`; `[ ]` no history code reads `distraction` rows, at commit 37105ab.
- **Arabic and RTL:** The domain is shown left to right inside a right to left line.

### AMB-40003 When the report cannot be sent

- **Parent / sub-features:** child of AMB-40000, children AMB-40003.1 (the failure), AMB-40003.2 (the backends), AMB-40003.3 (limits)
- **What it does:** Records where the report goes and what happens when no backend answers.
- **Rules and edge cases:**
  - 1. The report goes to the loopback port first and then to `http://localhost:3000`, as `captureEndpoints` lists them, and stops at the first answer that is a success.
  - 2. When neither answers the event is lost and nothing is shown, as the code catches every error.
  - 3. The spec keeps lost events as an accepted limit, because a queue in extension storage would hold domains the person visited.
  - 4. The report never delays the navigation, because it runs without being awaited.
  - 5. The route accepts the report with no sign in, as every local route does, and the spec states that this is a limit of a local only app.
  - 6. A request the route refuses, such as a bad trigger, is not retried.
  - 7. A test fails both backends and finds no error surfaced.
- **Data:** none stored on failure.
- **API and events:** `POST /api/friction`.
- **UI:** none.
- **Repo placement:** `apps/extension/src/capture.ts` and `apps/extension/src/service-worker.ts`.
- **Dependencies:** AMB-40002.
- **Acceptance:**
  - [ ] Loopback then web.
  - [ ] Failure silent.
  - [ ] Loss stated.
  - [ ] Never awaited by navigation.
  - [ ] No retry on refusal.
- **Test plan:** unit (`sendToFirst` with two failing bases), manual script (stop both servers and visit a blocked site).
- **Sources:** `apps/extension/src/capture.ts`, `apps/extension/src/service-worker.ts`.
- **Baseline:** `[x]` `sendToFirst` tries each base and returns null when none gives a 2xx, and the listener wraps the work in a `void` async function with a catch that ignores errors; the choice not to queue is this spec's reasoning and not in the code, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-40004 Limits of the blocked attempt report

- **Parent / sub-features:** child of AMB-40000, children AMB-40004.1 (the limits), AMB-40004.2 (the privacy), AMB-40004.3 (checks)
- **What it does:** Holds the limits of the report and what it tells the app about the person's browsing.
- **Rules and edge cases:**
  - 1. The report holds the blocked domain and no page path, title or query.
  - 2. Only a blocked attempt is reported, and an allowed site is never reported.
  - 3. The report is sent only during an active lock the extension knows about.
  - 4. The reflection field holds the domain text and the app never treats it as the person's own words.
  - 5. Reading `chrome://extensions` during a lock is a separate guard in the service worker and makes no friction event.
  - 6. The extension asks for the `tabs` and `webNavigation` permissions and `<all_urls>`, and the spec states the cost of each plainly.
  - 7. A test checks that the report body has no path.
- **Data:** none new.
- **API and events:** none new.
- **UI:** none.
- **Repo placement:** `apps/extension/src/friction.ts`.
- **Dependencies:** AMB-40002.
- **Acceptance:**
  - [ ] Domain only.
  - [ ] Allowed never reported.
  - [ ] Only in a lock.
  - [ ] Reflection not treated as the person's words.
  - [ ] Permissions explained.
- **Test plan:** unit (the report body), manual script (open a blocked page with a long query).
- **Sources:** `apps/extension/src/friction.ts`, `apps/extension/src/manifest.json`.
- **Baseline:** `[x]` the payload holds `domain` from `normalizeDomain(hostname)` and the report text holds that domain only, and the manifest lists `tabs`, `webNavigation` and `<all_urls>`; the claim that the app never treats the reflection as the person's words is a rule of this spec and not checked in the code, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
