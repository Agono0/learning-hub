# 19.22 What a focus session can and cannot enforce

**Status:** reachable - `packages/core/src/focus-lock/index.ts` exists and the import graph reaches it; `packages/core/tests/focus-lock-tiers.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-283 (a light mode for someone who cannot use a lock) and PLN-240..247. Grounded in `packages/core/src/focus-lock/index.ts` (`DEFAULT_ALLOWED_DOMAINS`, `SYSTEM_ALLOWED_APPS`, `normalizeDomain`, `isDomainAllowed`, `normalizeExeName`, `isAppAllowed`, `DnrRule`, `buildDnrRules`, `ExitGateState` with `locked`, `cooldown`, `can_confirm` and `ended`, `exitGate`, `maxFocusStartSchema`, `FOCUS_TIERS`, `focusLockStatusSchema`, `focusExitActionSchema` and `focusAllowlistInputSchema`) and in `packages/core/src/focus-lock/tiers.ts` (`TIER_REQUIREMENTS` mapping each tier to platform permission names and `TIER_STRENGTH`). This file states the enforcement honestly: a lock on one device is not a lock on a person's attention, and the limits are written down rather than implied.

### PLN-302 Four tiers, and what each one actually enforces

- **Parent / sub-features:** PLN-283, area 19. Children PLN-303 (allowlist), PLN-306 (limits).
- **What it does:** A session runs at the strongest tier the device can support, and the person sees which one before starting.
- **Rules and edge cases:**
  - 1. The tiers are exactly `owner`, `accessibility`, `windows-admin` and `windows-basic`, per `FOCUS_TIERS`, in that strength order.
  - 2. Each tier's requirement list comes from `TIER_REQUIREMENTS`: `owner` needs `device_owner`, `lock_task` and `device_admin`; `accessibility` needs `device_admin`, `accessibility_service` and `overlay`; `windows-admin` needs `keyboard_hook` and `elevation`; `windows-basic` needs `keyboard_hook`.
  - 3. The pre-session screen shows the tier that will run, the permissions it needs, and which of them are missing.
  - 4. A person can choose a weaker tier deliberately, and the screen states what that tier does not enforce.
  - 5. A permission name is matched case-insensitively and trimmed, because the native layers report platform casing, per `tiers.ts`.
  - 6. A session never starts at a tier whose required permissions are all absent; it offers the strongest reachable tier instead.
  - 7. The web build has no tier beyond the extension bridge, and the screen says so rather than showing an unavailable tier.
  - 8. A test asserts the tier chosen for each combination of granted permissions, and a test asserts a weaker choice is honoured and its gap is stated.
- **Data:** none beyond the session row.
- **API and events:** the existing session start path. Events: `session.tier.chosen` (`new`).
- **UI:** the pre-session tier line.
- **Repo placement:** `packages/core/src/focus-lock/tiers.ts` (exists).
- **Dependencies:** PLN-283.
- **Acceptance:**
  - [ ] Tiers and requirements come from the constants.
  - [ ] The chosen tier and missing permissions are shown.
  - [ ] A weaker tier states what it does not enforce.
  - [ ] A tier with no permissions is never started.
- **Test plan:** the tier-selection table test; a weaker-choice test; a web-build test.
- **Sources:** `packages/core/src/focus-lock/tiers.ts:28` (`TIER_REQUIREMENTS`), `:36` (`TIER_STRENGTH`), `packages/core/src/focus-lock/index.ts:267` (`FOCUS_TIERS`).
- **Baseline:** `[x]` the tier matrix and the union exist.
- **Arabic and RTL:** The tier line mirrors and each permission is explained in a short sentence rather than a system name alone.

### PLN-303 The allowlist: one normalisation for a domain and an app name

- **Parent / sub-features:** PLN-302. Children PLN-304 (exit gate).
- **What it does:** A session allows a stated list of sites and apps, and the matching uses one normalisation so `www.` and a path do not slip past a rule.
- **Rules and edge cases:**
  - 1. A domain is normalised by `normalizeDomain` before comparison, and `isDomainAllowed` is the only check used.
  - 2. An executable name is normalised by `normalizeExeName` from a path, and `isAppAllowed` is the only check used.
  - 3. The default lists are `DEFAULT_ALLOWED_DOMAINS` and `SYSTEM_ALLOWED_APPS`, and a person's own additions sit on top rather than replacing them.
  - 4. The allowlist input is validated by `focusAllowlistInputSchema`, so a malformed entry is refused before a session starts rather than ignored during one.
  - 5. A subdomain matches its parent only when the parent is listed without a leading `www.`, and the rule is stated in the editor.
  - 6. An app added by path is stored by its executable name, so a moved file does not silently fall out of the list without the editor showing it.
  - 7. The editor shows what each entry will match, with an example host or executable, so a person can see the effect before starting.
  - 8. A test normalises `WWW.Example.com/path` and asserts it matches `example.com`, and a test asserts an unlisted subdomain does not match a listed sibling.
- **Data:** the existing allowlist storage; no new table.
- **API and events:** `POST /api/focus/allowlist`. Events: none.
- **UI:** the allowlist editor.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (exists).
- **Dependencies:** PLN-302.
- **Acceptance:**
  - [ ] One normalisation per domain and per app.
  - [ ] Defaults are additive.
  - [ ] A malformed entry is refused before the session.
  - [ ] The editor shows what each entry matches.
- **Test plan:** the case-and-path normalisation test; a sibling-subdomain test; a schema-refusal test.
- **Sources:** `packages/core/src/focus-lock/index.ts:15` (`DEFAULT_ALLOWED_DOMAINS`), `:40` (`normalizeDomain`), `:58` (`isDomainAllowed`), `:86`, `:98`, `:322`.
- **Baseline:** `[x]` the functions and the schema exist.
- **Arabic and RTL:** The editor mirrors; a domain stays Latin and is never mirrored.

### PLN-304 The exit gate, and why leaving is not one tap

- **Parent / sub-features:** PLN-303. Children PLN-307 (urgent exit).
- **What it does:** Leaving a locked session passes through stated states, so a moment of weakness costs a deliberate act rather than a tap.
- **Rules and edge cases:**
  - 1. The states are `locked`, `cooldown`, `can_confirm` and `ended`, per `ExitGateState`, and no other state exists.
  - 2. `exitGate` decides the transition from the elapsed time and the request, and the UI renders the returned state rather than its own logic.
  - 3. The cooldown length is stated before the session starts, so the person knows what leaving will cost.
  - 4. A confirmed exit ends the session and is recorded as ended early, per PLN-307, not as abandoned.
  - 5. The exit action set is the discriminated union `focusExitActionSchema`, so an action the app does not know is refused rather than ignored.
  - 6. Nothing in the gate blocks an emergency call, an alarm or a system dialog, and the session pauses rather than fighting the platform.
  - 7. The gate is identical at every tier, and a stronger tier does not add a longer cooldown.
  - 8. A test walks the four states with a fake clock and asserts each transition, and a test sends an unknown action and asserts a refusal.
- **Data:** the session row's exit state (`proposal`).
- **API and events:** the session exit path. Events: `session.exit.confirmed` (`new`).
- **UI:** the exit sheet.
- **Repo placement:** `packages/core/src/focus-lock/index.ts:194` (exists).
- **Dependencies:** PLN-303.
- **Acceptance:**
  - [ ] Four states only, and the UI renders the returned one.
  - [ ] The cooldown is stated before starting.
  - [ ] A confirmed exit is recorded as ended early.
  - [ ] An emergency is never blocked.
- **Test plan:** the four-state walk; an unknown-action test; an emergency-pause test.
- **Sources:** `packages/core/src/focus-lock/index.ts:194` (`ExitGateState`), `:206` (`exitGate`), `:297` (`focusExitActionSchema`).
- **Baseline:** `[x]` the gate exists; the pre-session statement of the cooldown does not.
- **Arabic and RTL:** The sheet mirrors and the cooldown is stated as a duration.

### PLN-305 A redirect and a rule, and what the browser extension can stop

- **Parent / sub-features:** PLN-304. Children PLN-306.
- **What it does:** The extension blocks the sites a session does not allow, and the file states what a declarative rule can and cannot catch.
- **Rules and edge cases:**
  - 1. Rules are built by `buildDnrRules` into `DnrRule` values, and the same builder is used everywhere rather than hand-written rule objects.
  - 2. A redirect from an allowed host to a blocked one is caught by the blocked rule, because blocking is by destination rather than by the link that was clicked.
  - 3. A site served from a different host than its name suggests is not caught by a name-based rule, and the file says so.
  - 4. The extension can be disabled by the person, and the app states that this is possible rather than claiming it cannot happen.
  - 5. A rule set that fails to apply leaves the session running without blocking, and the session reports that state rather than pretending the block is active.
  - 6. The rule builder is pure and takes the allowlist as an argument, so a test can assert the rules without a browser.
  - 7. A blocked page shows the app's own notice with the allowed list, not the browser's error page.
  - 8. A test builds rules for two allowed domains and asserts the blocked pattern excludes them, and a test asserts a failed apply reports the unblocked state.
- **Data:** none.
- **API and events:** the extension bridge. Events: `session.block.state` (`new`).
- **UI:** the blocked notice.
- **Repo placement:** `packages/core/src/focus-lock/index.ts:113` (exists), extension in `apps/extension/` (exists).
- **Dependencies:** PLN-304.
- **Acceptance:**
  - [ ] Rules come from one builder.
  - [ ] Blocking is by destination.
  - [ ] A disabled extension is stated as possible.
  - [ ] A failed apply reports unblocked, not blocked.
- **Test plan:** the rule-builder test; a failed-apply test; a blocked-notice test.
- **Sources:** `packages/core/src/focus-lock/index.ts:113` (`DnrRule`), `:135` (`buildDnrRules`).
- **Baseline:** `[~]` the builder exists; the unblocked state is not reported.
- **Arabic and RTL:** The blocked notice is written in both languages and mirrors.

### PLN-306 What a lock cannot do, said before the session

- **Parent / sub-features:** PLN-305, PLN-302.
- **What it does:** The file, and the pre-session screen, state the things a lock on this device does not reach, so nobody relies on it as a promise about their attention.
- **Rules and edge cases:**
  - 1. It cannot stop a second device, a tablet, a printer screen or a person's own phone, and the screen says so in one line.
  - 2. It cannot stop a virtual machine or a browser profile where the extension is not installed.
  - 3. It cannot stop a person who disables the extension or revokes a permission, per PLN-305 and PLN-308.
  - 4. It cannot detect someone else using the device, and the app makes no claim about who is studying.
  - 5. It cannot stop a native app the platform does not report by executable name, and the tier line states that limit where it applies.
  - 6. It cannot make a session effective, and the app does not present a completed locked session as proof of study.
  - 7. The statement is on the pre-session screen, above the start action, not behind a help link.
  - 8. A test asserts the statement is rendered before the start action, and a test asserts no copy in the session claims that attention is guaranteed.
- **Data:** none.
- **API and events:** none.
- **UI:** the statement on the pre-session screen.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** PLN-305.
- **Acceptance:**
  - [ ] The limits are named in one place before starting.
  - [ ] No guarantee of attention is claimed.
  - [ ] The statement precedes the start action.
  - [ ] A completed session is not presented as proof.
- **Test plan:** the statement-position test; a copy test for guarantee language; a second-device wording review.
- **Sources:** `packages/core/src/focus-lock/tiers.ts` (what the permissions actually reach).
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement is written in both languages and reads as plain sentences.

### PLN-307 Leaving because something happened

- **Parent / sub-features:** PLN-304, PLN-306.
- **What it does:** A person can always end a session, and an urgent exit is a stated path rather than a trick they have to find.
- **Rules and edge cases:**
  - 1. The exit path is available at every point in a session, including during the cooldown, per PLN-304.
  - 2. An exit taken through the urgent path skips the cooldown and is recorded as ended early with that reason, and no penalty applies.
  - 3. The record distinguishes an urgent exit from a confirmed exit after the cooldown, and neither is called abandonment.
  - 4. No streak, goal or badge is broken by an urgent exit, per PLN-242.
  - 5. The app does not ask for an explanation, and a note is optional.
  - 6. The session's elapsed time is recorded as it stood, so the record is honest about a short session.
  - 7. A person can end a session while the phone is locked or the screen is off, through the platform's own control where one exists, and the file states which platforms offer that.
  - 8. A test takes the urgent path and asserts no cooldown, an ended-early record with the reason, and an unchanged streak.
- **Data:** the session row's end reason (`proposal`).
- **API and events:** the session exit path. Events: `session.exit.urgent` (`new`).
- **UI:** the urgent exit action.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (exists) plus the session model.
- **Dependencies:** PLN-304, PLN-306, PLN-242.
- **Acceptance:**
  - [ ] The exit is available at every point.
  - [ ] The urgent path skips the cooldown and records its reason.
  - [ ] No streak is broken by an urgent exit.
  - [ ] Elapsed time is recorded as it stood.
- **Test plan:** the urgent-path test; a streak-unchanged test; an elapsed-time test.
- **Sources:** `packages/core/src/focus-lock/index.ts:297` (the exit action union), PLN-242.
- **Baseline:** `[~]` the exit action exists; the urgent path and its record do not.
- **Arabic and RTL:** The action mirrors and the record line states the reason as a short sentence.

### PLN-308 A permission taken away in the middle of a session

- **Parent / sub-features:** PLN-307, PLN-302.
- **What it does:** When a permission a session depends on is revoked while it runs, the session reports the weaker state rather than claiming enforcement it no longer has.
- **Rules and edge cases:**
  - 1. The session reports its state through `focusLockStatusSchema`, and a lost permission changes that state rather than being ignored.
  - 2. The screen shows a plain line when enforcement dropped, naming what stopped working.
  - 3. The session continues in the weaker state and does not end, because ending would punish a person for a platform behaviour.
  - 4. The person can end the session themselves, per PLN-307, and the record states the state it ended in.
  - 5. A restored permission does not silently restore the stronger state; the person is told the tier can be re-applied and chooses.
  - 6. The start input is validated by `maxFocusStartSchema`, so a session cannot start with a shape the enforcement layer does not understand.
  - 7. The status is written once per change, not on every tick, so a flapping permission does not flood the record.
  - 8. A test revokes a permission mid-session and asserts the status change, the plain line, and that the session did not end.
- **Data:** the session status column (`proposal`).
- **API and events:** the status channel. Events: `session.enforcement.changed` (`new`).
- **UI:** the enforcement line during a session.
- **Repo placement:** `packages/core/src/focus-lock/index.ts:272` (exists).
- **Dependencies:** PLN-307.
- **Acceptance:**
  - [ ] A lost permission changes the reported state.
  - [ ] The line names what stopped working.
  - [ ] The session continues rather than ending.
  - [ ] A restored permission does not silently upgrade.
- **Test plan:** the revoke-mid-session test; a status-write-count test; a restore-choice test.
- **Sources:** `packages/core/src/focus-lock/index.ts:272` (`focusLockStatusSchema`), `:245` (`maxFocusStartSchema`).
- **Baseline:** `[~]` the schema exists; the mid-session change is not surfaced.
- **Arabic and RTL:** The line mirrors and names the permission in a person's words rather than a system identifier.

### PLN-309 What a session does not collect

- **Parent / sub-features:** PLN-308.
- **What it does:** A focus session records that it ran and what it enforced, and nothing about what the person did on the device.
- **Rules and edge cases:**
  - 1. No browsing history, no visited URLs and no page titles are collected, and the extension reports blocked or allowed counts rather than a list.
  - 2. No keystrokes are captured, and the keyboard hook used on one platform is for blocking, not for recording.
  - 3. No screenshots and no screen recordings are taken.
  - 4. The list of apps that were blocked is not stored as a history of the person's activity; only a count per session is kept.
  - 5. The session record holds its start, end, tier, state changes and end reason, and nothing else.
  - 6. The record is kept for a stated period (`proposal`: 90 days) and then deleted, per REL-604.
  - 7. A person can delete a session record themselves, per REL-1901's partial scope.
  - 8. A test asserts no URL, page title or keystroke field exists on the session record, and a test asserts a blocked site's host is not stored.
- **Data:** the session table only.
- **API and events:** none.
- **UI:** the session history.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (exists).
- **Dependencies:** PLN-308, REL-604.
- **Acceptance:**
  - [ ] No history, keystrokes or screenshots are collected.
  - [ ] Only counts of blocked items are kept.
  - [ ] The record holds only the stated fields.
  - [ ] A person can delete their own record.
- **Test plan:** the no-url-field test; a no-host-stored test; a retention test with a fake clock.
- **Sources:** `packages/core/src/focus-lock/index.ts` (the status and start schemas), REL-604.
- **Baseline:** `[~]` the schemas hold no such fields, which is the finding; the retention rule is not stated.
- **Arabic and RTL:** The history mirrors and the counts use the user's numerals.
