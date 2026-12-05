# 12.27 History of quota and limit changes

**Status:** reachable - `packages/core/src/entitlements/over-limit.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-bounded-body.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/bounded-body.ts` (`MAX_ITEM_CONTENT_BYTES`, `MAX_VERSIONS_PER_MANIFEST`, `MAX_ITEMS_PER_VERSION`, `MAX_CONTENT_DEPTH`, `MAX_CONTENT_NODES`), `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS`, `WS_MAX_MESSAGE_CHARS`), and the limit tables in `packages/db/src/schema.ts`: `limit_versions` (key, value, unit, effectiveFrom, note, author, createdAt) and `limit_changes` (tableVersion, key, field, oldValue, newValue, reason, author, createdAt), written together by `packages/db/src/repos/plan-lifecycle.ts` in one transaction and read by `GET /api/plans/limits`. Also in the tree and relevant to every entry below: the typed table in `packages/core/src/plans/limits.ts` (`LIMITS`, `LIMIT_TABLE_VERSION` 1, `RETIRED_LIMITS` empty today, `getLimit`, and the `unlimited` sentinel), the over-limit state in `packages/core/src/entitlements/over-limit.ts` (`computeOverLimitAreas` per area from live usage, `overLimitClears`, and its stated semantics), the warning ledger (`limit_warnings` one row per limit key, share and cycle with the usage at firing, and `warning_dismissals` per member), and the notice ledger (`notice_sends` per change key and workspace with old value, new value, effective date and a `cause` of `'scheduled'` or `'date-changed'`, where a `''` workspace row records that the change affected nobody, plus `notice_dismissals` per admin). Also checked: HIS-220 (every workspace setting change is recorded), COL-242 (quotas per workspace and per member), COL-244 (changing a limit without breaking what exists). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A limit that moves is a change to what the app will accept. Some limits are constants in code, but the plan-limit table already has its own version rows and audit rows; what no entry below can rely on is a record of a release-driven constant change, a scope on the record, or a member-facing explanation.

### HIS-330 A limit change is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-330.1 to HIS-330.3
- **What it does:** Writes one record per limit change with the old value, the new value, the scope and the actor, whether the change came from a release or from a workspace owner.
- **Rules and edge cases:**
  1. A record holds the limit key, the old value, the new value, the unit, the scope and the actor.
  2. A release-driven change records actor `system` with the app version, so it can be traced to a deploy.
  3. A workspace-owner change records the member and the workspace.
  4. A change that sets the same value writes nothing.
  5. Records are kept with the settings history and follow its retention (HIS-220).
  6. A record is written in the same transaction as the value change.
  7. A test asserts one record per change and none for a no-op.
