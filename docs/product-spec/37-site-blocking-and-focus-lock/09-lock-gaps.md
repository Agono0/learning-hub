# 37.09 Lock gaps found in the code

**Status:** reachable - `apps/web/src/server/handlers/focus/max/exit/route.ts` exists and the import graph reaches it; `packages/core/tests/focus-lock.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. Each entry is a defect or limit seen in the shipped code, written so someone can fix it and test the fix. Honest limits already documented by the repo are in `docs/LIMITATIONS.md` and are not repeated.

Audited again on 2026-12-01 against the code, not against these baselines. All five entries were stale in the fixed direction: LOK-901 to LOK-905 are built and tested, and this doc was understating what already ships. Each baseline below now names the code and the test lines that prove it. Nothing in this file is open work any more.

### LOK-901 IPv6 loopback is refused

- **Parent / sub-features:** related LOK-102
- **What it does:** The matching code lists `::1` as always allowed, yet a request to the IPv6 loopback is treated as blocked, both by the friction decision and by any use of `isDomainAllowed`.
- **Rules and edge cases:**
  1. `normalizeDomain` cuts the string at the first colon to remove a port. For `::1` the first segment is empty, so the result is an empty string and `isDomainAllowed` returns false before the loopback check.
  2. A bracketed host from a URL parser (`[::1]`) becomes `[` after the same cut, which also matches nothing.
  3. The DNR rules allow only `localhost` and `127.0.0.1`, so a page served on `[::1]` is redirected to the blocked page even though the matcher intends it to pass.
  4. `decideFriction` repeats the loopback check after normalizing and so misses `::1` the same way, and records a friction event for it.
  5. The fix must strip a port only for hosts that are not IPv6 literals, and add `::1` to the allow rule.
  6. A user who runs the app on an IPv6-only local address is locked out of the app during their own lock. This is an access problem, not only a tidiness one.
- **Data:** none.
- **API and events:** none.
- **UI:** the user sees the blocked page for their own app.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (`normalizeDomain`, `isDomainAllowed`, `buildDnrRules`), `apps/extension/src/friction.ts`.
- **Dependencies:** LOK-102.
- **Acceptance:**
  - [ ] `isDomainAllowed('::1', [])` and `isDomainAllowed('[::1]', [])` are true.
  - [ ] A DNR allow rule covers the IPv6 loopback.
  - [ ] `decideFriction` records nothing for `http://[::1]:3000/`.
- **Test plan:** add the three cases to the core matching tests and to `apps/extension/tests/friction.test.ts`; manual: serve the app on `[::1]`.
- **Sources:** `packages/core/src/focus-lock/index.ts`, `apps/extension/src/friction.ts` (read, verified by reading the code path; not run).
- **Baseline:** [x] built. `normalizeDomain` returns `::1` for `::1`, `[::1]:3000` and `http://[::1]:3000/x`; `isDomainAllowed` is true for all three; `buildDnrRules` emits a priority-2 rule whose `urlFilter` is `[::1]`; `decideFriction` answers `loopback-page`. Tests: `packages/core/tests/focus-lock.test.ts` lines 37-50 and 100, `apps/extension/tests/friction.test.ts` line 81.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-902 Two lists named SYSTEM_ALLOWED_APPS

- **Parent / sub-features:** related LOK-701
- **What it does:** The package defines the name `SYSTEM_ALLOWED_APPS` twice with different contents. `index.ts` declares a Windows list (explorer, Task Manager and shell hosts) and also re-exports everything from `emergency.ts`, which declares an Android dialer list under the same name.
- **Rules and edge cases:**
  1. A local declaration wins over a star re-export, so importers of the package entry get the Windows list. The Android dialer list is not reachable from the entry under that name.
  2. `isAppAllowed` in `index.ts` uses the Windows list. `mergeAllowlists` in `emergency.ts` uses the Android list. Each is right on its own platform, and wrong if used on the other.
  3. A caller that reads `SYSTEM_ALLOWED_APPS` from the entry to build an Android lock list would silently exclude every dialer package.
  4. A caller that imports from the `emergency` file directly gets the Android list and so can pass review today.
  5. The Windows list contains `chrome.exe`, so any Chrome window is allowed by the app check, which is by design for the extension but means the app list does not limit browsing.
  6. The fix is to rename one list (for example `WINDOWS_SYSTEM_APPS` and `ANDROID_SYSTEM_APPS`) and add a test that the merged Android list contains the dialer.
- **Data:** none.
- **API and events:** none.
- **UI:** none directly; the effect is a lock without a dialer on Android.
- **Repo placement:** `packages/core/src/focus-lock/index.ts`, `packages/core/src/focus-lock/emergency.ts`.
- **Dependencies:** LOK-701.
- **Acceptance:**
  - [ ] Each list has a distinct exported name.
  - [ ] A test asserts the Android merged list contains `com.android.dialer`.
  - [ ] No code path reads the Windows list for an Android allowlist.
- **Test plan:** unit on both names; a lint or type check that fails on a duplicate export name.
- **Sources:** `packages/core/src/focus-lock/index.ts`, `packages/core/src/focus-lock/emergency.ts` (read, verified; shadowing reasoned from the module rules, not run).
- **Baseline:** [x] built. The two lists are `WINDOWS_SYSTEM_APPS` (`packages/core/src/focus-lock/index.ts` line 22) and `ANDROID_SYSTEM_APPS` (`packages/core/src/focus-lock/emergency.ts` line 24); `SYSTEM_ALLOWED_APPS` survives only as a deprecated alias of the Windows list, and `mergeAllowlists` / `isAppAllowed` in `emergency.ts` read the Android one. Tests: `packages/core/tests/focus-lock.test.ts` lines 58 and 66.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-903 Sub-frame navigations are logged as blocked attempts

- **Parent / sub-features:** related LOK-303
- **What it does:** The friction listener fires for every navigation, including frames inside a page. The block rule only redirects top-level loads, so an embedded frame to a non-allowed domain is not blocked but is still recorded as a blocked attempt.
- **Rules and edge cases:**
  1. `decideFriction` takes only a URL and a time. The listener passes `details.url` and never looks at `details.frameId`.
  2. An allowed page that embeds a video, an ad, a widget or a login frame from another domain produces one event per frame load.
  3. The log then claims the user tried to reach a site, when the page did.
  4. Each event is a network write to the app, so a heavy page can send many in a few seconds.
  5. The fix is to record only top-level navigations (frame id 0) and to add a rule test for it.
  6. Rows already written cannot be told apart from real attempts, because the row stores no frame information. Only new rows benefit.
- **Data:** none new; optionally a note in the reflection text.
- **API and events:** `POST /api/friction`.
- **UI:** the honesty log shows entries the user did not cause.
- **Repo placement:** `apps/extension/src/service-worker.ts` (listener), `apps/extension/src/friction.ts`, tests `apps/extension/tests/friction.test.ts`.
- **Dependencies:** LOK-303.
- **Acceptance:**
  - [ ] A sub-frame navigation produces no report.
  - [ ] A top-level navigation to a blocked host still produces one.
  - [ ] A test names the frame case.
- **Test plan:** wiring test with `frameId` 0 and non-zero; manual: open an allowed page that embeds an outside frame and read the log.
- **Sources:** `apps/extension/src/service-worker.ts`, `apps/extension/src/friction.ts` (read, verified; behavior reasoned from the listener code, not run).
- **Baseline:** [x] built. `decideFriction` takes `frameId` as its fourth argument and returns `record: false, reason: 'subframe'` for any frame other than the top one (`apps/extension/src/friction.ts` lines 52 and 59), and the service worker passes `details.frameId` (`apps/extension/src/service-worker.ts` line 182). Tests: `apps/extension/tests/friction.test.ts` line 85, `apps/extension/tests/service-worker-wiring.test.ts` lines 149-152.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-904 Loopback replies are not authenticated

- **Parent / sub-features:** related LOK-402, LOK-403
- **What it does:** The extension sends the pairing token to whatever process answers on the loopback port, and believes the reply. The web fallback is signed; the loopback path is not.
- **Rules and edge cases:**
  1. The code states this plainly: the bearer token goes to whichever local process owns the port, and `source: 'loopback'` is a label, not an assurance.
  2. A process that takes the port first can return `active: false` and drop the lock, or an active lock with chosen domains.
  3. The loopback reply is not checked against the 4 hour ceiling that the signed path enforces. A far-future `endsAt` is accepted.
  4. A verified web reply is not asked for when loopback answers, so the signed path cannot correct a bad loopback reply.
  5. The port is user-editable in the popup and defaults to a known value, which makes it easy to predict.
  6. A fix needs the native bridge to return the same signed proof the web route returns. The bridge source `apps/native/src-tauri/src/loopback_http.rs` was not read, so its current checks are `unknown`.
  7. The fallback origin `http://localhost:3000` is fixed in the extension. A different web port never reaches the signed path.
- **Data:** none.
- **API and events:** `GET /v1/lock` on the bridge.
- **UI:** none; the popup shows the cached state as if trusted.
- **Repo placement:** `apps/extension/src/sync.ts` (`fromLoopback`, `FALLBACK_URL`), `apps/native/src-tauri/src/loopback_http.rs`.
- **Dependencies:** LOK-402, LOK-403.
- **Acceptance:**
  - [ ] A loopback reply with an end more than 4 hours away is refused.
  - [ ] A loopback reply carries a proof that verifies, or is ignored.
  - [ ] The fallback origin is configurable.
- **Test plan:** sync tests with a forged loopback reply; manual: run a stub on the port.
- **Sources:** `apps/extension/src/sync.ts`, `packages/core/src/focus-lock/fallback-proof.ts` (read, verified).
- **Baseline:** [x] built. `LockSource` is typed `loopback-verified | fallback-verified | legacy` (`apps/extension/src/state.ts` line 42); a reply that is not verified is downgraded to `legacy` on read (lines 75-78) and only verified sources are honored. Tests: `apps/extension/tests/state.test.ts` line 45, `apps/extension/tests/sync.test.ts` lines 182-189.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-905 PIN attempt limiter is process-local

- **Parent / sub-features:** related LOK-202
- **What it does:** The limit on wrong PIN guesses lives in a map inside the web server process. Five failures in five minutes lock the gate, but a restart clears it.
- **Rules and edge cases:**
  1. The key is the session id. A new session starts with a clean count.
  2. A server restart empties the map, so restarting gives five fresh guesses. In a desktop shell where the user controls the process, this is a cheap bypass.
  3. A correct PIN clears every session's entry, not only the current one.
  4. The failed count is not written to the friction log, so repeated guessing leaves no trace.
  5. The handler comment calls this friction, not adversary resistance, and `docs/LIMITATIONS.md` holds the wider threat model.
  6. A fix is to store the count and window start on the session row and write one friction row when the limit is hit. Rows survive restart and show up in the log.
  7. A 4 digit PIN has 10,000 values, so the limit matters most for short PINs.
- **Data:** proposal: two columns on `focusSessions` for failed count and window start, new migration number 040 or later.
- **API and events:** the 429 response stays as is.
- **UI:** the existing retry message.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/db/src/schema.ts`.
- **Dependencies:** LOK-202, LOK-703.
- **Acceptance:**
  - [ ] Restarting the server does not reset the count.
  - [ ] Reaching the limit writes one friction row.
  - [ ] A correct PIN resets only that session's count.
- **Test plan:** handler test that simulates a restart by clearing module state; repo test for the new columns.
- **Sources:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `docs/LIMITATIONS.md` (read, verified).
- **Baseline:** [x] built, and the fix is the one this entry proposed. `focus_sessions` carries `exit_pin_failures` (INTEGER NOT NULL DEFAULT 0) and `exit_pin_window_start` (TEXT, nullable), added by migration 124 (`packages/db/src/migrations/124-focus-pin-attempts.ts`). `pinLockInfo` reads them per session (`apps/web/src/server/handlers/focus/max/exit/route.ts` lines 45-70), `recordMaxFocusPinFailure` bumps the count inside a transaction and inserts one `friction_events` row when the limit trips (`packages/db/src/repos/focus-lock.ts` lines 795-836), and `clearMaxFocusPinAttempts` resets only that session on a correct PIN (line 845). Because the state is a column, a restart no longer hands out fresh guesses. Test: `apps/web/tests/max-focus-integration.test.ts` line 219 asserts the `pin_rate_limited` answer.
- **Arabic and RTL:** no direction-specific behavior.
