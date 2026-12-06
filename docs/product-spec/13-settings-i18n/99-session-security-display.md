# 13.99 Session security display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SSN-001, SSN-002, SSN-003, SSN-004, SSN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SSN-001 Active sessions list

- **Parent / sub-features:** SET-001.
- **What it does:** a settings screen lists this account's active sessions: device name, platform, last activity, this-device marker.
- **Rules and edge cases:**
  1. Each row shows device name from the device registry (DEV-004) and last-activity time.
  2. The current device marks clearly and sorts first.
  3. Rows show the sync pairing state for devices that pair by sync (SYN-001).
  4. The list states that it shows sessions known to this device after sync, so very recent additions may lag.
  5. Empty or single-device lists render helpfully, not as errors.
- **Data:** Session rows from device registry.
- **API and events:** Identity module; sync engine.
- **UI:** Sessions list.
- **Repo placement:** Settings; account-adjacent.
- **Dependencies:** DEV-004, DEV-005, SET-001, SYN-001.
- **Acceptance:**
  - [ ] Rows render with markers (UI test).
  - [ ] Lag caveat present (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSN-002 Session revocation

- **Parent / sub-features:** SSN-001.
- **What it does:** revoking a session unpairs that device; the action confirms with the device name and states what the device loses.
- **Rules and edge cases:**
  1. The confirm states the device keeps its local data until it next syncs, per sync protocol behavior, plainly.
  2. Revocation propagates through sync; the screen says propagation can take until the target next connects.
  3. Revoking the current device is impossible from itself; the UI hides the action.
  4. Revocations log locally in the device registry history.
  5. The flow exists in both locales.
- **Data:** Revocation rows.
- **API and events:** Identity module; sync engine.
- **UI:** Revocation flow.
- **Repo placement:** Settings; account-adjacent.
- **Dependencies:** DEV-004, SSN-001, SYN-001.
- **Acceptance:**
  - [ ] Target loses sync access (integration test).
  - [ ] Self-revoke hidden (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSN-003 Sign-in event visibility

- **Parent / sub-features:** SSN-001.
- **What it does:** where the account system records sign-in events, the settings screen shows recent ones with time and device.
- **Rules and edge cases:**
  1. Events show device, time and outcome (success, failure) only; no location guessing exists.
  2. Failed events render distinctly but without alarm framing.
  3. The list states its source and retention plainly.
  4. The screen links to session management (SSN-001) for action.
  5. Where the backend records no events, the screen says so instead of showing an empty list.
- **Data:** Event rows where available.
- **API and events:** Identity module.
- **UI:** Events list.
- **Repo placement:** Settings; account-adjacent.
- **Dependencies:** SSN-001.
- **Acceptance:**
  - [ ] Events render (UI test).
  - [ ] No-backend case stated (UI test).
- **Test plan:** UI.
- **Sources:** Our design; repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSN-004 Device naming and trust labels

- **Parent / sub-features:** DEV-004.
- **What it does:** learners rename their devices and see trust labels (paired, pending, revoked) consistently everywhere devices appear.
- **Rules and edge cases:**
  1. Renames propagate through sync and apply on other devices' lists.
  2. Trust labels use one fixed vocabulary across settings, sync and backup screens.
  3. Pending devices show what completes their pairing.
  4. Revoked devices remain listed until purged, labeled, so history stays intelligible.
  5. Default names derive from platform plus form factor, editable anytime.
- **Data:** Device rows with labels.
- **API and events:** Identity module; sync engine.
- **UI:** Device rename; labels.
- **Repo placement:** Settings; sync.
- **Dependencies:** DEV-004, SSN-001, SSN-002, SYN-001.
- **Acceptance:**
  - [ ] Rename propagates (integration test).
  - [ ] Label vocabulary consistent (UI test sweep).
- **Test plan:** Integration; UI.
- **Sources:** Repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSN-005 Session display privacy

- **Parent / sub-features:** SSN-001.
- **What it does:** session and device information never leaves the account; nothing in shared content reveals device names or session data.
- **Rules and edge cases:**
  1. Shared decks, exams and profiles carry no device or session fields, verified by export tests.
  2. Workspace member lists (ARE-289) show names, never devices.
  3. Support exports include session metadata only after the STG-005 scrub and an explicit extra toggle.
  4. The sessions screen itself requires no extra auth to view, stated in the copy.
  5. No session data appears in analytics exports (ANL-004).
- **Data:** None beyond SSN-001 rows.
- **API and events:** Identity module; export paths.
- **UI:** None directly.
- **Repo placement:** Settings; account-adjacent.
- **Dependencies:** ANL-004, ARE-289, SSN-001, STG-005.
- **Acceptance:**
  - [ ] Export tests find no device fields (CI test).
  - [ ] Scrub toggle required (unit test).
- **Test plan:** CI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
