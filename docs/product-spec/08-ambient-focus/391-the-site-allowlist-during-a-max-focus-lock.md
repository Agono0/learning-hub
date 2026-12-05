# 08.391 Ambient focus: the site allowlist during a max focus lock

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A max focus lock that ran out while the app was closed is AMB-39000, focus lock on the ambient screen is 08.13, and the matching is `normalizeDomain` and `isDomainAllowed` in `packages/core/src/focus-lock/index.ts`.

### AMB-39100 An address typed with a path, a port or a protocol

- **Parent / sub-features:** child of AMB-39000, children AMB-39100.1 (the clean host), AMB-39100.2 (the user), AMB-39100.3 (limits)
- **What it does:** Records that `normalizeDomain` lower-cases the text, removes a protocol, then cuts at the first slash, question mark or hash, then at the first colon, then removes a leading www, and sets the host the user sees saved.
- **Rules and edge cases:**
  - 1. An allowlist entry is saved as its clean host, on the rule in AMB-39000.
  - 2. The app never saves the path or the port as part of the host, on the rule in AMB-39104.
  - 3. A user who pastes a full address sees only the host kept, on the rule in AMB-39100.
  - 4. The app never keeps a leading www on a saved host, on the rule in AMB-39100.
  - 5. A user who types capitals sees the lower case kept, on the rule in AMB-39102.
  - 6. The app never saves a blank host, on the rule in AMB-39104.
  - 7. A test of a full address with a port and a path finds the bare host, on the rule in AMB-39101.
- **Data:** the allowlist entry's own host.
- **API and events:** none.
- **UI:** the allowlist editor; states: host cleaned.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` for `normalizeDomain`.
- **Dependencies:** AMB-39000.
- **Acceptance:**
  - [ ] Clean host saved.
  - [ ] No path or port.
  - [ ] Only host kept.
  - [ ] No www.
  - [ ] No blank host.
- **Test plan:** unit (full address with port and path), manual script (paste a full address into the editor).
- **Sources:** `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` `packages/core/src/focus-lock/index.ts` strips protocol, path, port and a leading www at commit 37105ab.
- **Arabic and RTL:** The host stays left to right.

### AMB-39101 The loopback address ::1

- **Parent / sub-features:** child of AMB-39100, children AMB-39101.1 (the colon cut), AMB-39101.2 (the user), AMB-39101.3 (limits)
- **What it does:** Records that `isDomainAllowed` lists `::1` as loopback, but `normalizeDomain` cuts at the first colon and turns `::1` into an empty string, so the check returns false before the loopback test, and sets the rule that loopback is always allowed.
- **Rules and edge cases:**
  - 1. The loopback address ::1 is always allowed during a lock, on the rule in AMB-39000.
  - 2. The app never blocks the app's own connection over ::1, on the rule in AMB-39104.
  - 3. A user on a machine that resolves localhost to ::1 keeps a working app, on the rule in AMB-39101.
  - 4. The app never cuts an IPv6 address at its first colon, on the rule in AMB-39101.
  - 5. A user with a bracketed address such as [::1]:3000 has it read as loopback, on the rule in AMB-39102.
  - 6. The app never allows a non-loopback IPv6 address by this rule, on the rule in AMB-39104.
  - 7. A test of ::1 finds it allowed with an empty allowlist, on the rule in AMB-39100.
- **Data:** the checked host.
- **API and events:** none.
- **UI:** none; this is a core rule.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` for `isDomainAllowed`.
- **Dependencies:** AMB-39100.
- **Acceptance:**
  - [ ] ::1 allowed.
  - [ ] App connection kept.
  - [ ] IPv6 not cut.
  - [ ] Brackets read.
  - [ ] Others not allowed.
- **Test plan:** unit (::1 and [::1]:3000 with an empty allowlist), manual script (open the app by an IPv6 loopback address during a lock).
- **Sources:** `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/index.ts` lists `::1` but `normalizeDomain` returns an empty host for it, so the check returns false first, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39102 A subdomain and a look-alike host

