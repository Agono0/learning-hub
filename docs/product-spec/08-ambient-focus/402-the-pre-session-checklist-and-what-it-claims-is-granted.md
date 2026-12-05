# 08.402 Ambient focus: the pre-session checklist and what it claims is granted

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-lock-tiers.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The checklist is `MaxFocusPrecheck` in `apps/web/src/components/MaxFocusPrecheck.tsx`, mounted at `apps/web/app/focus/page.tsx` line 1158, with the tiers in `packages/core/src/focus-lock/tiers.ts` (`tierChecklist`, `bestAvailableTier`, `TIER_REQUIREMENTS`) and the allowlist preview built in the page at lines 639 to 660. The allowlist presets are AMB-39400, the exit gate is AMB-39500, and the extension's own state is AMB-39900.

### AMB-40200 A Windows audit that never asks Windows

- **Parent / sub-features:** child of AMB-39600, children AMB-40200.1 (the audit), AMB-40200.2 (the check), AMB-40200.3 (limits)
- **What it does:** Records that the desktop branch writes the granted list itself, and sets what it asks the shell.
- **Rules and edge cases:**
  - 1. In the desktop shell the audit sets `granted` to `keyboard_hook` and the tier to `windows-basic` with no question to the shell, as the code does.
  - 2. The checklist then shows "Keyboard guard hooks: granted" whether or not the hook is installed.
  - 3. The audit asks the shell for the hook state, as the shell already reports `keyboardHookActive` in its session status, and shows "needed" when it is off.
  - 4. A shell that does not answer is shown as "not confirmed", and the start button stays on the confirm rule of AMB-40203.
  - 5. The elevated tier, `windows-admin`, needs `keyboard_hook` and `elevation`, and the audit lists `elevation` as needed when it is not granted.
  - 6. The audit runs once on mount, and a change while the page is open needs a reload today.
  - 7. A test stubs a shell with the hook off and finds "needed".
- **Data:** the granted list.
- **API and events:** the shell's status command.
- **UI:** the audit rows; states: granted, needed, not confirmed.
- **Repo placement:** `apps/web/src/components/MaxFocusPrecheck.tsx`.
- **Dependencies:** AMB-39600.
- **Acceptance:**
  - [ ] Hook state asked.
  - [ ] Off shown as needed.
  - [ ] No answer shown as not confirmed.
  - [ ] Elevation row listed.
  - [ ] Refresh on focus.
- **Test plan:** component test (a stub shell with the hook on, off and silent), manual script (open the page in the desktop shell).
- **Sources:** `apps/web/src/components/MaxFocusPrecheck.tsx`, `packages/core/src/focus-lock/tiers.ts`, `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` the Tauri branch sets `{ platform: 'windows', granted: ['keyboard_hook'], tier: 'windows-basic' }` and `TIER_REQUIREMENTS` lists `keyboard_hook` for `windows-basic`, and the native status call returns `keyboardHookActive`; `[ ]` the component does not call that status, at commit 37105ab.
- **Arabic and RTL:** The permission labels are translated.

### AMB-40201 A web audit that trusts a bridge it did not check

- **Parent / sub-features:** child of AMB-40200, children AMB-40201.1 (the web), AMB-40201.2 (the bridge), AMB-40201.3 (limits)
- **What it does:** Records what the web branch says about the browser extension, and sets how it uses the bridge's own record.
- **Rules and edge cases:**
  - 1. On the web the audit sets `granted` to `extension_bridge` and the tier to none, so the checklist shows the line "the browser extension is the only shield, no OS-level lock".
  - 2. The line is said even when no extension is paired, so a person with none reads that a shield exists.
  - 3. The page reads the last heartbeat time from `GET /api/focus/bridge` and says "extension seen 20 seconds ago" or "no extension seen yet".
  - 4. A heartbeat older than two sync periods, about a minute, is shown as "extension not seen lately".
  - 5. With no extension seen the start button still works, and the line says the block is not enforced in the browser.
  - 6. The pairing token is never read for this line, only the heartbeat time.
  - 7. A test returns no heartbeat and finds "no extension seen yet".
- **Data:** the last heartbeat time.
- **API and events:** `GET /api/focus/bridge`.
- **UI:** the web audit line; states: seen, stale, never.
- **Repo placement:** `apps/web/src/components/MaxFocusPrecheck.tsx`.
- **Dependencies:** AMB-40200.
- **Acceptance:**
  - [ ] Heartbeat read.
  - [ ] Never seen said.
  - [ ] Stale said.
  - [ ] Start still possible.
  - [ ] Token not read.
- **Test plan:** component test (three heartbeat states), manual script (open the page with and without the extension).
- **Sources:** `apps/web/src/components/MaxFocusPrecheck.tsx`, `apps/web/src/server/handlers/focus/bridge/route.ts`.
- **Baseline:** `[x]` the web branch sets `granted: ['extension_bridge']` and `tier: null`, the bridge route returns `lastHeartbeatAt`, and the text for the web platform names the extension as the only shield; `[ ]` the component never calls the bridge route, at commit 37105ab.
- **Arabic and RTL:** The times use the reader's locale.

### AMB-40202 A preview built twice

