# 03.15 Automation rule details (full template entries)

**Status:** reachable - `packages/db/src/repos/automations.ts` exists and the import graph reaches it; `packages/db/tests/l7-automations-webhooks-keys.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (verified where cited), `../research/coda-inventory-02-automations-packs-pricing.md` (verified where cited), `../research/notion-inventory-01-databases.md` (database automations exist as a concept).

These entries expand DBS-073 (short entry: triggers row added / property changed / date reached, declarative action list, 60 runs per minute limit, audit entry, per-run depth limit against loops). Ideas from Airtable and Coda research are design inputs only; their plan limits and quotas are vendor-specific and not adopted (nothing-paid rule; our limits are self-host values, proposal).

### DBS-240 Automation rule model

- **Parent / sub-features:** DBS-073. Children: DBS-241 to DBS-249.
- **What it does:** the declarative rule: a trigger, an optional condition, and an ordered action list, with a per-rule on/off toggle and an owner.
- **Rules and edge cases:**
  1. Config: `{ id, databaseId, name, description?, enabled, trigger, condition? (a filter group per DBS-101, or a formula returning boolean), actions: Action[], owner, expiresAt? }` (proposal).
  2. Actions run in order; a failed action stops the run and records the failure with the failing action index (proposal; no partial-retry semantics in v1).
  3. A rule with `expiresAt` disables itself when reached (Coda research section 1, verified as a concept; date is inclusive of that day, proposal).
  4. Rules run as the rule owner, not as a bot with extra rights: an action the owner could not do fails with a permission error (proposal; explicit authority, inspired by Coda's run-as distinction without its bot concept).
  5. Rule storage is a new table `automation_rules` (new migration, number assigned at implementation); rules live per database and move with template duplication (DBS-078).
  6. A rule runs with the rule owner's read and write permissions (row visibility per the PRM lane's entries, `unknown` until that lane lands), and its actions never touch rows outside its database (no cross-database rules in v1, proposal).
- **Data:** `automation_rules` table (fields above, config JSON); run history table per DBS-247.
- **API and events:** CRUD `db.automations.*` (proposal); events `automation.triggered`, `automation.action_completed`, `automation.run_failed` on the plugin event bus (existing anchor per DBS-073).
- **UI:** automation list per database (name, trigger summary, enabled toggle, last run status), editor panel.
- **Repo placement:** core `packages/core/src/databases/automations.ts` (new), db repo `packages/db/src/repos/automations.ts` (new), web editor `apps/web/src/components/database/AutomationEditor.tsx` (new), tests `packages/core/tests/automations.test.ts` (new).
- **Dependencies:** DBS-073, DBS-078, DBS-101, DBS-118, DBS-119, PRM entries.
- **Acceptance:**
  - [ ] Config validation per field (unknown action type refused with a reason).
  - [ ] Expiry, owner-authority and no-cross-database rules tested.
- **Test plan:** unit; integration with a test event bus.
- **Sources:** rule structure (When/Then/If/And Then) per `coda-inventory-02-automations-packs-pricing.md` section 1 (verified as a concept); authority model proposal.
- **Baseline:** [ ] no automation rule model over databases: `packages/db/src/automation-engine.ts` and `automation-executors.ts` do not read `db_rows`, and `packages/core/src/databases/rules.ts` is property validation, not automation.
- **Arabic and RTL:** rule names and descriptions are `dir="auto"`; the editor panel mirrors.

### DBS-241 Trigger: row added and row changed

- **Parent / sub-features:** DBS-240. Children: none.
- **What it does:** fires when a row is created, or when a listed property changes on a row.
- **Rules and edge cases:**
  1. Row-added fires once per created row, including rows from import, API and forms (proposal; each source fires the trigger, no silent bulk exemption).
  2. Row-changed takes a property list; only changes to those properties fire it. Computed properties (formula, rollup, AI output) never fire triggers (Coda research section 1 documents the same exclusion, verified as a concept; prevents computation cascades).
  3. A change made by an automation fires other row-changed triggers, subject to the depth limit (DBS-248), so chains are possible but bounded (proposal; Airtable's "existing records never trigger" semantics is not adopted: we fire on match-change per rule 4).
  4. Match-change semantics: a row-changed trigger with a condition fires when the row newly matches the condition (enters the set), not on every change while matching (proposal; re-entry requires leaving the set first, same as Airtable's leave-and-re-match, verified concept).
  5. A bulk edit of N rows queues N runs, each subject to rate limiting (DBS-246); the queue is per database.
  6. Undo of the edit does not undo the automation's effects; the run record links the cause edit for the audit view (proposal).
- **Data:** trigger `{ type: 'row_added' }` or `{ type: 'row_changed', propertyIds: string[], }`.
- **API and events:** trigger evaluation hooks the row write path (post-commit, proposal).
- **UI:** trigger picker with property multi-select and "fires once per row entering the condition" explainer text.
- **Repo placement:** as DBS-240.
- **Dependencies:** DBS-072 (bulk undo linkage), DBS-073, DBS-240, DBS-246, DBS-248.
- **Acceptance:**
  - [ ] Match-change enter/leave semantics tested with a flip-flopping value (fires once per entry).
  - [ ] Computed-property exclusion tested.
  - [ ] Bulk edit queues one run per row.
- **Test plan:** unit; integration.
- **Sources:** trigger kinds and exclusions per `coda-inventory-02-automations-packs-pricing.md` section 1 and `airtable-inventory-01-views-automations-interfaces.md` section automations (verified as concepts); enter-set semantics per the Airtable research (verified concept); our adoption decisions proposal.
- **Baseline:** [ ] no row-added or row-changed trigger for databases: `packages/db/src/automation-engine.ts` has no `db_rows` trigger and `packages/core/src/databases/button.ts` only names `run_automation` as an action id.
- **Arabic and RTL:** explainer text localizes.

### DBS-242 Trigger: date reached

- **Parent / sub-features:** DBS-240. Children: RMD-001 (reminder targets, 13 lane owns), CAL-006.
- **What it does:** fires when a date property on a row reaches a configured offset (on the day, N days before, N days after).
- **Rules and edge cases:**
  1. Config: `{ type: 'date_reached', propertyId, offsetDays: int, atTime: '09:00' (workspace zone, proposal) }`.
  2. Evaluation runs on a scheduler tick (hourly, proposal); a rule fires for rows whose adjusted date falls in the tick window and has not fired before (fired-set persisted per rule and row).
  3. Changing the row's date after a fire re-arms the trigger for the new date (the fired key includes the date value, proposal).
  4. Empty date values never fire; date ranges fire on the start date.
  5. The scheduler tick is workspace-local time (CAL-004 display rules do not apply; scheduling uses the workspace zone, proposal).
- **Data:** trigger config; fired-set table `automation_fires (ruleId, rowId, dateValue)` (new migration, number assigned at implementation).
- **API and events:** scheduler per the runtime's job mechanism (existing mechanism `unknown`; confirm at implementation).
- **UI:** offset picker ("3 days before at 9:00"), per-row "will fire" preview in the rule editor (proposal).
- **Repo placement:** as DBS-240.
- **Dependencies:** CAL-004, DBS-240, RMD-001 (13 lane owns).
- **Acceptance:**
  - [ ] Tick window and fired-set dedupe tested with a fake clock.
  - [ ] Re-arm on date change tested.
  - [ ] Timezone test: a rule at 09:00 Cairo fires at 09:00 Cairo.
- **Test plan:** unit with fake clock.
- **Sources:** time-based triggers per `coda-inventory-02-automations-packs-pricing.md` section 1 (verified as a concept); fired-set design proposal.
- **Baseline:** [ ] no date-reached trigger over database rows: the automation engine in `packages/db/src/automation-engine.ts` has no database path.
- **Arabic and RTL:** the preview shows dates per the editor's locale.

### DBS-243 Trigger: form submitted and webhook

- **Parent / sub-features:** DBS-240. Children: DBS-210 (forms), INT lane (webhooks).
- **What it does:** fires when a form submission creates a row, or when an external webhook posts to the rule's URL.
- **Rules and edge cases:**
  1. Form-submitted fires after the row exists with the submission's values (spam-filtered submissions never fire it, DBS-208 rule 5).
  2. Webhook rules get a per-rule secret URL (generated, revocable, proposal); a POST creates a row from the payload's mapped fields and then fires the rule (Coda documents webhook triggers as a concept, verified; our mapping design proposal).
  3. Payload mapping: JSON keys to properties by config; unmapped keys are dropped; a payload missing a required property creates the row with the validation failure recorded and the run failed (proposal; no silent partial rows).
  4. Rate limiting per URL applies (shared limiter, INT lane coordinate); abuse locks the URL, not the workspace.
  5. Rotating the secret invalidates old URLs immediately; the rule stays configured (proposal).
- **Data:** trigger config with `webhookSecret` reference (secret stored server-side only, never returned by API after creation, proposal).
- **API and events:** webhook endpoint route (proposal `POST /api/automations/hook/<ruleId>`; INT lane owns the gateway, coordinate).
- **UI:** secret URL with copy-once display and rotate action.
- **Repo placement:** as DBS-240 plus the web route (new).
- **Dependencies:** DBS-210, DBS-240, INT-lane webhook entries (`unknown` until that lane lands).
- **Acceptance:**
  - [ ] Secret rotation and old-URL rejection tested.
  - [ ] Missing-required-property failure recorded, no partial row.
  - [ ] Spam-filtered submissions do not fire (DBS-210 integration).
- **Test plan:** unit; endpoint tests.
- **Sources:** webhook triggers per `coda-inventory-02-automations-packs-pricing.md` section 1 (verified as a concept); mapping and secret rules proposal.
- **Baseline:** [ ] no form-submitted or webhook trigger: `apps/web/src/components/databases/DatabaseForm.tsx` writes a row and emits no event, and no webhook route exists under `apps/web/src/server/handlers/databases`.
- **Arabic and RTL:** none beyond the editor panel.

### DBS-244 Actions: row operations

- **Parent / sub-features:** DBS-240. Children: none.
- **What it does:** actions that create, update, duplicate or delete rows in the same database.
- **Rules and edge cases:**
  1. `update_row`: sets listed properties on the trigger row; values are constants, copies of other properties, or formulas evaluated with the trigger row as context (Coda allows formula actions, verified concept; our formula subset per the formula reference file).
  2. `create_row`: creates a row from a property-value map; required-property failures fail the run with the validation reason (no partial rows).
  3. `duplicate_row`: copies the trigger row with a value map applied on top (proposal).
  4. `delete_row`: moves the trigger row to trash (soft delete, DBS-070), never permanent delete (proposal; recoverable automation).
  5. Every row action runs with the rule owner's authority (DBS-240 rule 4) and writes its changes with the automation attribution (created by "Automation: <rule name>" in history, proposal).
- **Data:** action configs in the rule's `actions` array.
- **API and events:** actions use the same row write path as the UI (single validation path, DBS-220).
- **UI:** action editor rows with per-action config forms.
- **Repo placement:** as DBS-240.
- **Dependencies:** DBS-070, DBS-220, DBS-240, formula entries.
- **Acceptance:**
  - [ ] Each action's success and validation-failure path tested.
  - [ ] Attribution recorded in row history.
- **Test plan:** unit; integration.
- **Sources:** action kinds per `coda-inventory-02-automations-packs-pricing.md` section 1 (verified as concepts); soft-delete-only rule proposal.
- **Baseline:** [ ] no row-operation actions: `packages/core/src/databases/button.ts` lists `create_row` as a button action only, and there is no rule engine to run a list of actions.
- **Arabic and RTL:** action labels and validation reasons localize.

### DBS-245 Actions: notify and external

- **Parent / sub-features:** DBS-240. Children: NTF entries, INT lane.
- **What it does:** actions that notify people or call external services.
- **Rules and edge cases:**
  1. `notify`: an in-app notification to listed members or the person in a person property, subject to NTF-001's gate and quiet hours (no bypass, NTF-005 `[unverified]`); the notification carries the row link and the rule name.
  2. `send_email`: to members only in v1 (Airtable's free-plan collaborator-only email constraint is the right instinct for spam safety, concept verified; our rule proposal); arbitrary external addresses are not supported in v1.
  3. `push_button`: runs a button property's configured action on the trigger row (DBS-023 chaining, proposal).
  4. External integrations (Slack-like webhooks out) are v2 and require the INT lane's credential storage; a rule with an unconfigured integration fails with a setup-needed error, never silently skips (proposal).
  5. Notify and email content supports property interpolation `{property}` with the same missing-value rule as templates (DBS-078 rule 5: placeholder kept, flagged).
- **Data:** action configs; notification payloads per NTF.
- **API and events:** NTF and email through the platform services (entries in lanes 13/14; coordinate event names).
- **UI:** action forms with recipient and message editors.
- **Repo placement:** as DBS-240.
- **Dependencies:** DBS-023, DBS-078, DBS-240, NTF entries, INT lane.
- **Acceptance:**
  - [ ] Quiet-hours gating tested (suppressed, not dropped).
  - [ ] Members-only email refusal tested.
  - [ ] Unconfigured-integration error tested.
- **Test plan:** unit; NTF integration.
- **Sources:** notify and email actions per `coda-inventory-02-automations-packs-pricing.md` section 1 and collaborator-only email per `airtable-inventory-01-views-automations-interfaces.md` (verified as concepts); adoption decisions proposal.
- **Baseline:** [ ] no notify or external action for databases: nothing in `packages/core/src/databases` emits a notification or calls an external service.
- **Arabic and RTL:** interpolated messages are `dir="auto"`; notification text localizes.

### DBS-246 Rate limits and quotas

- **Parent / sub-features:** DBS-240. Children: none.
- **What it does:** keeps automation load bounded and visible.
- **Rules and edge cases:**
  1. Per-database queue with a rate of 60 runs per minute (pinned from DBS-073); excess runs queue, they do not drop.
  2. Per-rule daily cap of 1000 runs (proposal; a rule past its cap pauses until the next day and shows "paused by daily cap" with a resume action).
  3. Queued runs older than 24 hours are dropped with a "dropped: queue too old" history record (proposal).
  4. No vendor plan tiers are copied: limits are fixed self-host values (proposal; the Airtable and Coda quota tables are vendor pricing, not adopted, nothing-paid rule).
  5. Workspace admins see the per-database queue depth in the automation settings (proposal).
- **Data:** queue and counters in Redis or the equivalent existing mechanism (`unknown`; confirm at implementation).
- **API and events:** `automation.paused` event on cap.
- **UI:** paused banner, queue depth display.
- **Repo placement:** as DBS-240.
- **Dependencies:** DBS-240.
- **Acceptance:**
  - [ ] 60/minute rate test with a burst of 200 triggers (all run, none dropped).
  - [ ] Daily cap pause and resume tested.
  - [ ] 24-hour drop record tested.
- **Test plan:** unit with fake clock; load test.
- **Sources:** run limits exist per `airtable-inventory-01-views-automations-interfaces.md` (verified as a concept, values not adopted); our values proposal.
- **Baseline:** [ ] no automation rate limits or quotas: there is no automation runner for database rows to limit.
- **Arabic and RTL:** banner text localizes.

### DBS-247 Run history and audit

- **Parent / sub-features:** DBS-240. Children: DBS-073 audit requirement.
- **What it does:** every run writes an auditable record; failures notify the rule owner.
- **Rules and edge cases:**
  1. Record per run: `{ id, ruleId, triggerRowId, cause ('manual' | trigger kind), status ('succeeded' | 'failed' | 'dropped'), startedAt, finishedAt, actions: [{ index, type, status, error? }] }` (proposal).
  2. History is filterable by status (succeeded, failed, dropped) and per rule (Airtable documents status filtering, verified concept).
  3. Failure notification goes to the rule owner (Airtable notifies the last enabler, verified concept; ours notifies the owner, proposal) through NTF-001's gate.
  4. History retention is 90 days, then records are compacted to per-day counts (proposal; keeps the audit queryable without unbounded growth).
  5. Run records are workspace data: exportable with the workspace export (DBS-170 family, proposal addition).
- **Data:** `automation_runs` table (new migration, number assigned at implementation).
- **API and events:** `db.automations.runs.list` (proposal).
- **UI:** per-rule activity view with per-action error details (Coda documents per-rule activity with error details, verified concept).
- **Repo placement:** as DBS-240; UI `apps/web/src/components/database/AutomationActivity.tsx` (new).
- **Dependencies:** DBS-170, DBS-240, NTF entries.
- **Acceptance:**
  - [ ] Record fields written for success, failure and drop paths.
  - [ ] Status filter and owner notification tested.
  - [ ] Retention compaction tested with a fake clock.
- **Test plan:** unit; integration.
- **Sources:** per-rule activity and status filters per `coda-inventory-02-automations-packs-pricing.md` section 1 and `airtable-inventory-01-views-automations-interfaces.md` (verified concepts); retention values proposal.
- **Baseline:** [ ] no automation run history: `packages/db/src/repos/database-import-runs.ts` records imports, not automation runs.
- **Arabic and RTL:** the activity view localizes and mirrors.

### DBS-248 Loop prevention and depth limits

- **Parent / sub-features:** DBS-240. Children: none.
- **What it does:** automations can trigger automations, but never forever.
- **Rules and edge cases:**
  1. A run carries a depth counter; a run triggered by another run starts at parent depth + 1; depth 5 stops the chain with a "loop limit" failure record on the run that would exceed it (per-run depth limit pinned from DBS-073, value proposal).
  2. A rule that would directly trigger itself (its action touches a property its trigger watches) is refused at save time with a cycle explanation (static check, proposal).
  3. Cycles through two or more rules cannot be caught statically; they are caught by rule 1's depth counter and shown as a repeated-pattern warning after 3 consecutive depth-limit hits (proposal).
  4. Button-triggered runs (DBS-023) start at depth 1 (a human click is depth 0, its direct automation depth 1, proposal).
- **Data:** depth on the run record (DBS-247).
- **API and events:** none new.
- **UI:** save-time cycle error; repeated-pattern warning banner with the chain shown.
- **Repo placement:** as DBS-240.
- **Dependencies:** DBS-023, DBS-073, DBS-240, DBS-247.
- **Acceptance:**
  - [ ] Depth-5 cutoff tested with a constructed 2-rule cycle.
  - [ ] Save-time self-cycle refusal tested.
  - [ ] Repeated-pattern warning tested.
- **Test plan:** unit; integration with a cycle fixture.
- **Sources:** loop prevention exists per `coda-inventory-02-automations-packs-pricing.md` section 1 ("no automation-triggers-automation", verified concept; we allow bounded chaining instead, proposal decision recorded).
- **Baseline:** [ ] no loop prevention or depth limit: there is no rule engine, so nothing recurses.
- **Arabic and RTL:** error and warning text localizes.

### DBS-249 Automation testing and dry run

- **Parent / sub-features:** DBS-240. Children: none.
- **What it does:** testing a rule before enabling it, against a chosen row.
- **Rules and edge cases:**
  1. "Test with row" runs the rule against a user-chosen row in dry-run mode: actions are computed and listed but not applied (proposal; Airtable and Coda both have test modes that apply changes, verified concepts; we do dry-run to keep tests side-effect-free, decision recorded).
  2. The dry run shows each action with its computed result (values it would set, notification it would send) and the condition evaluation with per-clause outcomes (DBS-101 display).
  3. A rule that was never dry-run shows a "untested" marker in the list (proposal; Airtable requires trigger testing, verified concept, we nudge instead of require).
  4. Enabling a rule with a validation error in any action config is refused with the error list (proposal).
- **Data:** none new (dry runs are not persisted in v1, proposal).
- **API and events:** `db.automations.test` (proposal).
- **UI:** dry-run panel with per-action results; untested marker.
- **Repo placement:** as DBS-240.
- **Dependencies:** DBS-101, DBS-240.
- **Acceptance:**
  - [ ] Dry run computes without writing (asserted by a no-op database spy).
  - [ ] Per-clause condition display tested.
  - [ ] Enable-with-error refusal tested.
- **Test plan:** unit; UI tests.
- **Sources:** testing discipline per `airtable-inventory-01-views-automations-interfaces.md` and `coda-inventory-02-automations-packs-pricing.md` section 1 (verified concepts); dry-run choice proposal.
- **Baseline:** [ ] no automation testing or dry run: no rule model exists to test.
- **Arabic and RTL:** the panel localizes and mirrors.
