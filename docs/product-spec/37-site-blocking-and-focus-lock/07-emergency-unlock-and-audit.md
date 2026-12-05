# 37.07 Emergency access, forced unlock and the audit trail

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. The lock must never stop a user from calling for help, and every way a lock ends should leave a record. The PIN exit is in `02-friction-page-and-unlock-flow.md`.

### LOK-701 Emergency dialer is always reachable

- **Parent / sub-features:** related LOK-902
- **What it does:** The phone dialer and its supporting apps stay allowed in every session on every platform. The rule is part of the data: the enforced app list is always the user's list joined with a fixed system list.
- **Rules and edge cases:**
  1. `mergeAllowlists` always adds the system packages (AOSP, Google, Samsung and Xiaomi dialers, contacts, in-call UI and the telecom server) and normalizes names to lowercase without `.exe`.
  2. An empty user list still yields the system apps. The user cannot remove them, and neither can a corrupt or hostile stored list, because the merge runs again at use time.
  3. `sessionAllowlistSchema` lowercases and de-duplicates domains and replaces apps with the merged list.
  4. The emergency tile opens the dialer through the `tel:` scheme with no number filled in. The code never hard-codes a regional emergency number.
  5. `isAppAlwaysAllowed` answers whether a package survives enforcement.
  6. Windows does not need the app list for the dialer; the code comment says the `tel:` flow is not swallowed by the hook. This was not checked against the Rust hook code here.
  7. Two exports named `SYSTEM_ALLOWED_APPS` exist and the Windows one shadows this list at the package entry (LOK-902).
- **Data:** `SessionAllowlist {domains: string[], apps: string[]}`.
- **API and events:** none.
- **UI:** an emergency dialer tile named `EmergencyDialerTile` in the code comment; its path was not located, `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/emergency.ts`, re-exported from `packages/core/src/focus-lock/index.ts`.
- **Dependencies:** LOK-802, LOK-902.
- **Acceptance:**
  - [ ] `mergeAllowlists([])` returns the full system set.
  - [ ] No user input can remove a system package from the merged list.
  - [ ] The tile opens the dialer with an empty number.
- **Test plan:** unit on the merge and the schema; manual on a device: start a lock and place a call.
- **Sources:** `packages/core/src/focus-lock/emergency.ts`, `packages/core/src/focus-lock/index.ts` (read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/emergency.ts` (rule); [ ] the tile was not found.
- **Arabic and RTL:** no direction-specific behavior in the rule. The tile label must be translated and its icon not mirrored.

### LOK-702 System-forced unlock reasons

- **Parent / sub-features:** related LOK-203
- **What it does:** Some events end a lock at once, without a PIN: a low battery, a lost watchdog, and clock tampering. Each is recorded with its own reason so the history can tell them apart from a normal finish.
- **Rules and edge cases:**
  1. Reasons are `timer`, `pin`, `battery`, `failure` and `tamper`. `forceUnlockSession` accepts only `battery`, `failure` and `tamper`, so a forced unlock cannot pretend to be a PIN exit or a natural end.
  2. Battery: unlock only when the device is not plugged in and the level is at or below the threshold, default 15 percent. A charging device never unlocks early.
  3. Junk battery readings (NaN, below 0, above 100) return false. A broken sensor never ends a session.
  4. Tamper by clock: if wall elapsed time and monotonic elapsed time differ by more than 5 seconds, the session ends with `tamper` before any other rule is checked.
  5. Tamper by permissions: a missing required permission ends the session with `tamper`; matching is case and whitespace insensitive.
  6. Ending a lock that already ended returns it unchanged, so repeated signals are safe.
  7. The native monitors that feed battery and permission readings were not read for this entry; the Windows watchdog file is `apps/native/src-tauri/src/lock_watchdog.rs`.
- **Data:** `unlockReason` and `state` on the session; `exitReason` column on `focusSessions`.
- **API and events:** none of its own. The history route is `apps/web/src/server/handlers/focus/max/history`, not read.
- **UI:** a history view showing the reason; component `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/battery.ts`, `packages/core/src/focus-lock/session.ts`, `packages/db/src/repos/focus-lock.ts` (`endMaxFocusSessionByReason`).
- **Dependencies:** LOK-703, LOK-801.
- **Acceptance:**
  - [ ] 15 percent on battery unlocks; 15 percent while charging does not.
  - [ ] A wall clock moved by 10 minutes ends the session with `tamper`.
  - [ ] A second forced unlock call leaves the first reason in place.
- **Test plan:** unit on battery, advance and force functions; manual: change the system clock during a session on a test machine.
- **Sources:** `packages/core/src/focus-lock/battery.ts`, `packages/core/src/focus-lock/session.ts`, `packages/db/src/repos/focus-lock.ts` (read, verified).
- **Baseline:** [~] core rules are built in `packages/core/src/focus-lock/session.ts`; the native feeds were not verified.
- **Arabic and RTL:** the reason labels need translation; percentages use locale digits.

### LOK-703 Friction log as the audit trail

- **Parent / sub-features:** related LOK-303, LOK-201
- **What it does:** Attempts to leave or to reach a blocked site are kept in an append-only table. The user can read the recent entries as an honest log. The log is a record, not a punishment.
- **Rules and edge cases:**
  1. Triggers accepted by `POST /api/friction` are `break_focus`, `relapse` and `distraction`. The lock itself writes `max_focus_exit` directly through the repo.
  2. `proceeded: true` with no reflection is refused with 400.
  3. `delaySec` defaults to 10 when omitted. The extension sends 0.
  4. Reflections are trimmed and an empty one is stored as null.
  5. `GET /api/friction` returns the 20 newest rows. There is no paging or filter by session in this route; `listMaxFocusExits` filters by `max_focus_exit` in the repo.
  6. Rows are only inserted. No route updates or deletes them.
  7. The tamper reason text is "permissions revoked: a, b" or the clock tamper sentence, produced by `tamperFrictionReason`. The comment says the handler logs it; the logging call was not found in the files read.
- **Data:** `frictionEvents`: `trigger`, `proceeded`, `reflection`, `sessionId`, `delaySec`, `createdAt`; no new migration.
- **API and events:** `GET/POST /api/friction`.
- **UI:** a log list in the web app; component `unknown`.
- **Repo placement:** `apps/web/src/server/handlers/friction/route.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/session.ts` (`tamperFrictionReason`).
- **Dependencies:** LOK-201, LOK-303.
- **Acceptance:**
  - [ ] Proceeding without a reflection returns 400 and writes nothing.
  - [ ] A confirmed early exit and a cancel each add one row.
  - [ ] No route changes or removes an existing row.
- **Test plan:** handler tests; repo test on exit and cancel rows; manual: exit, cancel and read the log.
- **Sources:** `apps/web/src/server/handlers/friction/route.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/session.ts` (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/friction/route.ts`.
- **Arabic and RTL:** stored reflections keep the language the user typed; the list should set direction per row from its content.
