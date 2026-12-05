# 15.26 Member sessions and devices

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the sign-in surfaces a member can see and act on: their own active sessions, signing out remotely, and what an admin can do about a member's sessions. Members and roles are `04-admin-and-workspace-controls.md` (ADX-001, ADX-002); suspension is `19-suspension-and-legal-hold.md` (SUS entries); audit is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- No session or device table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder. The sign-in mechanism itself is outside area 15; this file owns listing and ending sessions, not issuing them.
- ADX-001 owns the member list an admin can act on; this file adds the session surface per member, and states where the admin's power stops.
- SUS-001 owns suspending a member; ending sessions is a consequence suspension already triggers, and this file references that instead of re-owning it.

### DVC-001 A member sees their own sessions with enough to recognize each one

- **Parent / sub-features:** root of 15.26. Children DVC-002 (signing out remotely), DVC-003 (what an admin can do).
- **What it does:** Each member can list their own active sessions with the device, the place, the sign-in time and the current one marked, so an unfamiliar row is recognizable at a glance.
- **Rules and edge cases:**
  - 1. Each row shows a device description, an approximate place, the sign-in time and the last activity time, and the current session is marked, so the member never signs themselves out by mistake.
  - 2. The place is approximate and the screen says how it is derived and how wrong it can be, because a precise-looking guess that is wrong scares people more than an honest approximation.
  - 3. The list is live: a session ended anywhere disappears on the next load, and the list never shows ended sessions as if active.
  - 4. A session the member does not recognize has its own stated path on the row: sign it out, then change the password, and the row links both, because listing a stranger without a remedy is half a feature.
  - 5. The list shows only the member's own sessions; no member can see another's, and an admin's view (DVC-003) is a different surface with its own rules.
  - 6. A test signs in twice and asserts both rows show with the current one marked.
  - 7. A test ends a session elsewhere and asserts it leaves the list on reload.
  - 8. A test asserts another member's sessions are unreachable.
- **Data:** `sessions(id, member_id, device_desc, approx_place, signed_in_at, last_active_at, ended_at)` (`new`), migration number placeholder.
- **API and events:** `GET /api/me/sessions` (`new`). No new events.
- **UI:** the sessions list in account settings.
- **Repo placement:** web route (`new`), core `packages/core/src/auth/sessions.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001.
- **Acceptance:**
  - [ ] Each row has device, approximate place, sign-in and last-active times.
  - [ ] The current session is marked.
  - [ ] The place derivation and its error are stated.
  - [ ] Ended sessions vanish from the list.
  - [ ] An unfamiliar row links sign-out and password change.
  - [ ] Members see only their own.
- **Test plan:** a two-session test; an ended-session test; an isolation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no session table exists.
- **Arabic and RTL:** The list is translated and mirrors; times use the locale's format.

### DVC-002 Signing out a session is immediate, and signing out everywhere keeps the current one by choice

- **Parent / sub-features:** DVC-001. Children DVC-002.1 (one session), DVC-002.2 (all sessions).
- **What it does:** The member can end any of their sessions immediately, or end all of them with a stated choice about the current one, and both actions confirm in plain words what just happened.
- **Rules and edge cases:**
  - 1. Ending one session takes effect at once: that session's next request is refused, and the confirmation says the device is signed out.
  - 2. Ending all sessions asks whether to keep the current one, and states the consequence of each choice in one line, because the right answer differs between "tidy up" and "someone else is in my account".
  - 3. Ending all sessions does not change the password, and the confirmation for the worried case says signing out is not enough and links the password change, because a stolen password outlives any session purge.
  - 4. Every end action writes an audit row with whose session, which one, and who ended it (PRM-040).
  - 5. An ended session's refresh is refused the same way, so a session cannot resurrect itself from a stored token.
  - 6. A test ends a session and asserts its next request and its refresh are both refused.
  - 7. A test ends all sessions keeping the current and asserts only the others die.
  - 8. A test asserts the worried-case confirmation links the password change.
- **Data:** the session row's `ended_at` (DVC-001).
- **API and events:** `POST /api/me/sessions/:id/end`, `POST /api/me/sessions/end-all` (`new`). Events `session.ended`.
- **UI:** the end actions and confirmations.
- **Repo placement:** core `packages/core/src/auth/sessions.ts` (`new`), tests (`new`).
- **Dependencies:** DVC-001, PRM-040.
- **Acceptance:**
  - [ ] Ending is immediate for requests and refresh.
  - [ ] End-all asks about the current session with both consequences stated.
  - [ ] The worried case links the password change and says why.
  - [ ] Every end is audited.
- **Test plan:** an immediate-end test; a keep-current test; a refresh test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no end action exists.
- **Arabic and RTL:** The confirmations are translated.

### DVC-003 An admin can end a member's sessions, and that is the whole of the power

- **Parent / sub-features:** DVC-001. Children DVC-003.1 (the action), DVC-003.2 (the limits).
- **What it does:** From the member list (ADX-001) an admin can end all of a member's sessions with a stated reason; the admin never sees session details beyond counts and can never act as the member.
- **Rules and edge cases:**
  - 1. The admin's action is end-all for that member, with a reason typed at confirmation; there is no per-session pick, because an admin's need is "this person is out now", not session curation.
  - 2. The admin sees the member's active session count and last activity time, never places or devices, because an admin needs to know whether the ending worked, not where the member is.
  - 3. Ending a member's sessions writes an audit row with the admin, the member, the reason and the count ended, and the member is notified by email that an admin signed them out, with the workspace named.
  - 4. Ending sessions does not suspend the member; suspension is SUS-001's own action with its own consequences, and the admin screen keeps the two separate and says how they differ.
  - 5. An admin cannot end the last owner's sessions without the ownership-transfer path (ADX-004), because that would strand the workspace; the screen refuses and names the path.
  - 6. A test ends a member's sessions and asserts the count, the audit row and the member's email.
  - 7. A test asserts the admin never sees places or devices.
  - 8. A test tries to end the last owner's sessions and asserts the refusal names the transfer path.
- **Data:** the session rows (DVC-001) and the audit row (PRM-040).
- **API and events:** `POST /api/workspaces/:id/members/:id/sessions/end-all` (`new`). Events `member.sessions.ended_by_admin`.
- **UI:** the admin action on the member row.
- **Repo placement:** core `packages/core/src/auth/sessions.ts` (`new`), tests (`new`).
- **Dependencies:** DVC-001, DVC-002, ADX-001, ADX-004, SUS-001, PRM-040.
- **Acceptance:**
  - [ ] End-all only, with a typed reason.
  - [ ] The admin sees counts and times, never places or devices.
  - [ ] The audit row and the member email both happen.
  - [ ] The action stays separate from suspension, with the difference stated.
  - [ ] The last owner is refused with the transfer path named.
- **Test plan:** an end-all test; a visibility test; a notification test; a last-owner test.
- **Sources:** our design.
- **Baseline:** `[ ]` no admin session action exists.
- **Arabic and RTL:** The admin screen and the member email are translated.
