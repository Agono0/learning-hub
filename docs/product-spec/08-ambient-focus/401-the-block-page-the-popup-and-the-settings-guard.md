# 08.401 Ambient focus: the block page, the popup and the settings guard

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The files are `apps/extension/src/blocked.html`, `apps/extension/src/popup.ts` with `popup.html`, the tab guard in `apps/extension/src/service-worker.ts`, the rules from `buildDnrRules` in `packages/core/src/focus-lock/index.ts`, and the permissions in `apps/extension/src/manifest.json`. Sync is AMB-39900 and the attempt report is AMB-40000.

### AMB-40100 A block page that says the same thing for every reason

- **Parent / sub-features:** child of AMB-39900, children AMB-40100.1 (the words), AMB-40100.2 (the reason), AMB-40100.3 (limits)
- **What it does:** Records that one fixed page shows for two different blocks, and sets what each says.
- **Rules and edge cases:**
  - 1. The page title is "Max Focus, Site Blocked" and the heading is "Stay with your flow", as the file has it.
  - 2. A block of a site shows the words about the shielded destination and a button back to the app.
  - 3. A block of the extensions or settings page, which the service worker sends with `?reason=settings`, says why: the browser's own settings are shut while the lock runs.
  - 4. The page reads the `reason` word from its own address and treats any other value as the site block.
  - 5. The page shows the time the lock ends, read from the stored lock.
  - 6. The page has no script today, and a script must be an extension file, since a page of the extension cannot run inline script under its default policy.
  - 7. A test opens the page with `?reason=settings` and finds the settings words.
- **Data:** the reason in the address and the stored lock.
- **API and events:** none.
- **UI:** the block page; states: site, settings.
- **Repo placement:** `apps/extension/src/blocked.html`.
- **Dependencies:** AMB-39901.
- **Acceptance:**
  - [ ] Site words kept.
  - [ ] Settings words added.
  - [ ] Unknown reason is a site block.
  - [ ] End time shown.
  - [ ] Script is a file.
- **Test plan:** manual script (open the page with each reason), unit (the reason parser).
- **Sources:** `apps/extension/src/blocked.html`, `apps/extension/src/service-worker.ts`.
- **Baseline:** `[x]` the service worker sends `blocked.html?reason=settings` for a settings tab; `[ ]` the page has one fixed text, no script tag and no use of the `reason` word, so the settings block reads as a site block, at commit 37105ab.
- **Arabic and RTL:** The page is `lang="en"` and fixed to left to right, so it needs a language and a direction from the browser.

### AMB-40101 A button back to a fixed address

- **Parent / sub-features:** child of AMB-40100, children AMB-40101.1 (the link), AMB-40101.2 (the port), AMB-40101.3 (limits)
- **What it does:** Records that the way back is a fixed address, and sets how it follows the app the person runs.
- **Rules and edge cases:**
  - 1. The button text is "Return to Learning HUB" and it opens `http://localhost:3000/focus`, as the file has it.
  - 2. A person running the app on another port or through the native shell reaches a wrong address.
  - 3. The page offers the address of the backend that last answered, kept with the stored lock.
  - 4. When none is known the button is shown as a plain text line saying to open the app.
  - 5. Loopback is always allowed by the rules, so the way back is never blocked.
  - 6. The link opens in the same tab, so Back returns to the blocked address and not to a loop.
  - 7. A test stores another port and finds the button using it.
- **Data:** the last good backend.
- **API and events:** none.
- **UI:** the button; states: known, unknown.
- **Repo placement:** `apps/extension/src/blocked.html` and `apps/extension/src/sync.ts`.
- **Dependencies:** AMB-40100.
- **Acceptance:**
  - [ ] Fixed address replaced.
  - [ ] Port followed.
  - [ ] Unknown handled.
  - [ ] Loopback never blocked.
  - [ ] Same tab.
- **Test plan:** manual script (run the app on 3001 and open the page), unit (the address builder).
- **Sources:** `apps/extension/src/blocked.html`, `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` the page link is the fixed `http://localhost:3000/focus` and `buildDnrRules` allows `localhost` and `127.0.0.1` at priority 2; `[ ]` the page takes no port from storage, at commit 37105ab.
- **Arabic and RTL:** The button text is translated.

### AMB-40102 The popup that shows only two states

- **Parent / sub-features:** child of AMB-40100, children AMB-40102.1 (the status), AMB-40102.2 (the form), AMB-40102.3 (limits)
- **What it does:** Records what the popup shows and saves, and sets what it should say about where the lock came from.
- **Rules and edge cases:**
  - 1. The status is "Active Lockdown" when the stored lock is active and not ended, else "Idle", as `isLockActive` decides.
  - 2. An active lock shows its end as a local time of day, and a lock ending tomorrow shows the date as well.
  - 3. The popup also shows the lock source in plain words: from the app, verified from the web, or cached from an older version.
  - 4. The "friction" badge reads "active" or "off" and shows the same state as the status, so it is a second label for one fact.
  - 5. Saving writes the trimmed token and a normalized port, and clears the field's bad port to the default.
  - 6. A saved message shows for 2 seconds.
  - 7. A test stores a legacy lock and finds the cached wording.
