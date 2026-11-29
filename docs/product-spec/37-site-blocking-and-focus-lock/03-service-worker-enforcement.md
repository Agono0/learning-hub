# 37.03 Service worker enforcement

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file covers what the extension background worker does. State storage and sync are in `04-extension-state-and-sync.md`. Capture menus (save to reader, flashcard from selection) live in the same worker and belong to folder 17.

### LOK-301 Applying and clearing the rules

- **Parent / sub-features:** none; related LOK-101, LOK-402
- **What it does:** After every sync, the worker either installs the rule set for the current lock or removes all rules. Browsing is fully open when no lock is active and fully rule bound when one is.
- **Rules and edge cases:**
  1. `applyRules` reads every existing dynamic rule, removes them all, and adds the new set in one `updateDynamicRules` call, so no moment exists with half old and half new rules.
  2. `clearRules` removes all dynamic rules and skips the call when there are none.
  3. The rule set is replaced, never patched. Rules from any other source using dynamic rules in this extension would be removed too.
  4. The blocked page address comes from `chrome.runtime.getURL('blocked.html')`, which is correct for the installed extension id.
  5. A sync pass that is no longer the latest returns before touching rules, so overlapping passes cannot interleave writes (`syncSeq` guard).
  6. If the browser rejects the update, the error is not caught in `applyRules`. The sync pass fails and the next alarm retries (see LOK-304).
  7. On a verified inactive result, an expired cached lock or no lock at all, the worker clears rules. A fresh install with no state therefore starts open.
- **Data:** none; Chrome's dynamic rule store.
- **API and events:** `chrome.declarativeNetRequest.getDynamicRules`, `updateDynamicRules`.
- **UI:** none.
- **Repo placement:** `apps/extension/src/service-worker.ts` (`applyRules`, `clearRules`, `syncLockStatus`), `apps/extension/src/sync.ts` (`runSync`), tests `apps/extension/tests/service-worker-wiring.test.ts`.
- **Dependencies:** LOK-101, LOK-402.
- **Acceptance:**
  - [ ] A verified active proof installs rules; a verified inactive proof clears them.
  - [ ] A stale pass applies nothing.
  - [ ] A failed rule update surfaces as a failed pass, not as silent success (currently untested).
- **Test plan:** the mocked chrome tests already cover install and forged responses; add a rejected `updateDynamicRules` case; manual: toggle lock from the app and watch rules in the extension inspector.
- **Sources:** `apps/extension/src/service-worker.ts`, `apps/extension/src/sync.ts`, `apps/extension/tests/service-worker-wiring.test.ts` (read, verified).
- **Baseline:** [x] `apps/extension/src/service-worker.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-302 Settings and extensions page guard

- **Parent / sub-features:** none
- **What it does:** While a lock is active, opening the browser extensions page or settings page in a tab sends that tab to `blocked.html?reason=settings`. This stops the quick way out: turning the extension off.
- **Rules and edge cases:**
  1. The check runs on `chrome.tabs.onUpdated` and only when the update carries a URL.
  2. It matches URLs starting with `chrome://extensions` or `edge://extensions`, or containing `chrome://settings`. There is no check for `edge://settings`, `brave://` or `about:` addresses.
  3. The lock is judged from the cached `lastKnownLock`: active and `endsAt` in the future. It does not fetch.
  4. A new tab created directly on those pages is caught on the update that sets its URL.
  5. The `chrome.tabs.update` call is neither awaited nor caught, so a refused redirect fails silently and the page stays open.
  6. The guard does not stop the user from disabling the extension through the toolbar menu, a browser policy page already open, or another profile.
  7. The blocked page does not read the `reason` value, so the settings redirect and the ordinary block show the same text (LOK-601).
- **Data:** none beyond `lastKnownLock`.
- **API and events:** `chrome.tabs.onUpdated`, `chrome.tabs.update`.
- **UI:** `blocked.html`.
- **Repo placement:** `apps/extension/src/service-worker.ts` (tabs listener), tests `apps/extension/tests/service-worker-wiring.test.ts` (no case for this guard found).
- **Dependencies:** LOK-401, LOK-601.
- **Acceptance:**
  - [ ] With an active lock, `chrome://extensions` redirects to the blocked page.
  - [ ] With no lock or an expired lock, the same page opens normally.
  - [ ] `edge://settings` is handled the same as `chrome://settings` (currently not met).
- **Test plan:** add a mocked-chrome test for the listener with active, expired and absent locks; manual script in Chrome and Edge.
- **Sources:** `apps/extension/src/service-worker.ts`, `apps/extension/src/state.ts` (read, verified).
- **Baseline:** [~] `apps/extension/src/service-worker.ts` has the guard; Edge settings and other Chromium schemes are not covered, and no test was found.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-303 Friction capture on navigation

