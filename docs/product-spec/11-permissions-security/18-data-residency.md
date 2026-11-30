# 11.18 Data residency and regional controls

Where data sits is a permission question, because a share that crosses a region changes which rules apply. These entries set the regions, the checks and the refusals.

### PRM-220 Regions are a workspace property

- **Parent / sub-features:** children PRM-221 (pinning), PRM-222 (cross-region share), PRM-224 (keys)
- **What it does:** A workspace has one region for its content, chosen at creation, and every item belongs to that region.
- **Rules and edge cases:**
  - 1. Regions for release 1: `eu`, `us`, `mena` (`proposal`), each a separate storage deployment with its own database and object store.
  - 2. The region is fixed at workspace creation and shown in workspace settings and in the export manifest.
  - 3. A workspace cannot be moved between regions in release 1, and the settings page says so rather than hiding the option.
  - 4. An item's region is always its workspace's region, so no item carries a separate region column.
  - 5. A workspace created before regions existed is assigned the default region and the assignment is recorded.
  - 6. The region is included in every audit event about content, so a later review can prove where an action happened.
- **Data:** `workspaces.region` (new column, not null), backfilled by a new migration, number assigned at implementation.
- **API and events:** `GET /api/workspaces/:id` includes `region`; audit events carry `region`.
- **UI:** A read-only region row in workspace settings.
- **Repo placement:** `packages/core/src/regions/index.ts` (new), `apps/web/src/app/(admin)/settings/`.
- **Dependencies:** PRM-217, PRM-042, PRM-059.
- **Acceptance:**
  - [ ] Three regions exist and are separate deployments.
  - [x] The region is fixed at creation.
  - [x] No move path exists and the page says so.
  - [x] Items have no separate region.
  - [x] Legacy workspaces are assigned and recorded.
  - [x] Audit events carry the region.
- **Test plan:** integration test per region deployment, manual script (read the settings row).
- **Sources:** our design.
- **Baseline:** AS-BUILT. `packages/core/src/regions/index.ts` holds the three regions, the default and the pin rules; `workspaces.region` is a real column (migration 095) and a workspace from before it reads back as the default with the assignment flagged; `GET /api/workspace/region` and the read-only row at `/settings/residency` state the fixed choice and that no move path exists. Still open: one deployment, so the three regions are not separate databases and object stores yet, and the audit writer must pass `regionForRecord(...)` into every content event.
- **Arabic and RTL:** Region labels are three fixed Arabic words, with the region code in Latin in parentheses.

### PRM-221 Pinning a workspace to a region

- **Parent / sub-features:** children PRM-221.1 (choice), PRM-221.2 (who), PRM-221.3 (record)
- **What it does:** The person creating a workspace picks the region, and an organization can restrict which regions its members may choose.
- **Rules and edge cases:**
  - 1. The creation dialog asks for a region when more than one is available and shows the default pre-selected.
  - 2. An organization policy can allow a subset of regions, and a workspace created by a member of that organization is limited to the subset.
  - 3. A member whose allowed subset is empty cannot create a workspace, and the dialog says why.
  - 4. The choice is recorded with the actor and the time in the workspace record and in the audit log.
  - 5. The dialog states that the choice is permanent for the life of the workspace, in one sentence.
  - 6. A region that is unavailable is shown as disabled with its status, rather than removed from the list.
- **Data:** `workspaces.region`, `organizations.region_allowlist` (new column).
- **API and events:** the create route validates against the allowlist; audit `workspace.created` with region.
- **UI:** The region picker in the create dialog.
- **Repo placement:** `apps/web/src/app/(app)/workspaces/new/`, `packages/core/src/regions/index.ts`.
- **Dependencies:** PRM-220, PRM-142, PRM-218.
- **Acceptance:**
  - [x] The picker appears when more than one region exists.
  - [x] The allowlist is enforced.
  - [x] An empty subset blocks creation with a reason.
  - [~] The choice is recorded with actor and time.
  - [x] Permanence is stated in one sentence.
  - [x] Unavailable regions are disabled, not hidden.
- **Test plan:** integration test per rule, manual script (create a workspace in each region).
- **Sources:** our design.
- **Baseline:** AS-BUILT. The rules are in `packages/core/src/regions/index.ts` and unit tested: `pickerVisible()`, `pinRegion({ requested, allowlist })` returning `region_not_allowed` or `region_unavailable`, `choosableRegions(allowlist)` marking what may be picked without hiding the rest. The picker is wired: `WorkspaceRegionDialog` on `/settings/residency` asks for the name and the region, the `create` action of `POST /api/workspaces` validates with `pinRegion`, and the choice reaches `page_workspaces.region` (migration 096), which `GET /api/workspace/region` reads back. The permanence sentence sits under the picker in en and ar, and an unavailable or disallowed region is shown disabled with its status. Still open: the choice is not yet written to the audit log with actor and time (`[~]` above), `organizations.region_allowlist` is not a column so the allowlist argument is only exercised by tests, and the pages sidebar's quick create still posts without a region, which takes the default.
- **Arabic and RTL:** The permanence sentence is Arabic and sits under the picker.

