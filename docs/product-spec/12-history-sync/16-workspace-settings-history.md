# 12.16 History of workspace settings

Repo facts checked at commit 2a364163 against `packages/db/src/schema.ts` (`workspace_settings` at :3987, `workspace_audit_log` at :4048), the settings write path in `packages/db/src/repos/workspace-admin.ts` (:644-664) and the audit read rules in `packages/core/src/access/audit-view.ts`, plus HIS-042 (settings merge per key), COL-135 (workspace setting changes and sync) and HIS-152 (membership entries). An earlier pass at 37105ab recorded no workspace tables; that is corrected below. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A workspace setting change can move a due date, expose content to a new audience or switch AI on for everyone. These entries state what is recorded about such a change, who can see the record, and how a wrong change is put back.

### HIS-220 Every workspace setting change is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-220.1 to HIS-220.3
- **What it does:** Makes a settings change a first-class history event with the actor, the key and both values, so no setting moves without a trace.
- **Rules and edge cases:**
  1. A change writes one entry with: key, previous value, new value, actor, time and the surface it affects.
  2. The previous value is stored as a value, not as a pointer, so the entry stays readable after later changes.
  3. A change that sets the same value writes nothing, so the log is not noise.
  4. A change made by a scheduled or system action (an expiry of a guest link, a quota reset) is recorded with actor `system`, distinguishable from a person.
  5. Two changes to the same key in the same second are two entries in sequence order, and the effective value is the later one.
  6. An entry records the setting's value type, so a number stored as text cannot be mistaken for the other.
  7. A secret value (a passcode hash, a token) is never recorded; the entry states that a secret was set or cleared.
  8. Settings changes are not compacted, because the volume is low and the explanation value is high (HIS-195 pattern).
  9. A change made offline and dropped on reconnect (COL-135) writes an entry of kind `dropped` so the log explains why the value did not move.
  10. A test asserts an unchanged value writes no entry and a changed one writes exactly one.
- **Data:** `setting_changes` (id, workspace_id, key, value_before, value_after, value_type, actor, at, kind).
- **API and events:** written by the settings write path; event `setting.changed`.
- **UI:** activity log filtered to settings, with both values shown.
- **Repo placement:** settings module, `packages/db/src/schema.ts`, activity log view.
- **Dependencies:** HIS-152, HIS-042, COL-135, HIS-195.
- **Acceptance:**
  - [ ] An unchanged value writes no entry.
  - [ ] A secret change records only that a secret was set.
  - [ ] A dropped offline change writes a `dropped` entry.
  - [ ] The previous value survives later changes.
- **Test plan:** unit tests over the write path; a secret redaction test.
- **Sources:** none external.
- **Baseline:** [~] Workspace settings exist (`workspace_settings`, one row per workspace and key, json value, with `updatedAt` and `updatedBy`) and every write records an entry in `workspace_audit_log` (`workspace-admin.ts:657-664`: action `workspace.settings.changed`, target is the key, `oldValue` the current value, `newValue` the written one). [ ] Missing: a value-type column, secret redaction (old and new values are written verbatim), a `dropped` kind for an offline change, and a no-op check, since the upsert and its entry are written unconditionally.
- **Arabic and RTL:** Values that are labels are localized; keys are never shown to learners, and the entry sentence reads naturally in Arabic.

### HIS-221 Who can see the settings record

- **Parent / sub-features:** parent HIS-220, children HIS-221.1 to HIS-221.3
- **What it does:** States the visibility of the settings record, since it names who changed what and can reveal a member's private choices.
- **Rules and edge cases:**
  1. Every member can see changes to settings that affect them: default role, comment defaults, AI switch, guest policy, retention.
  2. Only owners and members with manage permission see who changed what for those keys; other members see that the value changed and when, without the actor.
  3. A member's personal override (COL-130) is never in the workspace settings record; it is their own data.
  4. A change to a key that a member cannot read at all (a quota on a plan they cannot see) is not shown to them.
  5. An external recipient sees no settings record at all.
  6. The record never includes a member's email, device or presence.
  7. A test asserts a plain member sees the change without the actor and a manager sees the actor.
  8. A test asserts a personal override never appears in the workspace record.
  9. Filtering the record by actor is available to managers only.
  10. An export of the record is available to owners only, as CSV, and states the keys it covers.
- **Data:** no new table; visibility filter at read time.
- **API and events:** settings history read route with role-based projection.
- **UI:** settings history section in the activity log, with the actor column for managers.
- **Repo placement:** activity log route and view.
- **Dependencies:** HIS-220, COL-031, COL-130, HIS-143.
- **Acceptance:**
  - [ ] A plain member sees no actor for a manager-only key.
  - [ ] A personal override never appears in the workspace record.
  - [ ] An external recipient sees nothing.
  - [ ] Owner CSV export states the keys it covers.
