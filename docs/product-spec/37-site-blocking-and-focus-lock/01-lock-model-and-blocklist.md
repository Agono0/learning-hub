# 37.01 Site blocking: lock model and domain list

**Status:** reachable - `apps/web/src/server/handlers/focus/allowlists/route.ts` exists and the import graph reaches it; `packages/core/tests/focus-lock.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. Prefix LOK is used because LCK is already taken by the app lock display entries in folder 13. The shipped model is an allowlist: everything is blocked for top-level navigation except listed domains. There is no user-editable blocklist, and this file says so where it matters.

### LOK-101 Allowlist lock model and the rule set it produces

- **Parent / sub-features:** none in this folder; children LOK-102 (matching), LOK-103 (presets and start limits)
- **What it does:** While a Max Focus session runs, the browser extension turns the session allowlist into Chrome declarativeNetRequest rules. Listed domains and their subdomains load normally. Every other top-level page load is redirected to the extension page `blocked.html`. Sub-resources (images, scripts, frames) are not blocked, only `main_frame` navigations.
- **Rules and edge cases:**
  1. `buildDnrRules` gives each allowed domain one `allow` rule at priority 2 using `requestDomains`, which also covers subdomains.
  2. One extra priority 2 rule allows `localhost` and `127.0.0.1`, so the app and the native bridge stay reachable.
  3. A single priority 1 rule with id 999999 and `urlFilter` `|http*` redirects every `main_frame` navigation to the blocked page path. Allow rules win because they have the higher priority.
  4. The four `DEFAULT_ALLOWED_DOMAINS` (youtube.com, youtu.be, ytimg.com, googlevideo.com) are always added, even when the user list is empty, so an empty allowlist still lets video learning load.
  5. Input domains are normalized and de-duplicated before rule ids are assigned, so `YouTube.com` and `https://www.youtube.com/` produce one rule.
  6. Rule ids are sequential from 1 and the catch-all is fixed at 999999. More than 999998 allowed domains would collide; the proof limit of 500 domains makes this unreachable on the signed path.
  7. A page that was already open before the lock keeps running until its next top-level navigation. The rules do not close tabs.
- **Data:** no new data. Reads `lock.domains: string[]` from `StoredLock` in `chrome.storage.local`.
- **API and events:** no route. Calls `chrome.declarativeNetRequest.updateDynamicRules`. No event is emitted.
- **UI:** the user sees `blocked.html` (LOK-601) on a blocked navigation.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (`buildDnrRules`, `DnrRule`, `DEFAULT_ALLOWED_DOMAINS`), `apps/extension/src/service-worker.ts` (`applyRules`), tests in `apps/extension/tests/extension.test.ts`.
- **Dependencies:** LOK-102, LOK-301.
- **Acceptance:**
  - [ ] An empty user list still allows the four default domains and localhost.
  - [ ] A subdomain of an allowed domain loads, a lookalike suffix such as `notyoutube.com` is redirected.
  - [ ] Only main frame navigations are redirected; the rule set has exactly one priority 1 rule.
