# 37.08 Device-local lock state

**Status:** reachable - `apps/web/src/server/handlers/focus/max/route.ts` exists and the import graph reaches it; `packages/core/tests/focus-lock-tiers.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. Cross-device lock display is designed in AMB-1306 (folder 08), and the loopback bridge in DSK-011 (folder 16). No shipped code syncs a lock between the user's devices: the extension talks only to the same machine. This file therefore covers what is device-local and real, and adds no sync entry.

### LOK-801 Resume after reboot or app kill

- **Parent / sub-features:** related LOK-702
- **What it does:** A reboot or a killed app does not end a lock. On relaunch the session is rebuilt for the time that remains, with the original wall clock deadlines.
- **Rules and edge cases:**
  1. The device saves `{sessionId, startedAtMs, plannedEndMs, hardCapAtMs, allowedApps, savedAtMs, resumeExpected: true}`. Only a record with `resumeExpected` true can resume.
  2. If the planned end or the hard cap has passed, nothing resumes and the report view takes over.
  3. A record whose planned end is after its hard cap is treated as corrupt and does not resume. This fails safe: no lock rather than a wrong one.
  4. The rebuilt session starts in `locked`, so a pending exit request is not carried over and the wait must be asked for again.
  5. The monotonic anchor is re-based to now, because the monotonic clock restarted. A clock change made while the device was off cannot be detected; the repo notes this in `docs/LIMITATIONS.md`.
  6. The persisted record lives on the device only, so a second device never resumes this lock.
  7. Server state also expires: a lock whose time passed while the app was closed is closed on the next start call instead of blocking it.
- **Data:** device-local JSON record above; server row in `focusSessions` with `hardCapAt`.
- **API and events:** none; the web layer and the native re-apply call it.
- **UI:** the report view after a missed end; component `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/resume.ts` (`resumeMaxFocusSession`), `packages/db/src/repos/focus-lock.ts` (`closeExpiredMaxSession`).
- **Dependencies:** LOK-201, LOK-702.
- **Acceptance:**
  - [ ] A relaunch inside the window returns a `locked` session with the original end.
  - [ ] A relaunch after the end returns nothing.
  - [ ] A record with an end beyond its cap returns nothing.
- **Test plan:** unit on `resumeMaxFocusSession` with fixed clocks; manual on Windows: start, reboot, check the lock returns.
- **Sources:** `packages/core/src/focus-lock/resume.ts`, `packages/db/src/repos/focus-lock.ts`, `docs/LIMITATIONS.md` (read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/resume.ts`; the native boot receiver was not read.
- **Arabic and RTL:** no direction-specific behavior.

### LOK-802 Enforcement tier and permission checklist

- **Parent / sub-features:** related LOK-701
- **What it does:** Each device reaches a different strength of lock. The session records which tier it reached, and a checklist shows the user which permissions are granted and which are missing before they commit.
- **Rules and edge cases:**
  1. Tiers, strongest first: `owner`, `accessibility`, `windows-admin`, `windows-basic`.
  2. `owner` needs device owner, lock task and device admin. `accessibility` needs device admin, the accessibility service and the overlay permission. `windows-admin` needs the keyboard hook and elevation. `windows-basic` needs the keyboard hook.
  3. Permission names are compared after trimming, lowercasing and removing spaces, underscores and hyphens, so native reporters that spell them differently still match.
  4. `bestAvailableTier` returns the strongest tier whose needs are all granted, or null when none is. Null means the device cannot be locked, and the user must be told so.
  5. The tier column on the session is optional; a start call without a tier stores null.
  6. The browser extension bridge appears as the permission `extension_bridge` in the notes of the tiers file, but it is not part of any tier's requirement list.
  7. A tier is a claim from the native layer. A lock that reached a lower tier than expected should say so in the report (not built).
- **Data:** `focusSessions.tier`; no new migration.
- **API and events:** `tier` is an optional field in `POST /api/focus/max`.
- **UI:** the pre-session checklist; component `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/tiers.ts` (`TIER_REQUIREMENTS`, `tierChecklist`, `bestAvailableTier`), `packages/core/src/focus-lock/index.ts` (`FOCUS_TIERS`), `apps/web/src/server/handlers/focus/max/route.ts`.
- **Dependencies:** LOK-701.
- **Acceptance:**
  - [ ] `KeyboardHook`, `keyboard_hook` and `keyboard-hook` count as the same permission.
  - [ ] With no permissions granted, `bestAvailableTier` is null.
  - [ ] An unknown tier name in a start call is rejected with 400.
- **Test plan:** unit on the checklist and best tier; manual: revoke a permission and reopen the checklist.
- **Sources:** `packages/core/src/focus-lock/tiers.ts`, `packages/core/src/focus-lock/index.ts`, `apps/web/src/server/handlers/focus/max/route.ts` (read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/tiers.ts`.
- **Arabic and RTL:** permission names are identifiers and stay as is; checklist labels are translated and the grant mark sits at the line end.