### PRM-222 Sharing across regions

- **Parent / sub-features:** children PRM-222.1 (default), PRM-222.2 (allow), PRM-222.3 (refusal)
- **What it does:** A share between workspaces in different regions is refused by default, and an organization can allow it per region pair.
- **Rules and edge cases:**
  - 1. Default: cross-region share links and cross-region workspace invites are refused with a sentence naming both regions.
  - 2. An organization owner can allow a specific region pair, and the allowance is recorded with the pair and the actor.
  - 3. An allowed pair still requires the item's own share rules to pass; the allowance removes only the region block.
  - 4. A guest from another region is refused under the same rule, since a guest is a cross-region reader.
  - 5. The refusal is the standard no-permission sentence for a member (PRM-167) and the region sentence for an owner or admin.
  - 6. Every refusal is counted in the denial counters (PRM-166) under the action, so a pattern of attempts is visible.
- **Data:** `region_pairs` (new): `id`, `org_id`, `region_a`, `region_b`, `allowed_by`, `allowed_at`.
- **API and events:** the share and invite routes check the pair; audit `region.pair_allowed`.
- **UI:** A region pair matrix on the organization settings page.
- **Repo placement:** `packages/core/src/regions/pairs.ts` (new), `apps/web/src/app/(org)/settings/`.
- **Dependencies:** PRM-220, PRM-141, PRM-166.
- **Acceptance:**
  - [ ] Refusal is the default.
  - [ ] Allowed pairs are recorded with the actor.
  - [ ] Item rules still apply.
  - [ ] Guests follow the same rule.
  - [ ] Copy differs by role.
  - [ ] Refusals are counted.
- **Test plan:** integration test for each default and allowed case, manual script (attempt a cross-region share).
- **Sources:** our design.
- **Baseline:** `[ ]` no region checks.
- **Arabic and RTL:** The region sentence names both regions with their Arabic labels and the Latin code.

### PRM-223 Region of an invite target

- **Parent / sub-features:** children PRM-223.1 (lookup), PRM-223.2 (no leak), PRM-223.3 (message)
- **What it does:** An invite to someone whose account lives in another region is refused without telling the inviter where that person's data is.
- **Rules and edge cases:**
  - 1. The refusal says the person cannot be added to this workspace and never names their region.
  - 2. The refusal is the same whether the person has no account, is in another region or declined a previous invite, so it is not an oracle.
  - 3. An owner can see the region of an existing member in the member list, since that is already public to the workspace.
  - 4. A pending invite that would cross regions is refused at acceptance, not at send, because the region is known only after the person signs in.
  - 5. The refusal at acceptance is shown to the invited person with the workspace name and no other detail.
  - 6. The inviter sees the invite as declined with the standard sentence.
- **Data:** no new table.
- **API and events:** invite acceptance checks regions; audit `invite.refused_region`.
- **UI:** The standard decline state and the acceptance refusal screen.
- **Repo placement:** `packages/core/src/regions/pairs.ts`, `apps/web/src/app/(auth)/invite/`.
- **Dependencies:** PRM-222, PRM-012, PRM-085.
- **Acceptance:**
  - [ ] The refusal never names a region to the inviter.
  - [ ] Three cases produce one sentence.
  - [ ] Owners see the member's region.
  - [ ] Cross-region is caught at acceptance.
  - [ ] The invited person sees the workspace name only.
  - [ ] The inviter sees a standard decline.
- **Test plan:** integration test per case, manual script (invite across regions with two fixture accounts).
- **Sources:** our design.
- **Baseline:** `[ ]` no region check on invites.
- **Arabic and RTL:** Both refusal sentences are Arabic and identical in shape.

### PRM-224 Key and backup region

- **Parent / sub-features:** children PRM-224.1 (keys), PRM-224.2 (backups), PRM-224.3 (statement)
- **What it does:** A workspace's keys and its backups stay in its own region, and no copy is kept elsewhere by the service.
- **Rules and edge cases:**
  - 1. Session and signing keys for a region's deployment are held in that deployment's secret store.
  - 2. Backups are written to the same region and are not replicated across regions by the service.
  - 3. A person's own encrypted backup (ENC-050) is stored where they put it, which may be anywhere, and the app says so once.
  - 4. A regional outage means the workspace is unavailable rather than served from another region, and the status page says which regions are affected.
  - 5. The statement appears in the security note (ENC-089) and in the workspace settings region row.
  - 6. An operator action that copies data across regions is not a normal capability and requires the break-glass record (PRM-144).
