# 09.10 Collaboration settings and defaults

**Status:** reachable - `packages/core/src/ai/settings.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`user_settings` single row per account, `online_prefs` with `share_presence` and `active_room_code`), `packages/core/src/ai/settings.ts` (settings read from the single row, corrupt header JSON treated as unset) and HIS-042 (settings merge per key). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Settings today are per account in one row. A shared workspace needs a second layer: values that belong to the workspace and apply to everyone in it, plus per-member overrides that must survive a sync without flipping back and forth. These entries state which setting lives where.

### COL-130 Two layers of settings

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-130.1 to COL-130.3
- **What it does:** Splits settings into account settings and workspace settings, and states which one wins, so a member never wonders why a toggle flipped back.
- **Rules and edge cases:**
  1. Account settings describe the person: theme, language, AI provider, notification channels, privacy of presence.
  2. Workspace settings describe the shared space: default member role, whether guests may join, comment defaults, history retention, attachment quota.
  3. A workspace setting applies to every member unless the member's account setting is explicitly a personal override for that item, and the set of overridable items is a stated list.
  4. Overridable by a member: notification channels, presence sharing, digest frequency, editor font and density. Not overridable: default member role, guest policy, history retention, attachment quota.
  5. A non-overridable item shows the workspace value with a line saying who can change it.
  6. An account setting that exists only personally (theme, language) is never stored in the workspace.
  7. A workspace setting change is recorded in the activity log and appears in the settings screen with the actor.
  8. A member joining a workspace inherits its non-overridable settings immediately and keeps their own overridable ones.
  9. Leaving a workspace removes the workspace's values from that member's view and keeps their account settings unchanged.
  10. A workspace with one member still has both layers, so the model does not change shape when a second person joins.
- **Data:** `workspaces` settings columns; `workspace_member_settings` (workspace_id, member_handle, key, value) for overrides only.
- **API and events:** `GET` and `PATCH /api/workspaces/:id/settings`; `GET` and `PATCH /api/workspaces/:id/member-settings`.
- **UI:** settings screen with two sections, Workspace and You, and a lock icon plus explanation on non-overridable rows.
- **Repo placement:** settings routes in `apps/web/src/server/handlers/`, `packages/db/src/schema.ts` (new table), settings UI in `apps/web/src/`.
- **Dependencies:** COL-031, HIS-042, COL-039 (digest), COL-092 (notification channels).
- **Acceptance:**
  - [ ] A member override changes only that member's behavior in a two-member test.
  - [ ] A workspace change applies to both members on next load.
  - [ ] A non-overridable row cannot be written through the member route, proven by a refused request.
  - [ ] Leaving a workspace keeps account settings.
- **Test plan:** route tests per layer with two accounts; a refusal test on the member route for a locked key.
- **Sources:** none external.
- **Baseline:** [~] `user_settings` and `online_prefs` hold per-account values. [ ] No workspace layer, no override list, no activity entries for settings.
- **Arabic and RTL:** Section headings and lock explanations are localized; the two sections stack in reading order and the lock icon sits at the inline-start of its row label.

### COL-131 Default role for a new member

- **Parent / sub-features:** parent COL-130, children COL-131.1 to COL-131.3
- **What it does:** Fixes what a new member can do before anyone decides, because the default is the setting most likely to leak access.
- **Rules and edge cases:**
  1. The default role is the least-privileged role that can read and comment, never an editor role, and the workspace setting may choose a stricter default but not a broader one.
  2. A workspace that wants editor-by-default must promote after joining, one member at a time or by a bulk action that names the members.
  3. A guest link carries its own role ceiling, which cannot exceed the workspace default.
  4. Changing the default affects future joins only and never re-roles existing members, and the confirmation says so.
  5. A promoted member's role change is recorded with the actor (HIS-152).
  6. The default role cannot be "owner". Ownership transfer is its own action.
  7. An invite may state a role explicitly, which overrides the default for that invite and is recorded on the invite.
  8. A member joining through a link that expired mid-flow is refused and the default is not applied.
  9. The settings screen states the current default in one sentence with the capability list for that role.
  10. A workspace with a single owner cannot set the default to a role that would let a new member remove the owner.
- **Data:** `workspaces.default_member_role`; role enum from COL-031.
- **API and events:** settings write; event `workspace.default-role-changed`.
- **UI:** role picker with the capability list beside it, and a warning line when a broader role is chosen.
- **Repo placement:** `apps/web/src/server/handlers/`, role definitions in `packages/core/src/`.
- **Dependencies:** COL-031, COL-034, HIS-152.
- **Acceptance:**
  - [ ] A new member receives the default role in a test.
  - [ ] Setting a broader default than allowed is refused.
  - [ ] Changing the default does not re-role existing members.
  - [ ] A guest link cannot exceed the default ceiling.
- **Test plan:** route tests for join with default, and for the refusal cases.
- **Sources:** none external.
- **Baseline:** [ ] No workspace roles exist.
- **Arabic and RTL:** Role names and capability lists are localized; the picker list is logical order and does not mirror.

### COL-132 Comment defaults

- **Parent / sub-features:** parent COL-130, children COL-132.1 to COL-132.3
- **What it does:** States the defaults a workspace can set for comments, so a busy page does not become a notification firehose by default.
- **Rules and edge cases:**
  1. Workspace defaults exist for: whether new threads are visible to all members or to participants only, whether a comment notifies the page owner, and whether resolving requires the thread starter.
  2. The default visibility is all members, because a comment nobody else sees is a private note with extra steps.
  3. A thread can be created with narrower visibility at creation time, and the narrowing cannot be widened later by anyone but its starter.
  4. The page owner notification default is on for threads on their page, and a member can mute the page per COL-099.
  5. Requiring the starter to resolve is off by default, because it blocks a team on one person's absence.
  6. Defaults apply at thread creation; changing a default never changes existing threads.
  7. A member can always narrow a new thread regardless of the default; no default can force a wider audience than the member chose.
  8. Defaults are workspace settings, not member overrides, and the settings screen says which of the three are overridable.
  9. A guest sees the defaults as they are at the time of their visit and cannot change them.
  10. Each default has a one-line explanation in the settings screen, and the explanation is what the help sheet repeats.
- **Data:** `workspaces.comment_defaults` JSON with three keys.
- **API and events:** settings write; event `workspace.comment-defaults-changed`.
- **UI:** three switches with explanations; the composer shows the resulting visibility before posting.
- **Repo placement:** settings route, composer in `apps/web/src/`.
- **Dependencies:** COL-020, COL-025, COL-024, COL-099.
- **Acceptance:**
  - [ ] A new thread takes the default visibility in a test.
  - [ ] Changing a default leaves existing threads unchanged.
  - [ ] A member narrowing a thread cannot be widened by another member.
  - [ ] A guest cannot change defaults.
- **Test plan:** route tests for thread creation under each default; a widening-refusal test.
- **Sources:** none external.
- **Baseline:** [ ] No comment model and no comment defaults exist.
- **Arabic and RTL:** Switch labels and explanations are localized; the composer's visibility line names the audience in the reader's language.

### COL-133 Presence and privacy defaults per workspace

- **Parent / sub-features:** parent COL-130, children COL-133.1 to COL-133.3
- **What it does:** States what a new member shares about being present, and that the member keeps the last word.
- **Rules and edge cases:**
  1. A new member's presence is shared at the workspace level only after they accept the invite, and the invite states it before they accept.
  2. The account-level `share_presence` in `online_prefs` remains the master switch: off means no presence anywhere, whatever the workspace default.
  3. A workspace may default presence to on or off; it cannot override an account that turned it off.
  4. Presence at a page level means "viewing this page" only, not cursor position, unless the member enabled live cursors (COL-015).
  5. A member can go invisible for one workspace without changing their other workspaces.
  6. Presence is never shared with a guest link visitor.
  7. The settings screen states in one line what others can see: online, viewing a page, or nothing.
  8. A workspace owner cannot see a member's presence history, only current state.
  9. Leaving a workspace clears the member's presence there immediately.
  10. Room presence is governed by COL-083 and is not affected by this setting, which is stated where the room is entered.
- **Data:** `online_prefs.share_presence` (existing) plus `workspace_member_settings.presence`.
- **API and events:** member settings write; event `presence.setting-changed`.
- **UI:** a three-state control, on, invisible here, off everywhere, with the one-line explanation.
- **Repo placement:** `packages/db/src/schema.ts` (`online_prefs` read), member settings route, settings UI.
- **Dependencies:** COL-015, COL-083, COL-130.
- **Acceptance:**
  - [ ] Account off beats workspace on in a test.
  - [ ] Invisible-here keeps other workspaces unchanged.
  - [ ] A guest never receives presence data.
  - [ ] Leaving clears presence in that workspace.
- **Test plan:** unit tests for the resolution order; a guest payload assertion.
- **Sources:** none external.
- **Baseline:** [~] `online_prefs.share_presence` is one boolean per account. [ ] No per-workspace presence, no three-state control, no guest exclusion rule.
- **Arabic and RTL:** The three states are localized phrases; the control is a segmented row whose segments follow reading order.

### COL-134 Workspace AI defaults

- **Parent / sub-features:** parent COL-130, children COL-134.1 to COL-134.3
- **What it does:** States what a workspace may decide about AI features, given that provider and key stay personal (COL-103).
- **Rules and edge cases:**
  1. A workspace may turn AI surfaces on or off for its pages. Off hides the assistant for everyone in that workspace.
  2. A workspace never stores a provider, model or key. Those stay in `user_settings` per learner.
  3. Turning AI off in a workspace does not change any member's account settings and does not delete their stored AI history.
  4. A member whose account has no provider sees the manual mode even when the workspace allows AI (COL-102).
  5. The workspace setting is enforced server-side: an AI request against a page in a workspace with AI off is refused with `workspace-ai-disabled`, not hidden only in the UI.
  6. Turning AI off is recorded in the activity log with the actor.
  7. A workspace turning AI on cannot enable it for a member who has not configured a provider.
  8. Comments posted with an AI label keep the label when AI is later turned off.
  9. The setting covers page-scoped AI features only: chat about a page, suggestions, summaries. Study generation from notes is out of scope here.
  10. The settings screen states plainly that content still goes to each member's own provider when AI is on, so nobody assumes a workspace-level account exists.
- **Data:** `workspaces.ai_enabled` boolean.
- **API and events:** settings write; AI route check; error `workspace-ai-disabled`.
- **UI:** one switch with the explanation line; AI surfaces hidden when off.
- **Repo placement:** `apps/web/src/server/handlers/ai/` (check), settings route and UI.
- **Dependencies:** COL-103, COL-102, COL-105.
- **Acceptance:**
  - [ ] A request in a workspace with AI off is refused server-side.
  - [ ] No provider or key is stored in the workspace, asserted on the settings payload.
  - [ ] Turning AI off keeps member account settings and AI history.
  - [ ] Existing AI labels remain after the switch.
- **Test plan:** route tests for the refusal and for the settings payload shape.
- **Sources:** none external.
- **Baseline:** [~] AI settings are per account in `user_settings`. [ ] No workspace-level switch, no server-side refusal.
- **Arabic and RTL:** The explanation line is localized; the switch row keeps the switch at the inline-end.

### COL-135 Changing a workspace setting and sync

- **Parent / sub-features:** parent COL-130, children COL-135.1 to COL-135.3
- **What it does:** States how a workspace setting change reaches every member and how two owners changing the same setting at once resolve, using the per-key merge rule.
- **Rules and edge cases:**
  1. Workspace settings merge per key, following HIS-042: two different keys changed on two devices both survive.
  2. Two changes to the same key from two owners resolve last-writer-wins by the setting's own updated timestamp from the server, and both changes appear in the activity log.
  3. A member sees a settings change on the next sync or page load, whichever comes first; there is no push for settings.
  4. A change that a member cannot make (a locked key) is refused for them and never synced from their device, even if their client shows a stale value.
  5. A settings payload version is part of the sync payload, so an older client refuses a newer shape rather than writing a partial object (HIS-133).
  6. A change made offline is applied on reconnect if the key is unchanged since the member's last sync; otherwise it is dropped with a log entry naming the key.
  7. A dropped offline change is reported to the member who made it in one line, not silently discarded.
  8. Settings changes never touch content and never appear in page history.
  9. A workspace with one owner and no other members still writes the activity entry, so the log is consistent from the start.
  10. Resetting a workspace to defaults is an explicit action that writes one entry per changed key, capped at the count of keys.
- **Data:** per-key `updated_at` and `updated_by` on workspace settings; activity entries.
- **API and events:** settings sync through the existing sync payload; event `workspace.settings-changed`.
- **UI:** a "changed by" line under each setting after a remote change; a one-line notice for a dropped offline change.
- **Repo placement:** `packages/db/src/sync.ts` (payload), settings route, UI.
- **Dependencies:** HIS-042, HIS-133, COL-130, HIS-029.
- **Acceptance:**
  - [ ] Two different keys changed on two devices both survive a merge.
  - [ ] The same key changed twice resolves to the newer server timestamp and both appear in the log.
  - [ ] A locked key change from a member device is not synced.
  - [ ] A dropped offline change produces one notice line.
- **Test plan:** sync tests with two settings fixtures; a refusal test for a locked key.
- **Sources:** none external.
- **Baseline:** [~] Per-key settings merge is described in HIS-042. [ ] No workspace settings layer, no locked-key rule, no dropped-change notice.
- **Arabic and RTL:** The "changed by" line names the member with `dir="auto"`; the notice line is localized and does not name a raw key.