- **Parent / sub-features:** child of AMB-40200, children AMB-40202.1 (the preview), AMB-40202.2 (the server), AMB-40202.3 (limits)
- **What it does:** Records that the page builds the "what stays reachable" list itself and the server builds its own at start, and sets how they stay the same.
- **Rules and edge cases:**
  - 1. The page builds the list from the default domains, the chosen preset's domains and the extra domains, each normalized and without blanks, as lines 639 to 649 do.
  - 2. The app list comes from the preset's apps and the extra apps, with `normalizeExeName`.
  - 3. The server adds the default domains again when it builds the lock, as `focus-lock.ts` does at the places that read `DEFAULT_ALLOWED_DOMAINS`.
  - 4. The page shows the list the server returned for a lock it began, and a test asserts both lists are equal for the same input.
  - 5. A domain the preview shows and the lock does not carry is a bug and is checked by that test.
  - 6. An empty list reads "No extras selected yet", though the defaults are always in it, so the text is for the extras only.
  - 7. A test selects a preset and two extras and finds the same set from both builders.
- **Data:** the allowlist.
- **API and events:** `POST /api/focus/max`.
- **UI:** the chips; states: with apps, without, empty.
- **Repo placement:** `apps/web/app/focus/page.tsx` and `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** AMB-39400.
- **Acceptance:**
  - [ ] Page list as built.
  - [ ] App list normalized.
  - [ ] Both lists equal in a test.
  - [ ] Mismatch is a bug.
  - [ ] Empty text for extras.
- **Test plan:** unit (both builders with the same input), manual script (start a block and compare the chips with the stored lock).
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the page builds `precheckDomains` and `precheckApps` with `Set`, `normalizeDomain` and `normalizeExeName`, and the repo adds `DEFAULT_ALLOWED_DOMAINS` where it builds domains; `[ ]` the empty text shows when both lists are empty, which cannot happen on the domain side since the defaults are present, at commit 37105ab.
- **Arabic and RTL:** The chip text is a domain, shown left to right.

### AMB-40203 One confirm that gates the start

- **Parent / sub-features:** child of AMB-40200, children AMB-40203.1 (the confirm), AMB-40203.2 (the words), AMB-40203.3 (limits)
- **What it does:** Records the single confirm and what it says about how long the lock holds.
- **Rules and edge cases:**
  - 1. The start button is disabled until the confirm is on, or while a start call is pending, as the button props do.
  - 2. The confirm reads "this device stays locked until the timer ends or the 4-hour cap", with 4 hours written in the text.
  - 3. The 4 hours come from `MAX_FOCUS_HARD_CAP_MINUTES`, which is 240, so the text reads the constant and does not repeat it.
  - 4. The confirm does not say that an exit with a PIN is possible, and a line below it says it, in the words of AMB-39500.
  - 5. The confirm is off at each visit and is turned off again after a start, so a second block asks again.
  - 6. Turning it on is the person's own act, and nothing turns it on for them.
  - 7. A test starts a block and finds the confirm off after.
- **Data:** the confirm state in the page.
- **API and events:** none.
- **UI:** the toggle and the start button; states: off, on, pending.
- **Repo placement:** `apps/web/src/components/MaxFocusPrecheck.tsx` and `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-40201.
- **Acceptance:**
  - [ ] Start gated.
  - [ ] Hours from the constant.
  - [ ] PIN exit said.
  - [ ] Confirm reset after a start.
  - [ ] Never set for the person.
- **Test plan:** component test (the button with the confirm off and on), unit (the text from the constant).
- **Sources:** `apps/web/src/components/MaxFocusPrecheck.tsx`, `apps/web/app/focus/page.tsx`, `packages/core/src/focus-lock/session.ts`.
- **Baseline:** `[x]` the button has `disabled={startMaxSessionMutation.isPending || !precheckConfirmed}`, the state starts false, and `MAX_FOCUS_HARD_CAP_MINUTES` is 240; `[ ]` the label holds "4-hour" as typed text, and whether the page turns the confirm off after a start was not read, at commit 37105ab.
- **Arabic and RTL:** The hours are written in the reader's digits.

### AMB-40204 Limits of the checklist

- **Parent / sub-features:** child of AMB-40200, children AMB-40204.1 (the limits), AMB-40204.2 (the android), AMB-40204.3 (checks)
- **What it does:** Holds the limits of the checklist and the Android branch.
- **Rules and edge cases:**
  - 1. On Android with the device owner role the granted list is `device_owner`, `lock_task` and `device_admin`, and the best tier follows from `bestAvailableTier`.
  - 2. With only the admin role the list is `device_admin`, and with no answer it is empty and the tier is none.
  - 3. Before the audit has run the text reads "Checking what this device can enforce", and never a guessed tier, as the component does now.
  - 4. A tier that is not fully granted shows each row as granted or needed, using the checklist copy.
  - 5. The platform is found by the user agent and the shell flag, which a browser can fake, and the audit is a help for the person and not a check on them.
  - 6. The checklist makes no network call to a paid service.
  - 7. A test gives an admin-only device and finds the lower tier or none.
- **Data:** none stored.
- **API and events:** the device owner status.
- **UI:** the audit block; states: pending, tier, no tier.
- **Repo placement:** `apps/web/src/components/MaxFocusPrecheck.tsx`.
- **Dependencies:** AMB-40200.
- **Acceptance:**
  - [ ] Android lists as stated.
  - [ ] Pending text kept.
  - [ ] Rows granted or needed.
  - [ ] Detection limit stated.
  - [ ] Nothing paid.
- **Test plan:** component test (owner, admin, none), manual script (open the page on an Android device).
- **Sources:** `apps/web/src/components/MaxFocusPrecheck.tsx`, `packages/core/src/focus-lock/tiers.ts`.
- **Baseline:** `[x]` the Android branch builds the three granted lists by the owner status and calls `bestAvailableTier`, and the pending line shows while `audit` is null; the tier names beyond `windows-basic` and `windows-admin` are in `tiers.ts` and were not all read, at commit 37105ab.
- **Arabic and RTL:** The row labels are translated.
