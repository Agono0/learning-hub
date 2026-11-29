# 12.39 Syncing a member's own settings

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`user_settings`), `packages/db/src/sync.ts` (merge rules), COL-130 (two layers of settings), COL-135 (changing a workspace setting and sync), HIS-034 (sync and conflicts), HIS-220 (every workspace setting change is recorded). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Two layers of settings exist: the member's own and the workspace's. The workspace layer has a record and sync rules. The member layer syncs between the member's own devices and nothing states how, what wins on a conflict, or what a device with no account keeps. These entries state it.

### HIS-450 What syncs as a member setting

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-450.1 to HIS-450.3
- **What it does:** Lists the member settings that sync and the ones that stay on the device.
- **Rules and edge cases:**
  1. Synced: theme, text size, study preferences, reminder times, notification choices, default export format.
  2. Device-only: scroll position, last open page per workspace, cached audio, downloaded files.
  3. Workspace-layer settings never sync as member settings, and a member value never overwrites a workspace value (COL-130).
  4. A setting added in a later version is written with its default on first sync, not left empty.
  5. A setting removed in a later version is dropped and its key is recorded as dropped.
  6. A test asserts the two lists and the default write.
- **Data:** `user_settings` rows keyed by member and key.
- **API and events:** `POST /api/sync/settings`; no new event.
- **UI:** none beyond the settings screens themselves.
- **Repo placement:** `packages/db/src/settings-sync.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** COL-130, HIS-034.
- **Acceptance:**
  - [ ] The synced list holds six kinds.
  - [ ] Device-only values never leave the device.
  - [ ] Workspace settings are untouched.
  - [ ] A new setting is written with its default.
- **Test plan:** unit tests per rule; a workspace-overlap test.
- **Sources:** none external.
- **Baseline:** [~] `user_settings` stores values; no sync path over it exists.
- **Arabic and RTL:** Text-size and theme values are direction-neutral; reminder times follow the member's calendar setting.

### HIS-451 Two devices change the same setting

- **Parent / sub-features:** parent HIS-450, children HIS-451.1 to HIS-451.2
- **What it does:** States which value wins when two of a member's devices change one setting.
- **Rules and edge cases:**
  1. The value with the later device timestamp wins, and the losing value is kept for 30 days in the settings history (proposal).
  2. Timestamps closer than 5 seconds are treated as equal and the device that synced second wins.
  3. A setting changed by the member on the device they are using always wins over an arriving value, and the arriving value is offered once as "changed on another device".
  4. The member is not asked to resolve a settings conflict; there is one value after sync.
  5. A repeated flip of the same setting three times within a minute syncs the last value only.
  6. A test asserts the later-timestamp rule and the local-wins rule.
- **Data:** settings history rows (key, value, device, time); no new table.
- **API and events:** sync path; no new event.
- **UI:** one notice on the device that lost, dismissible.
- **Repo placement:** `packages/db/src/settings-merge.ts` (new).
- **Dependencies:** HIS-450, HIS-034.
- **Acceptance:**
  - [ ] The later timestamp wins.
  - [ ] The losing value is kept 30 days.
  - [ ] A local change wins and is offered once.
  - [ ] No conflict dialog appears.
- **Test plan:** unit tests per rule; a tie test; a rapid-flip test.
- **Sources:** none external; the 5-second window, the 30-day keep and the three-flip rule are our proposals.
- **Baseline:** [ ] No merge rule exists for member settings.
- **Arabic and RTL:** The notice is Arabic-ready.

### HIS-452 Settings on a device with no account

- **Parent / sub-features:** parent HIS-450, children HIS-452.1 to HIS-452.2
- **What it does:** States what a signed-out device keeps and what happens when an account is added later.
- **Rules and edge cases:**
  1. A signed-out device keeps its settings locally and syncs nothing.
  2. Adding an account offers a choice: use the account's settings or keep the device's.
  3. Keeping the device's settings writes them to the account and the account's previous values go to the settings history.
  4. Using the account's settings replaces local values and leaves the local ones in the history for 30 days.
  5. The choice is shown once per account per device and is recorded.
  6. A test asserts both paths and the record.
- **Data:** local settings store; no new table.
- **API and events:** sign-in path; event `settings.choice_made`.
- **UI:** a two-option screen at sign-in.
- **Repo placement:** `apps/web/src/server/handlers/settings/choice.ts` (new).
- **Dependencies:** HIS-450, HIS-075.
- **Acceptance:**
  - [ ] A signed-out device syncs nothing.
  - [ ] Sign-in offers two options.
  - [ ] Both paths keep a history.
  - [ ] The choice is recorded once.
- **Test plan:** unit tests per path; a repeat-sign-in test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for local settings when an account is added.
- **Arabic and RTL:** The choice screen is Arabic-ready.

### HIS-453 A setting that only some devices support

- **Parent / sub-features:** parent HIS-450, children HIS-453.1 to HIS-453.2
- **What it does:** States what happens when a synced setting has no meaning on the receiving device.
- **Rules and edge cases:**
  1. A setting the device does not support is stored and not applied, and the settings screen marks it as unsupported here.
  2. The value is not reset or dropped by the device that cannot apply it.
  3. A device that supports the setting again applies the stored value on next open.
  4. A setting that names a font or voice missing on the device falls back to the default and states the fallback.
  5. The fallback never writes back to the account.
  6. A test asserts the unsupported marker and that no fallback writes back.
- **Data:** none.
- **API and events:** sync path; no new event.
- **UI:** an unsupported marker on the affected row.
- **Repo placement:** `packages/core/src/settings/capability.ts` (new).
- **Dependencies:** HIS-450, HIS-453.
- **Acceptance:**
  - [ ] Unsupported settings are kept, not applied.
  - [ ] A later supporting device applies them.
  - [ ] A font or voice fallback is stated.
  - [ ] No fallback writes back.
- **Test plan:** unit tests per rule; a two-device capability test.
- **Sources:** none external.
- **Baseline:** [ ] No capability rule exists for synced settings.
- **Arabic and RTL:** A fallback from an Arabic font states the fallback in Arabic.

### HIS-454 The settings record for a member

- **Parent / sub-features:** parent HIS-450, children HIS-454.1 to HIS-454.2
- **What it does:** States what a member can see of their own settings history and who else can see it.
- **Rules and edge cases:**
  1. A member sees their own settings changes with key, old value, new value, device and time.
  2. An owner of a workspace sees the workspace layer only and never a member's personal settings (HIS-221).
  3. The personal settings record is kept 90 days (proposal).
  4. A member can clear their own settings record, and the clear itself is recorded.
  5. A cleared record cannot be restored.
  6. A test asserts the owner cannot read personal rows and that the clear is recorded.
- **Data:** settings history rows; no new table.
- **API and events:** `GET /api/settings/history`; event `settings.history_cleared`.
- **UI:** a history list in the member's own settings.
- **Repo placement:** `packages/core/src/settings/history.ts` (new).
- **Dependencies:** HIS-450, HIS-221, HIS-220.
- **Acceptance:**
  - [ ] Members see their own rows.
  - [ ] Owners cannot read personal rows.
  - [ ] Rows last 90 days.
  - [ ] A clear is recorded and irreversible.
- **Test plan:** unit tests per rule; an owner-access test.
- **Sources:** none external; the 90-day window is our proposal.
- **Baseline:** [ ] `user_settings` keeps no history of past values.
- **Arabic and RTL:** Values that are text keep their own direction.

### HIS-455 Settings sync while offline

- **Parent / sub-features:** parent HIS-450, children HIS-455.1 to HIS-455.2
- **What it does:** States what happens to settings changed offline and what the queue holds.
- **Rules and edge cases:**
  1. A settings change made offline is applied locally and queued (HIS-034).
  2. The queue holds one entry per key, not one per change, so the last value is sent.
  3. On reconnect the queue is sent before content, because a setting can change how content is written.
  4. A setting that arrived from another device while offline is overwritten by the queued local value, and the earlier value goes to the history.
  5. A queued settings change that no longer applies because the key was removed is dropped and recorded.
  6. A test asserts the one-entry-per-key rule and the send order.
- **Data:** offline queue rows of kind setting.
- **API and events:** queue drain; no new event.
- **UI:** the queue list shows a settings entry as one row per key.
- **Repo placement:** `packages/core/src/settings/offline.ts` (new).
- **Dependencies:** HIS-450, HIS-034, HIS-451.
- **Acceptance:**
  - [ ] Offline changes apply locally and queue.
  - [ ] One queue entry per key.
  - [ ] Settings drain before content.
  - [ ] A dropped key is recorded.
- **Test plan:** unit tests per rule; a reconnect order test.
- **Sources:** none external.
- **Baseline:** [ ] Settings changes are not queued offline today.
- **Arabic and RTL:** The queue row label is Arabic-ready.