- **Test plan:** unit on `buildDnrRules` output (ids, priorities, dedupe); manual script: start a lock, open an allowed and a blocked site, open a new tab to each.
- **Sources:** `packages/core/src/focus-lock/index.ts`, `apps/extension/src/service-worker.ts`, `apps/extension/src/blocked.html` (all read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/index.ts` `buildDnrRules`.
- **Arabic and RTL:** no direction-specific behavior in the rules. Domain labels are ASCII or punycode in the rules.

### LOK-102 Domain normalization and matching

- **Parent / sub-features:** child of LOK-101
- **What it does:** One pair of functions decides what a typed entry means and whether a hostname is allowed. The extension, the friction decision and the web start form all rely on the same matching so they cannot disagree about what is blocked.
- **Rules and edge cases:**
  1. `normalizeDomain` lowercases, trims, strips the scheme, the path, query and fragment, the port, and a leading `www.`.
  2. Credentials in the input (`user@host`) are stripped, not rejected: `normalizeDomain` drops everything up to the last `@` of the authority, so `user:pw@site.com` and `https://user:pw@www.Site.com:8443/a` both normalize to `site.com` (`packages/core/tests/focus-lock.test.ts`, "normalizes IPv6 literals and credentials"). Rejecting them at input time instead is still open and would be a copy decision, not a security one.
  3. `isDomainAllowed` matches an exact host or a host that ends in `.` plus an allowed entry, so the match respects label boundaries.
  4. Empty or whitespace entries in the allowlist are skipped, and an empty host is never allowed.
  5. Loopback (`localhost`, `127.0.0.1`, `*.localhost`) is allowed regardless of the list.
  6. The IPv6 loopback `::1` is listed as allowed in `isDomainAllowed` but the port-stripping step turns it into an empty string first, so it is refused. This is tracked as LOK-901.
  7. Internationalized names must arrive as punycode. The code does no Unicode folding.
- **Data:** none.
- **API and events:** none; pure functions exported from `@learning-hub/core/focus-lock`.
- **UI:** none directly. Input hints belong to LOK-103.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (`normalizeDomain`, `isDomainAllowed`), used by `apps/extension/src/friction.ts`.
- **Dependencies:** LOK-101.
- **Acceptance:**
  - [ ] `https://www.Example.com:8080/a?b#c` normalizes to `example.com`.
  - [ ] `evilexample.com` is not allowed when `example.com` is listed.
  - [ ] Entries with credentials are rejected or stripped to the host (currently not met).
- **Test plan:** unit table of inputs and outputs, including the credential and `::1` cases; the table doubles as a regression list for LOK-901.
- **Sources:** `packages/core/src/focus-lock/index.ts` (read, verified); a dedicated core test file was not located, path `unknown`.
- **Baseline:** [x] `packages/core/src/focus-lock/index.ts` `normalizeDomain` and
  `isDomainAllowed`. Credential and IPv6 handling, which this baseline used to call wrong, are
  both correct and pinned by tests: `packages/core/tests/focus-lock.test.ts` covers `::1`,
  `[::1]:3000` and `http://[::1]:3000/x`, and `packages/core/tests/focus-blocklist.test.ts`
  covers the credential refusal (`parseBlockEntry('user:pw@site.com')` is refused with
  `credentials`). LOK-901 in `09-lock-gaps.md` records the same finding.
- **Arabic and RTL:** domain text stays left to right. When shown inside Arabic text, wrap in a `bdi` element so punctuation does not reorder.

### LOK-103 Session allowlist presets and start limits

- **Parent / sub-features:** child of LOK-101
- **What it does:** The user starts a lock with a duration, an optional saved preset, extra domains and apps, and an optional task. The server freezes the resulting list into the session row, so later preset edits do not change a running lock.
- **Rules and edge cases:**
  1. Duration is an integer from 10 to 240 minutes and defaults to 25.
  2. `extraDomains` holds at most 100 entries of at most 255 characters, `extraApps` at most 50 of at most 100, `task` at most 500.
  3. The default domains are always merged into the frozen list by `startMaxFocusSession`.
  4. A preset is a named list with `isDefault`; name is 1 to 100 characters. Domains and apps default to empty arrays.
  5. A second start while a session is open fails with a conflict (HTTP 409). A session whose end time has already passed is closed first, so an expired lock never blocks a new one.
  6. A bad body is HTTP 400.
  7. The frozen list is what the extension syncs. Editing a preset mid-session has no effect until the next start.
- **Data:** `focusAllowlists` and `focusSessions` tables via `packages/db/src/schema.ts`; no new migration.
- **API and events:** `POST /api/focus/max`, `GET/POST /api/focus/allowlists`. No events.
- **UI:** the start form is in the web focus page; its file was not read, path `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (`maxFocusStartSchema`, `focusAllowlistInputSchema`), `apps/web/src/server/handlers/focus/max/route.ts`, `apps/web/src/server/handlers/focus/allowlists/route.ts`, `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** LOK-101.
- **Acceptance:**
  - [ ] A start with 9 or 241 minutes is rejected with 400.
  - [ ] A second start during a live lock returns 409.
  - [ ] Editing a preset after start does not change the synced domain list.
- **Test plan:** handler tests for status codes; unit on schema bounds; manual: start, edit preset, read `GET /api/focus/max`.
- **Sources:** `apps/web/src/server/handlers/focus/max/route.ts`, `apps/web/src/server/handlers/focus/allowlists/route.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/index.ts` (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/focus/max/route.ts`.
- **Arabic and RTL:** durations and counts use locale digits in the UI; the API takes plain integers.
