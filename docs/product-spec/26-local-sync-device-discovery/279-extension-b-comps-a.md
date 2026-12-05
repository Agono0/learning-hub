# Device & Sync Spec Entries - Extension B and Components A

Device-sync lane entries for local-sync and device-discovery concerns. Batch 161, file 2 of 3: extension friction capture, then the web components second pass opens. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1266 Extension friction capture contract

What it does: Friction capture (the file cites F-10 and plan-M19-M21's M21 item, recorded descriptively). During an active Max Focus session the DNR rules already block distraction domains - but the ATTEMPT is the learning signal: it is exactly the leak the web app records via its friction gate, now captured where it actually happens (the browser). The decision function is pure and testable; the service worker wires it to navigation events and reports fire-and-forget.

Repo placement: `apps/extension/src/friction.ts` (101 lines).

Rules:

- Blocked-attempt events during active Max Focus are captured as friction leaks.
- Decision function pure and testable; navigation wiring in the service worker.
- Reporting is fire-and-forget.

Acceptance:

- [x] Attempt-capture decision function (pure)
- [x] Fire-and-forget leak reporting

Baseline: Implemented. Extension friction capture shipped.

Dependencies: friction gate family (web) DISC-1118; focus-lock core DISC-1115.

Notes: Attempt-not-just-block is the recorded insight: the blocked navigation is the data.

### DISC-1267 AppShell contract

What it does: Adaptive app shell - one component, every screen class. Phone (< md / 768px): slim top bar (Search, Cloud Sync, Notifications) plus a bottom tab bar (4 primary destinations plus a "More" sheet); thumb-reachable, 48px+ touch targets, safe-area aware. Tablet (md-lg): compact icon rail with Search, Sync and labels-on-hover. Desktop classes continue the pattern upward.

Repo placement: `apps/web/src/components/AppShell.tsx` (706 lines).

Rules:

- One shell component across screen classes.
- Phone: bottom tab bar with 4 primary destinations plus More; 48px+ touch targets; safe-area aware.
- Tablet: compact icon rail with labels on hover.

Acceptance:

- [x] Adaptive shell across phone/tablet/desktop classes
- [x] Recorded phone layout with touch-target and safe-area rules
- [x] Recorded tablet rail behavior

Baseline: Implemented. AppShell shipped in apps/web.

Dependencies: PermissionNudge DISC-1273 mounts here; design tokens PLAT-1615.

Cross-references: PLAT-1857 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: One-shell-many-classes keeps navigation behavior consistent instead of per-breakpoint reimplementation.

### DISC-1268 NotificationBell contract

What it does: Notification bell (M4): renders the needs-attention list from the dashboard payload. It can also fire ONE local reminder per day ("N cards due") - strictly opt-in, permission asked on toggle via the shared platform adapter (`@/platform/permissions`), state kept in localStorage. The plugin import stays DYNAMIC: browser bundles never load it.

Repo placement: `apps/web/src/components/NotificationBell.tsx` (151 lines).

Rules:

- Needs-attention list renders from the dashboard payload.
- At most one local reminder per day, strictly opt-in.
- Permission asked on toggle via the platform permissions adapter; state in localStorage.
- Plugin import dynamic only.

Acceptance:

- [x] Dashboard-driven needs-attention list
- [x] One-per-day opt-in local reminder with adapter-mediated permission
- [x] Dynamic plugin import

Baseline: Implemented. NotificationBell shipped.

Dependencies: notification-center repo PLAT-1688; platform permissions adapter.

Notes: The one-per-day cap is the bell's calm rule, matching the reminders core cap family PLAT-1656.

### DISC-1269 PermissionNudge contract

What it does: PermissionNudge - the calm, first-run ask. Mounted once in the AppShell. Shows at most ONE permission at a time (highest catalog impact first), only while its status is `undetermined`, and honors the user's decision record: "later" hides it for 3 days, "never" hides it until the user resets guidance in the Permission Center.

Repo placement: `apps/web/src/components/PermissionNudge.tsx` (107 lines).

Rules:

- At most one permission shown at a time, highest catalog impact first.
- Shown only while status is undetermined.
- "later" hides for 3 days; "never" hides until a Permission Center reset.

Acceptance:

- [x] Single-permission undetermined-only display
- [x] later/never decision persistence as recorded

Baseline: Implemented. PermissionNudge shipped.

Dependencies: AppShell DISC-1267 (mount point); permissions core DISC-1140.

Notes: The 3-day later window and never-until-reset rule are exact; surfaces must not re-ask sooner.

### DISC-1270 PretestingLab contract

What it does: Pretesting and Errorful Generation Lab (the file cites Kornell, Hays and Bjork 2009, recorded descriptively). Renders the protocol loop against REAL card questions: guess, feedback, study NOW, retest to criterion. Wrong guesses are celebrated as the protocol's engine - the studio never hides them, and confident wrong guesses are surfaced as hypercorrection retest targets.

Repo placement: `apps/web/src/components/PretestingLab.tsx` (360 lines).

Rules:

- Protocol loop: guess, feedback, study NOW, retest to criterion.
- Runs against real card questions.
- Wrong guesses never hidden; confident-wrong surfaced as hypercorrection targets.

Acceptance:

- [x] Four-step protocol loop over real cards
- [x] Wrong-guess celebration and hypercorrection surfacing

Baseline: Implemented. PretestingLab shipped.

Dependencies: pretesting core PLAT-1649; cognitive-trials repo PLAT-1674 (hypercorrection shapes).

Cross-references: DISC-1359 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Never-hide-wrong is the studio's pedagogical stance: the error is the mechanism.

---

_Batch 161, file 2 of 3. Entries DISC-1266 through DISC-1270. Sources: apps/extension/src/friction.ts, apps/web/src/components heads (AppShell.tsx, NotificationBell.tsx, PermissionNudge.tsx, PretestingLab.tsx), 2026-11-29._