- **Data:** `limit_changes` (id, key, value_before, value_after, unit, scope, actor, app_version, at); migration: `limit_changes` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** written by the limit write path; event `limit.changed`.
- **UI:** a limit section in the workspace activity log for owner-driven changes.
- **Repo placement:** `packages/core/src/limits/history.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** HIS-220, COL-240, COL-244.
- **Acceptance:**
  - [ ] One record per change with both values.
  - [ ] A release change records the app version.
  - [ ] A no-op writes nothing.
  - [ ] The record is written in the same transaction.
- **Test plan:** unit tests over the write path; a no-op test; a transaction test.
- **Sources:** none external.
- **Baseline:** [~] A limit change is recorded, twice: `limit_versions` keeps one row per value with the unit, an `effectiveFrom`, a note and an author, and `limit_changes` keeps an audit row naming the table version, the field, the old and new value, the reason and the author. `packages/db/src/repos/plan-lifecycle.ts` writes both inside one transaction, and `GET /api/plans/limits` returns the newest 50 audit rows. What is missing: no workspace scope on either row, no event, and no record for the constants that still live in code. A release-driven change is traceable to the limit table's version rather than to a deploy: `limit_changes.table_version` names `LIMIT_TABLE_VERSION` (1), and `RETIRED_LIMITS` is the mechanism for a key that a later table drops, empty today.
- **Arabic and RTL:** Values and units use Western digits; the record sentence is Arabic-ready.

### HIS-331 Content accepted under an older limit

- **Parent / sub-features:** parent HIS-330, children HIS-331.1 to HIS-331.2
- **What it does:** States that a lowered limit never invalidates content already accepted, and records the limit value each object was accepted under.
- **Rules and edge cases:**
  1. Each object records the limit value in force when it was written, for the limits that applied to it.
  2. A lowered limit marks objects above the new value as over-limit and keeps them readable and exportable.
  3. An over-limit object cannot be edited in a way that increases its size, but can be edited to reduce it.
  4. A raised limit clears the over-limit mark on the next read, with no migration.
  5. The over-limit list is per workspace and sorted by size, and the count is exact.
  6. A test asserts a lowered limit leaves content readable and blocks only an enlarging edit.
- **Data:** `accepted_limit_value` per object per key; no new table.
- **API and events:** written at object creation; no new event.
- **UI:** an over-limit label and the sorted list on the workspace settings screen.
- **Repo placement:** `packages/core/src/limits/over.ts` (new).
- **Dependencies:** HIS-330, COL-244, COL-242.
- **Acceptance:**
  - [ ] Content stays readable after a lower limit.
  - [ ] An enlarging edit is refused, a reducing one is allowed.
  - [ ] A raised limit clears the mark on the next read.
  - [ ] The over-limit count is exact.
- **Test plan:** unit tests per direction; an edit test; a list-count test.
- **Sources:** none external.
- **Baseline:** [~] The enforcement half already exists and is stated: `computeOverLimitAreas` (`packages/core/src/entitlements/over-limit.ts`) computes the over-limit state per area on every request from the same typed table the refusals use, `overLimitClears` says when it clears on a plan change, and the header states the semantics this entry asks for: reads, search, export and deletion keep working, creation and growth stop, an edit that does not grow the counted thing is allowed, a bulk edit that would grow refuses as a whole, published items keep working, nothing is deleted to fit a smaller plan, and local-first work is unaffected. `over_limit_events` records each `'entered'` and `'cleared'` with a JSON usage map. What is missing is the per-object half: no object records the limit value it was accepted under, and there is no per-workspace over-limit list sorted by size with an exact count.
- **Arabic and RTL:** The over-limit label is one Arabic-ready word; sizes use Western digits with a localized unit.

### HIS-332 Explaining a limit change to a member

- **Parent / sub-features:** parent HIS-330, children HIS-332.1 to HIS-332.2
- **What it does:** Gives a member one sentence about a change that affects their content, with the old value, the new value and what it means for them.
- **Rules and edge cases:**
  1. A member is told once when a change makes any of their objects over-limit.
  2. The sentence names the limit, both values and the count of their affected objects.
  3. The sentence offers one action: open the over-limit list filtered to their objects.
  4. A member whose content is unaffected is not told.
  5. A release-driven change that affects nobody writes no message.
  6. The message is sent at most once per change per member.
  7. A test asserts the count and that an unaffected member gets nothing.
- **Data:** notification of class limit; no new table.
- **API and events:** written after the change is applied; event `limit.notified`.
- **UI:** in-app message with the filtered list link.
- **Repo placement:** `packages/core/src/limits/notify.ts` (new).
- **Dependencies:** HIS-330, HIS-331, COL-091.
- **Acceptance:**
  - [ ] One message per change per affected member.
  - [ ] Both values and the count are named.
  - [ ] An unaffected member gets nothing.
  - [ ] The action opens the filtered list.
- **Test plan:** notification-count tests; an unaffected-member test; a link test.
- **Sources:** none external.
- **Baseline:** [~] A notice path exists and is narrower than this entry: `notice_sends` records one row per change key and workspace with the limit key, both values, the effective date and a cause, and a `''` workspace row is how "this change affected nobody" is recorded (LIM-003 rule 4). Admins can dismiss a notice through `notice_dismissals`, and members get per-share warnings through `limit_warnings` with `warning_dismissals`. What is missing is the member sentence this entry asks for: it is per workspace rather than per member, it does not count a member's own affected objects, and it offers no filtered-list action.
- **Arabic and RTL:** The sentence is one Arabic-ready string with Western digits.

### HIS-333 Undoing a limit change

- **Parent / sub-features:** parent HIS-330, children HIS-333.1 to HIS-333.2
- **What it does:** Lets an owner put a limit back to its previous value and states what that does and does not restore.
- **Rules and edge cases:**
  1. An owner can restore a limit to the value in the previous record, within 30 days (proposal).
  2. The restore writes a new record rather than deleting the earlier one.
  3. Restoring a limit clears over-limit marks created by that change and does not restore content deleted under it.
  4. A restore cannot go below the platform's own floor for that limit.
  5. A restore is refused when a later change already moved the same limit, with the later change shown.
  6. A test asserts a new record, cleared marks and refusal after a later change.
- **Data:** `limit_changes`; no new table.
- **API and events:** `POST /api/limits/:key/restore`; event `limit.restored`.
- **UI:** a restore action on the change record with the window stated.
- **Repo placement:** `packages/core/src/limits/restore.ts` (new).
- **Dependencies:** HIS-330, HIS-331, COL-244.
- **Acceptance:**
  - [ ] The restore writes a new record.
  - [ ] Over-limit marks from that change clear.
  - [ ] Deleted content is not restored.
  - [ ] A later change blocks the restore with a reason.
- **Test plan:** unit tests with fixed clocks; a mark-clearing test; a refusal test.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [~] A limit can already be changed and the change is versioned with its effective date, but there is no undo: `limit_versions` appends, and nothing reads an older row back to restore it.
- **Arabic and RTL:** The restore sentence is Arabic-ready; values use Western digits.

### HIS-334 Limit changes in export and backup

- **Parent / sub-features:** parent HIS-330, children HIS-334.1 to HIS-334.2
- **What it does:** Includes the limit change record in a workspace export and in a backup, so the account's history of what it would accept is portable.
- **Rules and edge cases:**
  1. A backup includes limit changes with keys, values and actors.
  2. A workspace export includes owner-driven changes and release changes that affected that workspace.
  3. A restore keeps limit changes and never reapplies an old limit value.
  4. An export states the count of records and caps at 5,000 (proposal).
  5. A restored backup whose limit records reference an unknown key keeps the record and marks it unknown.
  6. A test asserts a restore does not change any live limit.
- **Data:** backup manifest section `limit_changes`.
- **API and events:** backup and export routes carry the section.
- **UI:** export options list the section with a count.
- **Repo placement:** `packages/db/src/backup.ts`; export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-330, HIS-050, HIS-051.
- **Acceptance:**
  - [ ] A backup carries limit changes.
  - [ ] A restore changes no live limit.
  - [ ] An unknown key is marked, not dropped.
  - [ ] The cap is stated with its count.
- **Test plan:** unit tests over backup and restore; an unknown-key test; a cap test.
- **Sources:** none external; the 5,000 cap is our proposal.
- **Baseline:** [ ] Neither `limit_versions` nor `limit_changes` is referenced by the backup, the transfer export or the workspace export, so limit history exists in the database and travels nowhere.
- **Arabic and RTL:** Section headings are Arabic-ready; keys stay Latin.

### HIS-335 What a limit change never rewrites

- **Parent / sub-features:** parent HIS-330, children HIS-335.1 to HIS-335.2
- **What it does:** Fixes the boundaries: a limit change never edits content, never changes a published version and never rewrites an activity entry.
- **Rules and edge cases:**
  1. A limit change never modifies stored content, only the acceptance rule.
  2. A published channel version stays valid after a limit drop and is still served to subscribers (COL-245).
  3. An activity entry written before the change keeps its text and its numbers.
  4. A quota count is recomputed from live rows and never adjusted by a limit change.
  5. A limit change does not alter a page's review date or its version numbering.
  6. A test asserts an over-limit page keeps its version numbers and its activity entries.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/limits/index.ts` (new).
- **Dependencies:** HIS-330, COL-245, HIS-029.
- **Acceptance:**
  - [ ] Content is never edited by a limit change.
  - [ ] A published version stays valid.
  - [ ] Old activity entries keep their numbers.
  - [ ] Quota counts are recomputed, not adjusted.
- **Test plan:** unit tests asserting no write outside the limit record; a published-version test; an activity test.
- **Sources:** none external.
- **Baseline:** [~] The boundary is stated for the over-limit case and undecided for the rest. `packages/core/src/entitlements/over-limit.ts` states that nothing is deleted to fit a smaller plan, that retention keeps running while over, that published items keep working, that a non-growing edit is allowed and that local-first work is unaffected. What no code states is the record side: that an activity entry keeps its numbers, that a quota count is recomputed rather than adjusted, and that a page's review date and version numbering are untouched by a limit change. Some limits are constants in code (`LIMITS`, `LIMIT_TABLE_VERSION` 1) and some are rows in `limit_versions`, and the two are not reconciled anywhere.
- **Arabic and RTL:** Copy is Arabic-ready; the rule is direction-neutral.