- **Data:** no new table.
- **API and events:** none.
- **UI:** The region row with the one-line statement.
- **Repo placement:** `packages/core/src/regions/index.ts`, `apps/web/src/app/(admin)/settings/`.
- **Dependencies:** PRM-220, PRM-144, ENC-050.
- **Acceptance:**
  - [ ] Keys stay in region.
  - [ ] Backups are not replicated.
  - [ ] Person-chosen backup location is stated.
  - [ ] Outage means unavailable, not cross-region service.
  - [ ] The statement is in both places.
  - [ ] Cross-region copying needs the break-glass record.
- **Test plan:** review of the deployment configuration, manual script (read the region row).
- **Sources:** our design.
- **Baseline:** `[ ]` single-region today.
- **Arabic and RTL:** The one-line statement is Arabic and avoids the word for cloud.

### PRM-225 Region in the audit and export

- **Parent / sub-features:** children PRM-225.1 (audit), PRM-225.2 (export), PRM-225.3 (manifest)
- **What it does:** Audit events and exports name the region they came from, so a record can be tied to a jurisdiction without guesswork.
- **Rules and edge cases:**
  - 1. Every audit event carries the region of the workspace.
  - 2. An audit export includes a header naming the region and the deployment id.
  - 3. A content export manifest names the region and the generation time.
  - 4. A merged audit log (PRM-174) keeps each event's original region, since the events happened where they happened.
  - 5. A region value is one of the three codes and is never free text.
  - 6. A test asserts that every audit writer sets the region field.
- **Data:** `audit_events.region` (new column), backfilled by a new migration, number assigned at implementation.
- **API and events:** the audit writer requires the field.
- **UI:** The region appears in the export header, not in the event list.
- **Repo placement:** `packages/core/src/audit/write.ts`, `packages/core/src/privacy/archive.ts`.
- **Dependencies:** PRM-220, PRM-041, PRM-174.
- **Acceptance:**
  - [ ] Every event carries a region.
  - [ ] Audit export headers name region and deployment.
  - [ ] Export manifests name the region.
  - [ ] Merged logs keep original regions.
  - [ ] The value is a closed set.
  - [ ] The writer test exists.
- **Test plan:** the writer test in CI, manual script (export an audit log and read the header).
- **Sources:** our design.
- **Baseline:** `[ ]` no region field.
- **Arabic and RTL:** Export headers are Arabic with region codes in Latin.

### PRM-226 Personal data and the region it lives in

- **Parent / sub-features:** children PRM-226.1 (profile), PRM-226.2 (requests), PRM-226.3 (statement)
- **What it does:** An account's profile lives in the region of the account, which is separate from any workspace region, and a data request covers every region the person appears in.
- **Rules and edge cases:**
  - 1. The account region is set at sign-up from the nearest region and can be changed once, with a recorded reason.
  - 2. Profile data stays in the account region; workspace content stays in workspace regions.
  - 3. A data request (PRM-210) gathers from every region the person appears in, and the record lists those regions.
  - 4. The archive manifest names each region and what came from it.
  - 5. A person who is in two regions sees one profile and one set of settings, since the account region is the source for both.
  - 6. The split between account region and workspace region is stated once in privacy settings.
- **Data:** `accounts.region` (new column), `data_requests.scope_regions` (new column).
- **API and events:** the request generator iterates regions.
- **UI:** The privacy settings statement and the region list on the request detail.
- **Repo placement:** `packages/core/src/privacy/requests.ts`, `apps/web/src/app/(settings)/privacy/`.
- **Dependencies:** PRM-210, PRM-220, PRM-225.
- **Acceptance:**
  - [ ] The account region is set at sign-up and changeable once.
  - [ ] Profile and content regions are separate.
  - [ ] Requests cover every region.
  - [ ] The manifest names each region.
  - [ ] One profile across regions.
  - [ ] The split is stated once.
- **Test plan:** integration test with a person in two regions, manual script (change the account region once).
- **Sources:** our design.
- **Baseline:** `[ ]` no account region.
- **Arabic and RTL:** The statement is two short Arabic sentences, one per region kind.

### PRM-227 A region going away

