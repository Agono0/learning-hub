# 08.155 Ambient focus: two accounts on one device

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two devices on one account are AMB-7700 and the record on a new device is AMB-11400. Session records are written through `packages/db/src/repos/focus-extras.ts`.

### AMB-15500 Two accounts on one device

- **Parent / sub-features:** child of AMB-7700, children AMB-15500.1 (the accounts), AMB-15500.2 (the scenes), AMB-15500.3 (limits)
- **What it does:** Keeps two people's sessions, scenes and records apart on one phone.
- **Rules and edge cases:**
  - 1. A session started by one account is never recorded for the other and the app never adds it to the other's record.
  - 2. The app never shows one account's scenes to the other.
  - 3. The app keeps each account's downloaded packs apart and the app never shares a pack between them without downloading it again.
  - 4. The app never shows one account's habit days to the other.
  - 5. Switching accounts while a session runs ends the session for the first account and the app never keeps it running for the second, on the rule in AMB-15800.
  - 6. The app never merges two accounts' records when they use the same device.
  - 7. The app keeps each account's own length for the next session, on the rule in AMB-14600.
- **Data:** every session row keyed by account.
- **API and events:** the app reads the signed-in account for every write.
- **UI:** the app shell; states: account one, account two.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, app shell (path unknown at 37105ab).
- **Dependencies:** AMB-7700, AMB-11400, AMB-15800.
- **Acceptance:**
  - [ ] Records kept apart.
  - [ ] Scenes kept apart.
  - [ ] Packs kept apart.
  - [ ] Habit days kept apart.
  - [ ] Own lengths kept.
- **Test plan:** unit (two accounts), manual script (run a session, switch accounts, open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers two accounts on one device.
- **Arabic and RTL:** Direction independent.

### AMB-15501 A scene downloaded by one account and opened by the other

- **Parent / sub-features:** child of AMB-15500, children AMB-15501.1 (the pack), AMB-15501.2 (the scene list), AMB-15501.3 (limits)
- **What it does:** Keeps one account's downloaded pack from appearing in the other's scene list.
- **Rules and edge cases:**
  - 1. A pack downloaded by one account stays out of the other's scene list and the app never shows its scenes there.
  - 2. The app never plays one account's pack for the other.
  - 3. The app never removes the first account's pack when the second signs in.
  - 4. The app keeps the pack's files on the device and the app never downloads them twice for the same account.
  - 5. The app never shows a line about another account's pack.
  - 6. A pack that both accounts want is downloaded once for each and the app never shares one download.
  - 7. The app keeps each account's own order of scenes, on the rule in AMB-13300.
- **Data:** pack installs keyed by account.
- **API and events:** none.
- **UI:** the scene list; states: pack for account one, pack for account two.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, pack loader (path unknown).
- **Dependencies:** AMB-15500, AMB-4000, AMB-13300.
- **Acceptance:**
  - [ ] Pack not shown to the other account.
  - [ ] Never played for it.
  - [ ] First account's pack kept.
  - [ ] Files not downloaded twice per account.
  - [ ] No line shown.
- **Test plan:** unit (two accounts, one pack), manual script (download a pack, switch accounts).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pack shared by two accounts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15502 A session left running when the other account signs in

- **Parent / sub-features:** child of AMB-15500, children AMB-15502.1 (the session), AMB-15502.2 (the record), AMB-15502.3 (limits)
- **What it does:** Ends a running session at the account switch and records it for the account that ran it.
- **Rules and edge cases:**
  - 1. A session left running when another account signs in ends at that moment and the app never keeps it running in the background.
  - 2. The app records the session's full length for the account that started it and the app never drops it.
  - 3. The app stops the sound at the switch and the app never plays one account's scene for the other.
  - 4. The app never shows a line to either account about the switch.
  - 5. A session shorter than a minute at the switch is not recorded and the app never writes a zero length row.
  - 6. The app keeps the session's habit day marked for the account that ran it, on the rule in AMB-13200.
  - 7. The app never counts the switch as an interruption of the session.
- **Data:** the session row written at the switch with its own account.
- **API and events:** the sign-in ends any running session.
- **UI:** the session screen and the record; states: session ended, recorded.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, session runtime (path unknown).
- **Dependencies:** AMB-15500, AMB-15800, AMB-13200.
- **Acceptance:**
  - [ ] Session ends at the switch.
  - [ ] Full length recorded.
  - [ ] Sound stopped.
  - [ ] Habit day marked.
  - [ ] No line shown.
- **Test plan:** unit (sign-in during a session), manual script (start a session, switch accounts).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an account switch during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15503 A record read while the other account is signed in

- **Parent / sub-features:** child of AMB-15500, children AMB-15503.1 (the record), AMB-15503.2 (the words), AMB-15503.3 (limits)
- **What it does:** Keeps the first account's record out of sight when someone else is signed in.
- **Rules and edge cases:**
  - 1. A record read while another account is signed in shows nothing of the first account's sessions and the app never shows their minutes.
  - 2. The app shows the signed-in account's own record even when it is empty and the app never shows a borrowed one.
  - 3. The app never shows the first account's habit days or their week's total, on the rule in AMB-13700.
  - 4. The app never keeps the first account's record on screen after the switch.
  - 5. The app never shows a line about another account having sessions.
  - 6. A shared device with no signed-in account shows the app's first-run screen, on the rule in AMB-10100.
  - 7. The app never keeps the first account's exported record in the second account's files.
- **Data:** records read for the signed-in account only.
- **API and events:** the record read uses the signed-in account.
- **UI:** the record screen; states: own record, empty record.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-15500, AMB-13700, AMB-10100.
- **Acceptance:**
  - [ ] Only the signed-in record.
  - [ ] Empty record shown when empty.
  - [ ] No totals borrowed.
  - [ ] Nothing kept on screen.
  - [ ] First-run screen with no account.
- **Test plan:** unit (record read per account), manual script (switch accounts and open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a record read across accounts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15504 What two accounts never do

- **Parent / sub-features:** child of AMB-15500, children AMB-15504.1 (no share), AMB-15504.2 (no report), AMB-15504.3 (limits)
- **What it does:** Keeps two accounts on one device from sharing a record, a habit or a report.
- **Rules and edge cases:**
  - 1. Two accounts never share a record, a habit streak or a saved note.
  - 2. The app never moves a session from one account to the other.
  - 3. The app never reports that two accounts use one device.
  - 4. The app never tells one account that another exists on the device.
  - 5. The app never merges two accounts when the same person signs in with both.
  - 6. The app never keeps the first account's session running to hand it to the second.
  - 7. The help states in one sentence that each account keeps its own record on a shared device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-15500, AMB-15503.
- **Acceptance:**
  - [ ] Nothing shared.
  - [ ] No session moved.
  - [ ] Nothing reported.
  - [ ] Accounts not disclosed.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (two accounts, read the record and the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what two accounts may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