- **Parent / sub-features:** child of AMB-39100, children AMB-39102.1 (the boundary), AMB-39102.2 (the user), AMB-39102.3 (limits)
- **What it does:** Records that a host matches an entry when it is equal or ends in a dot and the entry, so `notes.example.com` matches `example.com` and `badexample.com` does not, and sets what the user sees.
- **Rules and edge cases:**
  - 1. A subdomain of an allowed host is allowed, on the rule in AMB-39000.
  - 2. The app never allows a host that only ends with the same letters, on the rule in AMB-39104.
  - 3. A user who allows example.com sees its subdomains listed as covered, on the rule in AMB-39102.
  - 4. The app never treats an entry as covering a parent domain, on the rule in AMB-39102.
  - 5. A user who allows www.example.com gets example.com covered, since the www is removed, on the rule in AMB-39103.
  - 6. The app never allows a host through a user name before an at sign, on the rule in AMB-39104.
  - 7. A test of badexample.com against example.com finds it blocked, on the rule in AMB-39101.
- **Data:** the allowlist's own entries.
- **API and events:** none.
- **UI:** the allowlist editor; states: coverage shown.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` for `isDomainAllowed`.
- **Dependencies:** AMB-39100.
- **Acceptance:**
  - [ ] Subdomain allowed.
  - [ ] Look-alike blocked.
  - [ ] Coverage listed.
  - [ ] No parent cover.
  - [ ] www folded.
- **Test plan:** unit (badexample.com and notes.example.com), manual script (browse a look-alike host during a lock).
- **Sources:** `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` `packages/core/src/focus-lock/index.ts` matches on equality or a dot-prefixed suffix at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39103 A wildcard typed into an entry

- **Parent / sub-features:** child of AMB-39100, children AMB-39103.1 (the star), AMB-39103.2 (the user), AMB-39103.3 (limits)
- **What it does:** Records that `normalizeDomain` does not read a star, so an entry such as `*.example.com` stays as typed and matches no real host, and sets the rule that the editor says so.
- **Rules and edge cases:**
  - 1. An entry with a star is refused with a note that subdomains are covered already, on the rule in AMB-39000.
  - 2. The app never saves an entry that can match nothing, on the rule in AMB-39104.
  - 3. A user who types a star sees the clean entry offered, on the rule in AMB-39103.
  - 4. The app never reads a star as a wildcard on its own, on the rule in AMB-39103.
  - 5. A user who accepts the offer sees example.com saved, on the rule in AMB-39102.
  - 6. The app never silently drops the star and saves, on the rule in AMB-39104.
  - 7. A test of *.example.com finds the editor refusing it, on the rule in AMB-39101.
- **Data:** the entry's own text.
- **API and events:** none.
- **UI:** the allowlist editor; states: wildcard refused.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` for `normalizeDomain`.
- **Dependencies:** AMB-39100.
- **Acceptance:**
  - [ ] Refused.
  - [ ] Nothing dead saved.
  - [ ] Clean entry offered.
  - [ ] No wildcard reading.
  - [ ] No silent drop.
- **Test plan:** unit (star entry), manual script (type a star entry in the editor).
- **Sources:** `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/index.ts` leaves a star in the host text and so the entry matches nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39104 Limits of the site allowlist

- **Parent / sub-features:** child of AMB-39100, children AMB-39104.1 (the limits), AMB-39104.2 (the user), AMB-39104.3 (checks)
- **What it does:** Holds the limits for the allowlist, and never lets one case widen what the lock lets through.
- **Rules and edge cases:**
  - 1. The allowlist follows the limits here, on the rule in AMB-39000.
  - 2. The app never lets through more than the saved hosts and loopback, on the rule in AMB-39104.
  - 3. A reader of the spec finds the limits in plain words, on the rule in AMB-39104.
  - 4. The app never changes a limit for one session, on the rule in AMB-39100.
  - 5. A tester who hits a limit sees which one, on the rule in AMB-39101.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-39103.
  - 7. A tester who reports a limit finds it logged, on the rule in AMB-39102.
- **Data:** the allowlist's own limits.
- **API and events:** none.
- **UI:** none; this is a core rule.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` for the matching.
- **Dependencies:** AMB-39100.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Saved hosts only.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the matching).
- **Sources:** `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/index.ts` holds the matching at commit 37105ab and no rule covers its limits.
- **Arabic and RTL:** Direction independent.
