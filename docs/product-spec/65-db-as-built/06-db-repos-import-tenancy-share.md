# 65.6 Database repositories: notes import, workspace tenancy and channel invites (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/{notes-import,workspace-admin,share-channel-invites}.ts`, `packages/db/src/share-channel-serve.ts`, `packages/db/src/migrations/{038,040,048}-*.ts` and `packages/db/src/sync.ts` (`SKIP_TABLES`). The notes import handlers have an as-built entry in `50-handlers-as-built/04-notes-import-handlers.md`; the storage rules below are what that entry does not state. Workspace tenancy and channel invites have no entry anywhere. Nothing here was executed; every rule was read in code.

### DBR-151 `repos/notes-import.ts`: dry run, confirm, rollback and saved mappings

- **Parent / sub-features:** DBR. Parent DBX-103. Sibling DBR-152.
- **What it does:** Implements the notes import flow: create a job with a dry-run report and a fingerprint, confirm it, roll it back, save and find named mappings, and collect notes for export.
- **Rules and edge cases:**
  1. `createImportJob` stores the dry-run report and the fingerprint of the exact input it described, and touches no note (IPT-001 rule 1).
  2. `confirmImportJob` requires the same fingerprint. A confirm whose input differs from the dry run is refused, so what the user approved is what gets imported (rules 6 and 10).
  3. A confirm creates the notes, their bullets and their links in one transaction, records where every row came from in `imported_objects`, and marks the job completed.
  4. `rollbackImportJob` deletes exactly the rows that job created, refuses any row the user edited afterwards, and reports what it kept (IPT-004).
  5. Notes are created here rather than through `createNote`, because a bulk import must map source keys to new ids and create links between pages that are all being inserted in the same transaction. The link and bullet rules are the same ones `createNote` uses (`wikilinkParse`, `parseBullets`).
  6. The three tables are device-local (`SKIP_TABLES`); notes themselves sync.
- **Data:** `import_jobs`, `import_mappings`, `imported_objects`, `notes`, `note_links`, `note_bullets`.
- **API and events:** `notes/import/route.ts` (`createImportJob`), `notes/import/[id]/confirm/route.ts` (`confirmImportJob`) (verified).
- **UI:** N/A (no page or component under `apps/web/app` or `apps/web/src/components` calls `/api/notes/import`; verified by search).
- **Repo placement:** `packages/db/src/repos/notes-import.ts` (563 lines).
- **Dependencies:** DBX-103 (three tables), `repos/notes.ts` (`wikilinkParse`, `parseBullets`), core import planning.
- **Acceptance:**
  - [ ] A confirm with a different fingerprint than the dry run is refused.
  - [ ] A rollback after a note edit keeps the edited note and says so.
  - [ ] A failed confirm leaves no note, no link and no imported object.
- **Test plan:** `apps/web/tests/notes-transfer-api.test.ts`.
- **Sources:** `repos/notes-import.ts` header and exports (read).
- **Cross-references:** `15-plans-admin-export/06-import-and-migration.md`.
- **Baseline:** [x] shipped.
- **Arabic and RTL:** imported titles and bodies keep their script; link resolution uses the same wikilink parser as manual notes.

### DBR-152 `repos/workspace-admin.ts`: tenancy, members, invites, domains and the audit log

- **Parent / sub-features:** DBR. Parent DBX-111. Sibling DBR-153.
- **What it does:** Owns the tenant registry and everything the admin surface needs: creation, slug changes, members and roles, settings, scheduled deletion, invites, domains and the audit log.
- **Rules and edge cases:**
  1. A workspace never exists with zero owners (WCR-001 rule 1). Creation writes the owner member in the creation transaction, and every role change, removal and transfer re-checks the owner count inside its own transaction.
  2. A slug is unique across live workspaces and across live redirects (WCR-002 rules 2 and 8). The availability check reads both tables and creation reserves the slug inside the transaction, so a race cannot create two.
  3. An invite token is stored only as a hash (INV-001 rule 8); `createInvite`, `resendInvite` and `revokeInvite` move `resend_count`, `last_sent_at` and `revoked_at`, and `acceptInvite` marks `accepted_at`, writes `accepted_by` from the invite address (never from the request) and records `accepted_by_actor_id`, `accepted_member_id` and `accepted_by_source`.
  4. `scheduleWorkspaceDelete` requires the owner and the typed workspace name, is decided by core `decideWorkspaceDeleteSchedule`, and sets the workspace to `read-only-deleting` for the grace period (rule 2). A second live schedule is refused. `cancelWorkspaceDelete` cancels within the grace period in one action (rule 3).
  5. `deleteEmptyWorkspace` is the one-step empty delete (WCR-004): typed name, no grace period, and the slug frees immediately.
  6. Every action writes its audit row in the same transaction as the action (ADX-001 rule 10), so `workspace_audit_log` cannot drift from the change it records.
  7. Domains have their own lifecycle: `registerDomain`, `markDomainVerified`, `setDomainJoinEnabled` and `joinViaDomain`, with a unique index on workspace and domain.
  8. All nine tables are device-local until hosted semantics exist (`SKIP_TABLES`).