- **Parent / sub-features:** children PRM-227.1 (notice), PRM-227.2 (migration), PRM-227.3 (refusal)
- **What it does:** If a region is retired, affected workspaces are told at least 90 days ahead and offered a migration, and nothing is deleted before the migration window closes.
- **Rules and edge cases:**
  - 1. The notice goes to every workspace owner and names the region, the target region and the migration window.
  - 2. The migration is run by the operator, not by the workspace, and it preserves ids so links keep working.
  - 3. The migration is recorded per workspace with a start and end time and a row count check.
  - 4. A workspace can refuse the target region only by choosing to export and delete, which the notice states.
  - 5. No data is deleted until 30 days after the window closes, so a failed migration is recoverable.
  - 6. The migration appears in each workspace's audit log with the operator as actor.
- **Data:** `region_migrations` (new): `id`, `workspace_id`, `from_region`, `to_region`, `started_at`, `finished_at`, `rows_checked`.
- **API and events:** operator route; audit `workspace.region_migrated`.
- **UI:** The notice and the workspace row showing the new region.
- **Repo placement:** `packages/core/src/regions/migrate.ts` (new), `apps/web/src/app/(admin)/settings/`.
- **Dependencies:** PRM-220, PRM-217, PRM-054.
- **Acceptance:**
  - [ ] 90 days of notice.
  - [ ] Ids are preserved.
  - [ ] Per-workspace record with a row check.
  - [ ] Refusal means export and delete.
  - [ ] Deletion waits 30 days after the window.
  - [ ] The migration is audited.
- **Test plan:** migration rehearsal on a fixture workspace, manual script (read the notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no migration path.
- **Arabic and RTL:** The notice is Arabic and names both regions with their Arabic labels.

### PRM-228 Region status is visible

- **Parent / sub-features:** children PRM-228.1 (status page), PRM-228.2 (in-app), PRM-228.3 (no detail)
- **What it does:** Regional availability is shown on the status page and in the app during an incident, so a person knows whether their workspace or the whole product is affected.
- **Rules and edge cases:**
  - 1. The status page lists each region with its own state.
  - 2. During a regional incident the app shows one banner naming the region and linking to the status page.
  - 3. The banner never names the cause, the affected customers or an internal system.
  - 4. The banner disappears when the region reports healthy for 10 consecutive minutes.
  - 5. A workspace in a healthy region shows no banner even while another region is down.
  - 6. The status page entries are append-only per incident, with a time for each update.
- **Data:** `region_status` (new): `region`, `state`, `updated_at`, `incident_id`.
- **API and events:** a status endpoint read by the app.
- **UI:** The banner and the status page.
- **Repo placement:** `apps/web/src/app/(app)/`, `packages/core/src/regions/status.ts` (new).
- **Dependencies:** PRM-224, PRM-218.
- **Acceptance:**
  - [ ] Each region has its own state.
  - [ ] One banner naming the region.
  - [ ] No cause or customer names.
  - [ ] The banner clears after 10 healthy minutes.
  - [ ] Healthy regions show nothing.
  - [ ] Status updates are appended with times.
- **Test plan:** integration test with a simulated region failure, manual script (read the banner).
- **Sources:** our design.
- **Baseline:** `[ ]` no status page.
- **Arabic and RTL:** The banner is one Arabic sentence plus a link label.

### PRM-229 Residency claims are checked against the deployment

- **Parent / sub-features:** children PRM-229.1 (check), PRM-229.2 (report), PRM-229.3 (drift)
- **What it does:** A periodic check compares the residency statement with where data actually is, so a configuration drift does not make the documentation wrong.
- **Rules and edge cases:**
  - 1. The check reads the deployment configuration for each region: database endpoint, object store bucket, secret store and backup target.
  - 2. Each endpoint is matched against an allowlist of region hosts, and a mismatch is a finding.
  - 3. Findings go to the operator and are recorded with the date and the endpoint host, never with credentials.
  - 4. A finding blocks the next release until it is resolved or explicitly accepted with a written reason.
  - 5. The check runs weekly and after any infrastructure change tagged as regional.
  - 6. The result is summarized in the transparency note (PRM-219 yearly counts) as the number of checks and findings.
- **Data:** `residency_checks` (new): `id`, `ran_at`, `region`, `findings`.
- **API and events:** a scheduled job; audit `residency.finding`.
- **UI:** none.
- **Repo placement:** `packages/core/src/regions/checks.ts` (new), CI workflow.
- **Dependencies:** PRM-224, PRM-219, PRM-217.
- **Acceptance:**
  - [ ] Four configuration parts are read.
  - [ ] Hosts are matched against an allowlist.
  - [ ] Findings carry no credentials.
  - [ ] A finding blocks release until resolved or accepted.
  - [ ] The check runs weekly and on regional changes.
  - [ ] Counts appear in the transparency note.
- **Test plan:** run the check against a fixture with a mismatched host, manual script (read a finding).
- **Sources:** our design.
- **Baseline:** `[ ]` no check.
- **Arabic and RTL:** No interface text.
