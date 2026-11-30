# 65.4 Database repositories: forms, designs and plans (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/{forms,designs,plans-usage,plan-lifecycle}.ts` (headers, exported surface, and the bodies cited), `packages/db/src/migrations/{041,042,043,049,050,051}-*.ts` and `packages/db/src/sync.ts` (`SKIP_TABLES`). The forms handlers have an as-built entry in `50-handlers-as-built/08-form-fields-and-submission-handlers.md`; the storage rules here are what that entry does not state. Designs and the plans pair have no entry anywhere. Nothing here was executed; every rule was read in code.

### DBR-131 `repos/forms.ts`: forms, submissions, tokens, drafts and abuse counters

- **Parent / sub-features:** DBR. Parent DBX-112. Siblings DBR-132 to DBR-134.
- **What it does:** Persists the whole form model: forms and fields, published versions, submissions with idempotency, submitter tokens, drafts, abuse counters, uploads, deletion requests, the audit log and the mirror into a database.
- **Rules and edge cases:**
  1. Validation rules live in `@learning-hub/core/forms`. The repo stores outcomes and never re-implements a rule (header).
  2. Secrets are stored as SHA-256 hashes: `hashSecret` is `createHash('sha256')`, the idempotency key is hashed as `sha256(formId:idempotencyKey)` so the same key under two forms cannot collide, and a submitter token is hashed before storage.
  3. A repeated submission with the same idempotency key and the same values returns `{ kind: 'duplicate' }` with the original row. The same key with a different body returns `{ kind: 'conflict' }` (rule 3). A key row whose submission is gone also answers `conflict`.
  4. Public ids are `f` plus 16 random bytes base64url; submission tokens are `fst.` plus 24 random bytes base64url. Both use `node:crypto`, so this repo is server-side only and is not usable from the webview worker.
  5. Abuse counters are per form, per kind, per day: `countAbuseEvent` increments the existing row or inserts count 1.
  6. This repo does not use `withTransaction` anywhere (0 occurrences). A submission is written as separate statements: the submission row, then the idempotency key, then the token. A crash between them can leave a submission without its key, so a retry with the same key would create a second submission.
  7. `mirrorSubmissionToDatabase` copies a response into the form's database as a row, mapping the title property to the row page title. It swallows every error and returns `null`, so a failed mirror is invisible to the caller and the response stays only in `form_submissions`.
  8. Every forms table is device-local (`SKIP_TABLES`): public links, tokens, drafts and abuse counters are secrets or per-device readings, and responses belong to the owner's server.
- **Data:** `forms`, `form_fields`, `form_versions`, `form_submissions`, `form_submission_keys`, `form_submission_tokens`, `form_drafts`, `form_abuse_events`, `form_uploads`, `form_deletion_requests`, `form_audit_log`, `form_upload_blobs`.
- **API and events:** `apps/web/src/server/handlers/forms/route.ts` (`createForm`), `f/[publicId]/submit/route.ts` (`recordSubmission`) (verified); field and token routes are in `50-handlers-as-built/08-form-fields-and-submission-handlers.md`.
- **UI:** `apps/web/app/forms/page.tsx` renders `apps/web/src/components/forms/FormsWorkspace.tsx` (owner side); the public form is `apps/web/src/components/forms/PublishedForm.tsx`.
- **Repo placement:** `packages/db/src/repos/forms.ts` (1010 lines, 56 exports).
- **Dependencies:** DBX-112 to DBX-114 (tables), DBR-112 (row creation for the mirror), core `@learning-hub/core/forms`.
- **Acceptance:**
  - [ ] The same idempotency key with the same body answers `duplicate`.
  - [ ] The same key with a different body answers `conflict`.
  - [ ] A failed mirror leaves the response readable through `form_submissions` (current behavior).
