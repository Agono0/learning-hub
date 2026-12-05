# 09.77 Freezing a workspace

Repo facts checked at commit 37105ab against COL-213 (ownership of shared assets) and HIS-352 (history inside an archived workspace). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner freezes a workspace so nobody can change it, for example during an exam or at term end. Archiving ends use; freezing pauses edits.

### COL-800 Freeze and thaw

- **Parent / sub-features:** parent COL-213, children COL-800.1 to COL-800.2
- **What it does:** An owner turns edits off for the whole workspace.
- **Rules and edge cases:**
  1. Only owners can freeze or thaw.
  2. A freeze can carry an end time within 90 days (proposal), after which it thaws itself.
  3. A freeze needs a confirm stating the member count and open sessions.
  4. Study and reading stay allowed.
  5. The state shows in the header for all members.
  6. A test asserts that reading and study stay allowed.
- **Data:** a frozen state with times; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/freeze`; events `workspace.frozen`, `workspace.thawed`.
- **UI:** a freeze toggle in settings.
- **Repo placement:** `packages/core/src/workspaces/freeze.ts` (new).
- **Dependencies:** COL-213
- **Acceptance:**
  - [ ] Owners only.
  - [ ] Auto thaw works.
  - [ ] Reading allowed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No freeze exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-801 What is blocked

- **Parent / sub-features:** parent COL-800, children COL-801.1 to COL-801.2
- **What it does:** States exact blocks.
- **Rules and edge cases:**
  1. Blocked: edits to pages and cards, new comments, new members, new decks and role changes.
  2. Allowed: study reviews, reading, search, personal settings and leaving the workspace.
  3. Live rooms continue but chat and edits are off.
  4. Owners can still thaw and delete content only after thaw.
  5. Each blocked action shows the same one-line message.
  6. A test asserts the allowed and blocked lists.
- **Data:** none.
- **API and events:** error code `workspace_frozen`.
- **UI:** a frozen message.
- **Repo placement:** `packages/core/src/workspaces/freeze-rules.ts` (new).
- **Dependencies:** COL-800
- **Acceptance:**
  - [ ] Lists hold.
  - [ ] One message.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No block list exists.
- **Arabic and RTL:** The message is Arabic-ready.

### COL-802 Offline edits meet a freeze

- **Parent / sub-features:** parent COL-800, children COL-802.1 to COL-802.2
- **What it does:** States queued edits.
- **Rules and edge cases:**
  1. Edits made offline before the freeze but synced after are refused and counted.
  2. The member sees a count with the option to copy their text once.
  3. Study reviews made offline still apply.
  4. Edits queued during thaw time are accepted if their time is before the freeze.
  5. The server time of arrival decides, not the device clock.
  6. A test asserts that server time decides.
- **Data:** none.
- **API and events:** none.
- **UI:** a refused count and a copy action.
- **Repo placement:** `packages/core/src/workspaces/freeze-offline.ts` (new).
- **Dependencies:** COL-800, HIS-034
- **Acceptance:**
  - [ ] Refused edits are counted.
  - [ ] Reviews still apply.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No freeze offline rule exists.
- **Arabic and RTL:** The count line is Arabic-ready.

### COL-803 Telling members

- **Parent / sub-features:** parent COL-800, children COL-803.1 to COL-803.2
- **What it does:** States notices.
- **Rules and edge cases:**
  1. Members get one notice at freeze and one at thaw.
  2. A freeze with an end time states the end in the viewer's zone.
  3. Mute and focus hold notices.
  4. A member who opens the app mid-freeze sees the header state.
  5. No notice reveals who froze it beyond owner as text.
  6. A test asserts one notice each.
- **Data:** none.
- **API and events:** notification path.
- **UI:** a header state.
- **Repo placement:** `packages/core/src/workspaces/freeze-notify.ts` (new).
- **Dependencies:** COL-800, COL-099
- **Acceptance:**
  - [ ] One notice each.
  - [ ] Header shows state.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No freeze notice exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-804 Freeze and integrations

- **Parent / sub-features:** parent COL-800, children COL-804.1 to COL-804.2
- **What it does:** States effects on automations.
- **Rules and edge cases:**
  1. Webhooks and imports that would write are refused with `workspace_frozen`.
  2. Reads through the API continue.
  3. Scheduled jobs that write wait until thaw and run once, not once per missed run.
  4. Exports are allowed.
  5. Backups are allowed.
  6. A test asserts one catch-up run.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/workspaces/freeze-jobs.ts` (new).
- **Dependencies:** COL-800, HIS-050
- **Acceptance:**
  - [ ] Writes refused.
  - [ ] Exports allowed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No freeze job rule exists.
- **Arabic and RTL:** None.

### COL-805 Freeze compared with archive

- **Parent / sub-features:** parent COL-800, children COL-805.1 to COL-805.2
- **What it does:** States the line between freeze and archive.
- **Rules and edge cases:**
  1. Archive removes the workspace from daily lists; freeze does not.
  2. A frozen workspace can be archived; an archived workspace cannot be frozen.
  3. Thaw does not unarchive.
  4. Quota rules apply the same in both (COL-242).
  5. Both appear in the settings record (HIS-220).
  6. A test asserts that archived workspaces refuse freeze.
- **Data:** none.
- **API and events:** none.
- **UI:** a note in settings.
- **Repo placement:** `packages/core/src/workspaces/freeze-vs-archive.ts` (new).
- **Dependencies:** COL-800, COL-242, HIS-220
- **Acceptance:**
  - [ ] Order of states holds.
  - [ ] Both recorded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No state matrix exists.
- **Arabic and RTL:** The note is Arabic-ready.