- **Parent / sub-features:** related LOK-703, LOK-903
- **What it does:** When the user tries to open a blocked site during a lock, the extension quietly records the attempt. The attempt is the signal: it shows where the pull to leave happened. Nothing is shown to the user and no counter is displayed.
- **Rules and edge cases:**
  1. The listener is on `webNavigation.onBeforeNavigate`, which reports the original address before the redirect rewrites it.
  2. `decideFriction` records only when a lock is active, its end is in the future, the scheme is http or https, the host is not loopback, and the host is not allowed.
  3. Unparseable URLs and non-web schemes return the reason `loopback-page` and record nothing. The reason name is shared by two cases.
  4. The payload is `{trigger: 'distraction', proceeded: false, delaySec: 0, domain}`. `delaySec` is 0 because the extension blocks at once with no gate run.
  5. The report is `POST /api/friction` with the reflection text "Extension blocked attempt: <domain>". It is sent to the loopback bridge first, then to `localhost:3000`, and is dropped if neither answers 2xx.
  6. Failures are swallowed. A report can never slow or break the navigation.
  7. The listener does not check `frameId`, so a sub-frame on an allowed page can also produce an event (LOK-903).
- **Data:** a row in `frictionEvents`; extension stores nothing.
- **API and events:** `POST /api/friction`.
- **UI:** none by contract. The popup shows only "active" or "off" (LOK-602).
- **Repo placement:** `apps/extension/src/friction.ts` (`decideFriction`, `buildFrictionReport`), `apps/extension/src/service-worker.ts`, `apps/web/src/server/handlers/friction/route.ts`, tests `apps/extension/tests/friction.test.ts`.
- **Dependencies:** LOK-102, LOK-703.
- **Acceptance:**
  - [ ] A blocked host during a lock yields exactly one report body.
  - [ ] An allowed host, a loopback host, an expired lock and a `chrome-extension://` page yield none.
  - [ ] An unreachable backend causes no console error in the extension.
- **Test plan:** the friction decision table tests exist (8 cases); add a wiring test for the listener; manual: visit a blocked site and read `GET /api/friction`.
- **Sources:** `apps/extension/src/friction.ts`, `apps/extension/src/service-worker.ts`, `apps/extension/src/capture.ts`, `apps/web/src/server/handlers/friction/route.ts`, `apps/extension/tests/friction.test.ts` (read, verified).
- **Baseline:** [x] `apps/extension/src/friction.ts`.
- **Arabic and RTL:** the stored reflection is an English string with a Latin domain; a reader view should show it with `bdi` around the domain.

### LOK-304 Poll alarm and start-up sync

- **Parent / sub-features:** related LOK-402
- **What it does:** The worker re-reads the lock every 30 seconds and on browser start, so a lock started or ended in the app reaches the browser within about half a minute.
- **Rules and edge cases:**
  1. On install the worker creates an alarm named `lh-focus-poll` with a period of 0.5 minutes and runs one sync.
  2. On browser start it runs a sync and rebuilds the context menus. It does not recreate the alarm, so polling after a restart depends on the alarm surviving; this is not tested.
  3. Each alarm tick calls `syncLockStatus`, which numbers the pass so an older slow pass is dropped.
  4. The app has no push channel to the extension, so a lock started in the app appears only on the next pass, 30 seconds at best.
  5. A lock that ends is cleared by the next tick, or at once when a sync sees a past `endsAt`. Between ticks, rules stay until the next pass, so an unlock can lag by up to the poll period.
  6. With no network path to either source, the cached lock keeps governing (LOK-402).
- **Data:** alarm name `lh-focus-poll`.
- **API and events:** `chrome.alarms`, `runtime.onInstalled`, `runtime.onStartup`.
- **UI:** none.
- **Repo placement:** `apps/extension/src/service-worker.ts`.
- **Dependencies:** LOK-402.
- **Acceptance:**
  - [ ] After install the alarm exists with period 0.5.
  - [ ] A sync runs on install and on start.
  - [ ] A lock ended in the app clears rules within one poll period.
- **Test plan:** mocked chrome test that fires `onInstalled` and an alarm; manual: end a lock and time the clear.
- **Sources:** `apps/extension/src/service-worker.ts` (read, verified).
- **Baseline:** [x] `apps/extension/src/service-worker.ts`; alarm recreation on start is not built.
- **Arabic and RTL:** no direction-specific behavior.