- **Data:** the stored token, port and lock.
- **API and events:** none.
- **UI:** the popup; states: idle, active, saved.
- **Repo placement:** `apps/extension/src/popup.ts`.
- **Dependencies:** AMB-39902.
- **Acceptance:**
  - [ ] Two states by `isLockActive`.
  - [ ] End shown with a date if needed.
  - [ ] Source shown.
  - [ ] Token trimmed and port normalized.
  - [ ] Saved message 2 seconds.
- **Test plan:** unit (the popup logic with stored states), manual script (open the popup in each state).
- **Sources:** `apps/extension/src/popup.ts`, `apps/extension/src/state.ts`.
- **Baseline:** `[x]` the popup shows "Active Lockdown" or "Idle" through `isLockActive`, sets the friction badge to "active" or "off", writes `pairingToken` and the normalized `loopbackPort` and hides the saved message after 2000 ms; `[ ]` the end shows `toLocaleTimeString()` only and no source line, at commit 37105ab.
- **Arabic and RTL:** The popup text and time follow the browser language.

### AMB-40103 The settings guard and its gaps

- **Parent / sub-features:** child of AMB-40100, children AMB-40103.1 (the guard), AMB-40103.2 (the gaps), AMB-40103.3 (limits)
- **What it does:** Records how the extension keeps the person from switching it off in a lock, and states what that guard cannot do.
- **Rules and edge cases:**
  - 1. A tab that moves to `chrome://extensions`, `edge://extensions` or an address containing `chrome://settings` is sent to the block page when the lock is active, as the listener does.
  - 2. The check uses the stored lock only, with no network, so it also works with both sources down.
  - 3. Other browsers' extension pages, such as `brave://extensions`, are not in the list, and the spec lists them as a gap.
  - 4. A person who disables the extension in the browser's menu or uses another browser or profile is not stopped, which the spec states plainly.
  - 5. The listener reads the tab address change only, so an address typed and loaded before the lock started is not caught.
  - 6. The guard is stated as a nudge for a person who asked for it, and never as a security promise.
  - 7. A test moves a tab to the extensions page in a lock and finds it redirected.
- **Data:** the stored lock.
- **API and events:** `chrome.tabs.onUpdated`.
- **UI:** the block page with the settings reason.
- **Repo placement:** `apps/extension/src/service-worker.ts`.
- **Dependencies:** AMB-40100.
- **Acceptance:**
  - [ ] Three addresses guarded.
  - [ ] Works offline.
  - [ ] Gaps stated.
  - [ ] No security promise.
  - [ ] Redirect test passes.
- **Test plan:** wiring test in `apps/extension/tests/service-worker-wiring.test.ts` (a tab update in a lock), manual script (open the extensions page in a lock).
- **Sources:** `apps/extension/src/service-worker.ts`.
- **Baseline:** `[x]` the listener checks `chrome://extensions`, `edge://extensions` and `chrome://settings` and calls `chrome.tabs.update` with the block page when the stored lock is active and not ended; `[ ]` it matches those prefixes only, and the rest are this spec's reading of the code, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-40104 Limits of the block page and popup

- **Parent / sub-features:** child of AMB-40100, children AMB-40104.1 (the limits), AMB-40104.2 (the rules), AMB-40104.3 (checks)
- **What it does:** Holds the limits of what the rules block and what the extension asks the browser for.
- **Rules and edge cases:**
  - 1. The rules redirect top level navigations only, with `urlFilter` `|http*` and resource type `main_frame`, so frames, images and scripts of a blocked site load inside an allowed page.
  - 2. YouTube domains are always allowed by `DEFAULT_ALLOWED_DOMAINS`, so a lock never blocks them, and the spec states it where the allowlist is explained.
  - 3. Allow rules are priority 2 and the redirect is priority 1, and a rule id of 999999 is the redirect.
  - 4. The alarm that syncs runs every half minute, so a lock that begins is applied within about 30 seconds unless the app pushes it.
  - 5. The alarm is created on install only, and the spec checks that a browser restart keeps it.
  - 6. The extension asks for `<all_urls>`, which lets it see every address, and it sends only the blocked domain onward.
  - 7. A test builds the rules for two domains and finds seven allow rules (two domains, four defaults, loopback) and one redirect.
- **Data:** none new.
- **API and events:** `chrome.alarms`.
- **UI:** none.
- **Repo placement:** `apps/extension/src/service-worker.ts` and `packages/core/src/focus-lock/index.ts`.
- **Dependencies:** AMB-40103.
- **Acceptance:**
  - [ ] Top level only stated.
  - [ ] YouTube stated.
  - [ ] Priorities kept.
  - [ ] Half minute delay stated.
  - [ ] Alarm after restart checked.
- **Test plan:** unit (`buildDnrRules` counts), manual script (restart the browser in a lock and wait a minute).
- **Sources:** `packages/core/src/focus-lock/index.ts`, `apps/extension/src/service-worker.ts`, `apps/extension/src/manifest.json`.
- **Baseline:** `[x]` `buildDnrRules` gives allow rules at priority 2 for each domain, the defaults and loopback, and one redirect at priority 1 for `main_frame`, and the service worker creates the alarm with `periodInMinutes: 0.5` in `onInstalled`; `[ ]` the alarm is not created again in `onStartup`, and whether Chrome keeps it across a restart was not checked here, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
