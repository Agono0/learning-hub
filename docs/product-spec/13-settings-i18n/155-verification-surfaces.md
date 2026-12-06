# 13.155 Verification surfaces (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VRF-001, VRF-002, VRF-003, VRF-004, VRF-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VRF block: account verification displays the learner manages (email verification state, recovery contact displays, device trust list presentation). Credential mechanics live in the security lane; this file covers only settings-surface presentation and learner choices about display. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VRF-001 Verification status display

- **Parent / sub-features:** Parent surface: Settings -> Account -> Verification.
- **What it does:** the verification surface lists each account identifier with its state (verified, pending, unverified) and the action available.
- **Rules and edge cases:**
  1. States render with plain labels and one action each (resend, verify, remove per policy).
  2. Pending states show the pending-since time per FMT rules.
  3. The surface states what verification unlocks (sync, sharing, workspace features), one line per capability, documented.
  4. The surface never displays full identifiers of other accounts, only the learner's own.
  5. States read live from the account system on surface open, never cached silently.
- **Data:** Read-only account state.
- **API and events:** Account routes.
- **UI:** Status list.
- **Repo placement:** Settings -> Account -> Verification.
- **Dependencies:** FMT-003, SET-001.
- **Acceptance:**
  - [ ] Live read (handler test).
  - [ ] Capability copy accurate (copy check).
- **Test plan:** Handler; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### VRF-002 Resend and rate-limit feedback

- **Parent / sub-features:** Parent surface: Settings -> Account -> Verification.
- **What it does:** resend actions show rate-limit state honestly: remaining attempts, wait times, and alternatives (check spam, use another identifier).
- **Rules and edge cases:**
  1. After a resend, the surface shows the wait time before the next resend, counting down.
  2. Rate-limit messages state the limit window in plain time, never error codes.
  3. Alternatives render as guidance text, documented in help.
  4. The surface never reveals whether an identifier exists on other accounts (no enumeration), stated.
  5. The copy ships in both locales with identical information content.
- **Data:** Rate-limit state from the account system.
- **API and events:** Account routes.
- **UI:** Resend surfaces.
- **Repo placement:** Settings -> Account -> Verification.
- **Dependencies:** HLP-003, VRF-001.
- **Acceptance:**
  - [ ] Countdown rendering (UI test).
  - [ ] No enumeration (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### VRF-003 Trusted device list presentation

- **Parent / sub-features:** Parent surface: Settings -> Account -> Verification.
- **What it does:** the trusted-device list shows each device with a learner-set name, platform, and last-active time; the learner renames and removes devices.
- **Rules and edge cases:**
  1. Device names are learner-set; default names derive from platform without revealing identifiers, documented.
  2. Last-active times render per FMT rules with the device's timezone noted where known.
  3. Removal confirms with the consequence (sign-out on that device) stated, per DLG rules.
  4. The current device marks clearly.
  5. The list states that removal does not delete data on the device; uninstall guidance links.
- **Data:** Device rows from the account system.
- **API and events:** Account routes.
- **UI:** Device list; rename and remove.
- **Repo placement:** Settings -> Account -> Verification.
- **Dependencies:** DLG-002, FMT-003, VRF-001.
- **Acceptance:**
  - [ ] Consequence copy (UI test).
  - [ ] Current-device marking (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VRF-004 Recovery contact display rules

- **Parent / sub-features:** Parent surface: Settings -> Account -> Verification.
- **What it does:** recovery contacts display masked by default (partial address); the learner reveals per item with an explicit action.
- **Rules and edge cases:**
  1. The mask shows enough to recognize (first characters and domain), documented.
  2. Reveal is per item per session; it never persists.
  3. Adding or changing a recovery contact requires re-authentication; the flow states why, one line.
  4. The surface states recovery contacts receive account recovery messages only, documented.
  5. The docs state the learner should keep one recovery contact current; the surface shows a staleness nudge past a documented age.
- **Data:** Read-only contact state.
- **API and events:** Account routes.
- **UI:** Contact list with reveal.
- **Repo placement:** Settings -> Account -> Verification.
- **Dependencies:** DLG-002, VRF-001.
- **Acceptance:**
  - [ ] Session-scoped reveal (unit test).
  - [ ] Re-auth gate (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VRF-005 Verification reminders

- **Parent / sub-features:** Parent surface: Settings -> Account -> Verification.
- **What it does:** unverified identifiers past a documented age surface a reminder on the home surface; the reminder is dismissible per identifier.
- **Rules and edge cases:**
  1. The reminder states what stays limited while unverified, one line, factual.
  2. Dismissal persists per identifier per device; the verification surface always shows the state regardless.
  3. The reminder never blocks any surface and never repeats within 7 days of dismissal, documented.
  4. Workspace-required verification (a workspace policy) overrides dismissal for that workspace's surfaces, stated.
  5. The reminder renders in the learner's locale.
- **Data:** Per-device dismissal rows.
- **API and events:** Account routes; local persistence.
- **UI:** Home reminder card.
- **Repo placement:** Home surface; Settings -> Account -> Verification.
- **Dependencies:** NTF-001, VRF-001.
- **Acceptance:**
  - [ ] Dismissal persistence (unit test).
  - [ ] Workspace override stated (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