- **Test plan:** route tests per role; a projection assertion.
- **Sources:** none external.
- **Baseline:** [ ] No settings change is visible to a member who can see the value. The record itself exists: `workspace_settings` (`packages/db/src/schema.ts:3987`, one row per workspace and key) and `workspace_audit_log` (`:4048`, append-only), and every settings write records an entry with the actor, the key and both values (`packages/db/src/repos/workspace-admin.ts:657-664`). What does not exist is the visibility this entry asks for: `visibleRows` (`packages/core/src/access/audit-view.ts:134`) gives a member only rows where they are the actor or the target, so a value they can see can change under them with nothing shown. Ruled 2026-12-02: the spec is the intent and the code follows it. The behaviour change is a separate PR on `visibleRows`, and this entry stays unticked until it lands.
- **Arabic and RTL:** The actor column is a name with `dir="auto"`; the table mirrors as a list in narrow widths instead of reversing columns.

### HIS-222 Putting a setting back

- **Parent / sub-features:** parent HIS-220, children HIS-222.1 to HIS-222.3
- **What it does:** States what reverting a setting does and what it does not, because "undo" on a setting that already changed behavior is not the same as undo on text.
- **Rules and edge cases:**
  1. Reverting a key sets it to its previous value as a new change, with the actor being the person reverting, not the original changer.
  2. Reverting does not undo the effects the setting already had: comments written under a wider visibility stay, and cards rescheduled stay rescheduled (HIS-195).
  3. The revert confirmation names the effects that will not be undone, per key, from a fixed table.
  4. A revert of a key that changed again since the entry is allowed and states the current value it is replacing.
  5. Reverting a retention change does not restore entries already expired or folded.
  6. A revert is available from the settings history entry for 30 days (proposal); after that the learner changes the setting directly.
  7. Reverting a secret (a passcode, a guest link) is not offered, because the old secret is not stored; the action offered is "clear" or "set a new one".
  8. A test asserts a revert produces a new entry and leaves the original entries untouched.
  9. A test asserts the non-undone effects list is shown for each key that has one.
  10. A revert never touches another key, even when two keys changed in the same action.
- **Data:** no new table; revert path reads `setting_changes`.
- **API and events:** `POST /api/workspaces/:id/settings/:key/revert`; event `setting.reverted`.
- **UI:** revert action on an entry with the effects table.
- **Repo placement:** settings module, activity log view.
- **Dependencies:** HIS-220, HIS-195, HIS-200, COL-135.
- **Acceptance:**
  - [ ] A revert writes a new entry and does not modify the original.
  - [ ] The effects list appears for every key that has one.
  - [ ] A revert of a secret key is not offered.
  - [ ] Reverting retention does not restore expired entries.
- **Test plan:** route tests per key kind; an effects table coverage test.
- **Sources:** none external. The 30 day revert window is a proposal.
- **Baseline:** [~] The entries a revert would read exist, with the previous value stored as a value. [ ] No revert action or route exists, so nothing writes the new entry this entry describes.
- **Arabic and RTL:** The effects list is plain sentences, each localized; the revert action sits at the inline-end of the entry row.

### HIS-223 Settings history and the sync log

- **Parent / sub-features:** parent HIS-220, children HIS-223.1 to HIS-223.3
- **What it does:** Separates a settings change from a sync event, since both can move a value and a learner should not have to guess which happened.
- **Rules and edge cases:**
  1. A settings change is recorded in the settings record; a sync applying a remote settings change is recorded in the sync record (HIS-125) and references the settings entry it applied.
  2. A value that arrives from sync without a matching settings entry is a defect and is logged as `unattributed-setting`.
  3. A device that drops an offline settings change (COL-135) records it in both places: a `dropped` settings entry and a sync record with reason `settings-conflict`.
  4. The settings record never contains transport details: no endpoint, no byte size, no retry count.
  5. The sync record never contains a setting value, only the key and the outcome, so a support log cannot leak a policy choice.
  6. A learner looking at a setting can see both: the last change and the last sync that touched it.
  7. A test asserts an unattributed settings value produces the defect log entry.
  8. A test asserts the sync record holds no value for a settings key.
  9. Cross-references are by id in both directions.
  10. Neither record is pruned by the other's retention; they follow HIS-200.
- **Data:** cross-reference columns on both records.
- **API and events:** both writers.
- **UI:** setting details show the last change and the last sync with times.
- **Repo placement:** settings module, sync module.
- **Dependencies:** HIS-220, HIS-125, COL-135, HIS-200.
- **Acceptance:**
  - [ ] An unattributed value produces a defect entry.
  - [ ] The sync record holds no setting value, asserted on the payload.
  - [ ] Both directions of the cross-reference resolve in a test.
  - [ ] Pruning follows the stated windows independently.
- **Test plan:** unit tests over both writers; a cross-reference test.
- **Sources:** none external.
- **Baseline:** [~] A sync record exists for channels (HIS-125), and a settings change is recorded separately in the audit log. [ ] Nothing ties an audit entry to the sync event that carried the change, and nothing separates a value moved by sync from a value set by a person.
- **Arabic and RTL:** Times use localized formats; key names are never rendered, only their localized labels.