- **Data:** `workspaces`, `workspace_slug_redirects`, `workspace_members`, `workspace_roles`, `workspace_invites`, `workspace_settings`, `workspace_domains`, `workspace_deletions`, `workspace_audit_log`.
- **API and events:** `apps/web/src/server/handlers/workspaces/route.ts` (`createWorkspace`) (verified).
- **UI:** N/A (no page or component references `/api/admin/`; verified by search).
- **Repo placement:** `packages/db/src/repos/workspace-admin.ts` (1385 lines, 20 exports).
- **Dependencies:** DBX-111 (nine tables), core `decideWorkspaceDeleteSchedule`.
- **Acceptance:**
  - [ ] Removing the last owner is refused.
  - [ ] Creating a workspace with a slug that a live redirect holds is refused.
  - [ ] A scheduled delete puts the workspace in `read-only-deleting`.
  - [ ] Every action leaves exactly one audit row.
- **Test plan:** `packages/db/tests/workspace-admin-repo.test.ts` (556 lines).
- **Sources:** `repos/workspace-admin.ts` header, `scheduleWorkspaceDelete` (read); exports.
- **Cross-references:** `15-plans-admin-export/12-workspace-creation-and-defaults.md`.
- **Baseline:** [x] shipped.
- **Arabic and RTL:** workspace and member names are free text; slugs are ASCII by rule.

### DBR-153 `repos/share-channel-invites.ts`: the host's invite allowlist

- **Parent / sub-features:** DBR. Parent DBX-101. Sibling DBR-154.
- **What it does:** Registers, lists and revokes invite tokens for an invite-only channel, and answers whether a presented token is active.
- **Rules and edge cases:**
  1. Tokens are hashed with core `hashInviteToken` before storage and the input is format-checked with `isInviteTokenFormat` first. The plain token is never stored.
  2. `revokeChannelInvite` stamps `revoked_at` on one row, so one invite can be withdrawn without rotating the channel's creator secret. `revokeAllChannelInvites` stamps every live row for the channel.
  3. `hasActiveInvite` is the authorization question the serve path asks; it answers true only for a live (not revoked) hash.
  4. `label` is free text for the host's own bookkeeping and defaults to the empty string.
- **Data:** `share_channel_invites` (synced; not in `SKIP_TABLES`).
- **API and events:** `share-channels/route.ts` (`registerChannelInvite`) (verified); consumed by `share-channel-serve.ts` (DBR-154).
- **UI:** `/api/share-channels` is called from `apps/web/app/shared/detail/page.tsx` through `apps/web/src/components/share/api.ts`.
- **Repo placement:** `packages/db/src/repos/share-channel-invites.ts` (154 lines).
- **Dependencies:** DBX-101 (table), core `hashInviteToken` and `isInviteTokenFormat`.
- **Acceptance:**
  - [ ] A revoked invite answers false from `hasActiveInvite`.
  - [ ] A malformed token is refused before hashing.
- **Test plan:** `packages/db/tests/share-channel-invites.test.ts`.
- **Sources:** `repos/share-channel-invites.ts` header and exports (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none.

### DBR-154 `share-channel-serve.ts`: the one manifest answer for both hosts

- **Parent / sub-features:** DBR. Parent DBR-153.
- **What it does:** The single function both hosts call for `GET /share/channels/<id>/manifest`. It resolves the hosted channel, authorizes an invite-only channel against the hashed allowlist, and returns core's `ManifestServeResult`.
- **Rules and edge cases:**
  1. The authorization order, the ETag and the cache headers live in this one file, so the headless server and the web app cannot drift (header).
  2. An invite-only channel is authorized against the host's hashed allowlist before any content or conditional handling happens, so a 304 cannot leak existence to an unauthorized caller.
  3. The manifest body, ETag and conditional handling come from core `serveChannelManifest`; this module owns the order, not the format.
- **Data:** `share_channel_manifests` (through `getHostedChannel`), `share_channel_invites` (through `hasActiveInvite`).
- **API and events:** `apps/web/src/server/handlers/share-channels/manifest-route.ts` (web) and `apps/server/src/routes/share-channels.ts` (headless server) both call it (verified).
- **UI:** The manifest is fetched through `apps/web/src/components/share/api.ts` from the shared channel screens (`apps/web/app/shared/detail/page.tsx`).
- **Repo placement:** `packages/db/src/share-channel-serve.ts` (28 lines), in the package root rather than `repos/` because both hosts import it.
- **Dependencies:** DBR-153, `repos/share-channel-host.ts`.
- **Acceptance:**
  - [ ] A request without a valid invite to an invite-only channel gets no manifest content.
  - [ ] The same channel answered through the web app and the headless server carries the same ETag.
- **Test plan:** covered through the share-channel suites; no dedicated file.
- **Sources:** `share-channel-serve.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the manifest body is core's; nothing direction-specific here.