- **Test plan:** `packages/db/tests/forms-repo.test.ts` (372 lines).
- **Sources:** `repos/forms.ts` header, `recordSubmission`, `countAbuseEvent`, `mirrorSubmissionToDatabase`, `hashSecret` (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** answers are JSON; the form's own direction is a UI concern.

### DBR-132 `repos/designs.ts`: the user's design documents

- **Parent / sub-features:** DBR. Parent DBX-104. Sibling DBR-131.
- **What it does:** Stores the user's own `lhdesign` documents: list, get, get active, create, update, archive, restore, set active, and list ids.
- **Rules and edge cases:**
  1. Every document passes `coerceDocument` (core validator) before it is written, so a row is always a legal theme. The editor, the importer and the sync merge all go through it here rather than trusting their caller.
  2. Built-in palettes are not rows and cannot be edited: `createDesign` refuses a document whose id collides with a built-in, and the editor opens an editable copy through core `startFromBuiltin`.
  3. Removal is `archiveDesign` (sets `archived_at`), not a delete. The header's reason is that sync has no tombstone for this table, so a hard delete would come back on the next merge.
  4. `MAX_DESIGNS` is 200. `setActiveDesign` clears the active slot and then sets one row active, so at most one design is active; passing null clears it, and passing a built-in id also clears it because a built-in needs no row. Setting an archived design throws `DesignConflictError`, and `getActiveDesign` is what the app reads for its theme.
  5. The table is not device-local: designs merge, keyed by `design:${design_id}` in `sync.ts`.
- **Data:** `designs`.
- **API and events:** `apps/web/src/server/handlers/designs/route.ts` (`listDesigns`, `createDesign`) (verified).
- **UI:** N/A (no page or component under `apps/web/app` or `apps/web/src/components` references `/api/designs`; verified by search).
- **Repo placement:** `packages/db/src/repos/designs.ts` (320 lines).
- **Dependencies:** DBX-104 (table), core `coerceDocument` and `startFromBuiltin`, `sync.ts` natural key `design:<design_id>`.
- **Acceptance:**
  - [ ] Creating a design whose id matches a built-in is refused.
  - [ ] Archiving a design keeps its row and hides it from the list.
  - [ ] Setting a second design active leaves one active.
  - [ ] Setting an archived design throws `DesignConflictError`.
- **Test plan:** `packages/db/tests/designs-repo.test.ts`.
- **Sources:** `repos/designs.ts` header and exports (read); `sync.ts` natural key (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** a design document carries its own typography and direction tokens; the repo stores it whole.

### DBR-133 `repos/plans-usage.ts`: entitlements, meters and the two audit surfaces

- **Parent / sub-features:** DBR. Parent DBX-105. Sibling DBR-134.
- **What it does:** Stores the workspace's plan inputs, the usage meters, corrections, limit changes and seat snapshots, and resolves entitlements by composing them with core.
- **Rules and edge cases:**
  1. A meter value is monotonic inside its window except through `correctMeter`, which always writes a `usage_corrections` row in the same transaction as the value change (USE-001 rule 4, USE-005 rule 1).
  2. Level meters (storage, seats, published pages) are set absolutely with `setLevelMeter`; only event meters increment (`incrementMeter`).
  3. `resolveWorkspaceEntitlements` reads the stored inputs, asks core for the resolution and records the source it used (`local-default` when nothing is stored).
  4. `LOCAL_WORKSPACE_ID` is `local`: the single-workspace id used before hosted tenancy exists.
  5. All five tables are device-local: mirroring entitlement or meter state from another device would double-count usage and could resurrect an expired grant.
- **Data:** `workspace_entitlements`, `usage_meters`, `usage_corrections`, `limit_changes`, `seat_count_snapshots`.
- **API and events:** `plans/current/route.ts`, `plans/over-limit/route.ts`, `plans/downgrade-preview/route.ts` (`resolveWorkspaceEntitlements`) (verified).
- **UI:** N/A (no page or component references `/api/plans/`; verified by search).
- **Repo placement:** `packages/db/src/repos/plans-usage.ts` (479 lines).
- **Dependencies:** DBX-105 (five tables), DBR-134 (the warning writers called from the meter path), core entitlement resolution.
- **Acceptance:**
  - [ ] A correction writes one `usage_corrections` row and changes the meter.
  - [ ] A level meter set lower than its value is allowed (it is a level, not a counter).
- **Test plan:** exercised by `apps/web/tests/plan-lifecycle-api.test.ts`; no package file.
- **Sources:** `repos/plans-usage.ts` header, constants and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none.

### DBR-134 `repos/plan-lifecycle.ts`: limit versions, warnings and notices

- **Parent / sub-features:** DBR. Parent DBX-106. Sibling DBR-133.
- **What it does:** Stores versioned limit values and their audit, warning fires and dismissals, notice sends and dismissals, and over-limit events.
- **Rules and edge cases:**
  1. A limit version row and its `limit_changes` audit row commit in the same transaction, so the temporal table and the audit cannot drift (LIM-001 rules 1 and 2).
  2. Warning fires and threshold resets are written from the metering path: `evaluateWarningsForMeter` is called by the meter writers in `plans-usage.ts` with the just-written count (LMT-001 rule 6).
  3. A change that affects nobody still writes one `notice_sends` row with an empty workspace id, so the absence of a notice has an answer (LIM-003).
  4. All six tables are device-local: merging would double-notify or resurrect a fired warning, and an over-limit event is a per-device reading.
- **Data:** `limit_versions`, `limit_warnings`, `warning_dismissals`, `notice_sends`, `notice_dismissals`, `over_limit_events`.
- **API and events:** `apps/web/src/server/handlers/plans/limits/history/route.ts` (`listLimitVersions`, `listVersionedLimitKeys`), `usage/warnings/route.ts` (`listWarningFires`, `listWarningDismissals`), `usage/warnings/dismiss/route.ts` (`dismissWarning`) and `plans/over-limit/route.ts` (verified).
- **UI:** N/A (no page or component references `/api/usage/`; verified by search).
- **Repo placement:** `packages/db/src/repos/plan-lifecycle.ts` (373 lines).
- **Dependencies:** DBR-133 (the meter writers that call it).
- **Acceptance:**
  - [ ] Recording a limit version writes exactly one audit row.
  - [ ] A second warning for the same workspace, limit, share and cycle is refused by the unique index.
- **Test plan:** `apps/web/tests/plan-lifecycle-api.test.ts`.
- **Sources:** `repos/plan-lifecycle.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** notice text is composed elsewhere; the repo stores keys and values.