### HIS-224 Settings history for a template or deck

- **Parent / sub-features:** parent HIS-220, children HIS-224.1 to HIS-224.3
- **What it does:** States that object-level settings have their own history, since a deck's retention target and a template's field set change behavior for everyone who uses them.
- **Rules and edge cases:**
  1. Object-level settings (deck retention target, delayed feedback, template field types, share visibility) are recorded per object, not in the workspace record.
  2. A deck setting change is recorded with the actor and both values, and appears in the deck's details, not in the workspace activity log (HIS-146 split).
  3. A template field type change is recorded and requires a schema version bump (COL-140), so the entry names both versions.
  4. A change to a shared object's settings is visible to every member who can read the object.
  5. A change by a member with edit permission is allowed for content settings and recorded with their name; a change to a permission-bearing setting requires owner or manager.
  6. Reverting an object setting follows HIS-222 and states effects that are not undone (a deck's rescheduled cards stay rescheduled).
  7. Object settings history is not compacted, for the same reason as workspace settings.
  8. A test asserts a deck setting change does not appear in the workspace activity log.
  9. A test asserts a template field type change without a version bump is refused.
  10. Object settings history is included in the object's export.
- **Data:** `object_setting_changes` (id, object_kind, object_id, key, before, after, actor, at).
- **API and events:** written by object settings write paths; event `object-setting.changed`.
- **UI:** settings history section in deck and template details.
- **Repo placement:** object settings modules, details views.
- **Dependencies:** HIS-220, HIS-146, COL-140, HIS-195.
- **Acceptance:**
  - [ ] A deck setting change does not appear in the workspace log.
  - [ ] A field type change without a version bump is refused.
  - [ ] Every reader of the object sees the history.
  - [ ] The history appears in the object's export.
- **Test plan:** route tests per object kind; an export assertion.
- **Sources:** none external.
- **Baseline:** [ ] No object settings history exists.
- **Arabic and RTL:** Object setting labels are localized; the history list is plain rows and dates use the reader's locale format.

### HIS-225 Auditing settings changes across a workspace

- **Parent / sub-features:** parent HIS-220, children HIS-225.1 to HIS-225.3
- **What it does:** States the one query an owner actually runs, which is "what changed in this workspace in the last month", across settings, membership and content.
- **Rules and edge cases:**
  1. The audit view takes a date range, defaults to 30 days (proposal), and lists settings, membership and content changes in one chronological list with a kind label.
  2. Each row states kind, actor, target and a one-line summary; expanding shows the detail from the owning record.
  3. The view is available to owners and managers only, and a plain member sees the subset from HIS-221.
  4. Rows never include content text beyond a title, and never a comment body.
  5. The view is capped at 2 000 rows per range (proposal) and states when it is capped, with an action to narrow the range.
  6. Export is CSV, owner only, and writes the same columns the view shows.
  7. The audit view is read-only and records no read.
  8. A test asserts one row per change across all three kinds for a fixture month.
  9. A test asserts the cap is stated rather than silently truncating.
  10. The audit view is not a compliance feature and does not claim tamper evidence; it is a record of what the app did.
- **Data:** no new table; query over the three records.
- **API and events:** `GET /api/workspaces/:id/audit?from=&to=`.
- **UI:** chronological list with kind labels and expandable detail; CSV export.
- **Repo placement:** audit route and view.
- **Dependencies:** HIS-220, HIS-152, HIS-146, HIS-221.
- **Acceptance:**
  - [ ] A fixture month yields one row per change across the three kinds.
  - [ ] The cap is stated with a narrow action.
  - [ ] A plain member sees only their subset.
  - [ ] No row contains comment text.
- **Test plan:** route tests with a fixture month; a role test; a body assertion.
- **Sources:** none external. The 30 day default and 2 000 row cap are proposals.
- **Baseline:** [~] An audit view exists: `packages/core/src/access/audit-view.ts` (filtering, ordering, keyset paging, retention 30-730 days defaulting to 90, CSV and JSON export capped at 100 000 rows) behind `apps/web/src/components/pages/AuditLogPanel.tsx` and `apps/web/src/server/handlers/audit/`, and it already spans areas: `workspace.created`, `workspace.slug.changed`, `member.role.changed`, `member.removed`, `workspace.owner.changed`, `role.created`, `workspace.settings.changed`, `invite.created`, `invite.resent`, `invite.revoked`, `invite.accepted`, `member.joined`, `domain.registered`, `domain.verified`, `workspace.delete.scheduled`, `workspace.delete.canceled`, `workspace.delete.completed` and `workspace.deleted` are all written by `packages/db/src/repos/workspace-admin.ts`. [ ] Missing: a settings-only preset, a `surface` column and hash chaining, as `audit-view.ts` states in its own header.
- **Arabic and RTL:** Kind labels are localized; the list is a single column with the date at the inline-start and the summary following in reading order.
