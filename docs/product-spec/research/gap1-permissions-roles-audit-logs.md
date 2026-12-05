> CAUTION: docs only, nothing tested. Real row-level security was not found in the pages fetched (not proof of absence). Coda viewer filters and locks are not RLS. Vendor roadmap statements are dated intent. Compare AppFlowy page permissions with the earlier AppFlowy inventory before crediting anything as unique.

# Chunk 43 — Gap 1: permissions, roles, audit logs, private defaults

Scope: gap 1 (permissions/roles, row-level security, audit logs, private defaults for pages/databases/shares) across my lane's products. All sources official/primary. Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. Only mechanics missing from delivered chunks are credited; see §14.

## 1. Airtable permission model [V]

- Effective permission on a base is the HIGHER of workspace and base permission (a lower base grant never reduces workspace access); the base share panel marks workspace-derived rows with a `WORKSPACE` tag that cannot be changed at base level.
- Schema edits (add/delete/rearrange fields) require Creator or workspace Owner; an "App Sandbox" lock caps everyone on a production base at Editor so schema cannot change.
- Grayed-out collaborator statuses ("Deactivated account", "Deleted account", "Deleted group") replace the permission level entirely; re-inviting someone who already has interface access can silently grant more access than intended.
- Ownership confirmation flows exist per surface (workspace, base, interface, form); only collaborators can see form ownership — hidden from external users for privacy.
- Permission grants are capped: no one can grant a permission higher than their own.

## 2. Airtable audit logs and admin roles [V]

- Audit logs: Enterprise Scale only, admin-only. Admin-panel UI caps result sets at 10,000 events (use the API beyond that); CSV download; share-link-specific audit search (Event category = Share); report generation can take up to 10 minutes.
- CSV columns: ID, timestamp, action, payload version, model ID/type, IP address, user agent, action ID, workspace/base/interface IDs, user ID/email/name, payload.
- API: JSON, 1,000 events per response with pagination; filters by originatingUserId/eventType/startTime/endTime (ISO 8601); near-real-time (minutes of delay); retention 180 days.
- Five admin role types with an ability matrix: Super Admin, Org Unit Admin, User Admin, Integration Admin, Brand Admin (SSO/SCIM, license control, deactivation, sign-out-all-sessions, EKM/DLP/audit-log rules are Super-Admin-only).

## 3. Coda roles and maker billing [V]

- Three workspace roles: Doc Maker (paid), Doc Maker (Workspace admin) (paid), Editor (free, unlimited); no viewer role because editors are free (view-only is a per-doc sharing level instead).
- Ability split: Editors can add tables/views/formulas/rows and take most in-doc actions, but cannot create/delete docs, add/move/hide pages, configure locking/automations/sharing, or publish.
- Role portability across workspaces is tier-bound: a Doc Maker can act as maker in docs of same-or-lower-tier workspaces, not higher-tier ones.
- Free workspaces auto-promote doc creators to workspace admin.

## 4. Coda sharing, defaults, and the locking honesty rule [V]

- Share levels: Can view / Can comment / Can edit / No access; surfaces: individuals, whole workspace, email domain, folders, public links (with Current page vs First page target), Google Groups, SCIM groups.
- Private defaults: docs created in "My Docs" are private to the creator; docs created in any other folder inherit the folder's sharing. Private folders are Team/Enterprise only.
- Advanced toggles: editors-can-reshare on/off; "Allow anyone to copy this doc" (default ON, owner-only to change, also gates template use); Share with Coda support; "Request edit access" button for viewers.
- Hidden pages (Pro+) are explicitly not security: pages cannot be hidden from specific people and anyone can search/unhide them.
- Page locking (Team+) has Full control / Interact only (granular toggles: buttons, table values, add/delete rows, page text, comments) / Read only, per-page overrides beating defaults, and named doc admins who alone can unlock. Critically, the docs state locking is NOT a security feature: client-enforced only, bypassable via the API; locking is preserved in published docs.
- Page-level sharing of part of a doc is done via sync pages into a "container" doc (recipients need no access to the source doc).

## 5. Coda org controls (Enterprise) [V]

- Org admin role above workspace admins; SAML SSO with per-method sign-in control; SCIM provisioning; user deactivation with doc-ownership reassignment.
- Sharing governance: external-sharing rules down to full prevention, Public Docs dashboard to view/change public docs, Pack approvals and custom Pack access.
- Admin API (REST) for policies, audit events dashboard, DLP/e-discovery integration; legal holds and eDiscovery as paid add-ons.
- Policy knobs (via Customer Success): inbound sharing, publishing, shared-folder creation, data export, file uploads, session duration, workspace creation, default workspace auto-join.

## 6. AppFlowy [V]

- Four page permission levels with an ability matrix (Full access / Can edit / Can comment / Can view; history visible only at Full access and Can edit).
- Precedence rule: direct page permission > parent page > space; a direct grant can both raise AND lower inherited access (explicit Can view on a page reduces an inherited Can edit).
- Guest editors: page-scoped external collaborators who never become workspace members; first invitation by email, later shares work via direct URL; guests land in "Shared with me".
- Database row pages inherit parent-database permissions and cannot be configured per-row [V] — the closest thing to row-level security in this lane is "not configurable".
- Workspace Groups share pages/spaces to many members at once; guests with Full access cannot manage Groups. Space-level permissions (Custom Spaces, restricted spaces + page exceptions) shipped in v0.14.0 (2026-09-03) [D].

## 7. AFFiNE [V][D]

- Member model is currently two roles only: owner and member; the docs state richer role-based member control is planned but unreleased (page dateModified 2026-05-12).

## 8. Capacities [V]

- Private by default ("if you don't share content, no one except you will ever have access"); sharing is view-only object links; no account needed for viewers.
- Sharing propagates through the graph by four documented rules: linked-and-shared objects visible; content created on a shared page auto-shares (except daily notes, never shared by default); shared collections expose their shared members; reused unshared content prompts before sharing.
- Full-workspace sharing and collaborative editing are explicitly not supported and not planned [D as retrieved]; more granular permissions "will be added later".
- Safety UI: "Access denied" banners instead of leaking private objects, Shared labels, green public subgraph in graph view, bulk public-read-access toggling via multi-select Edit property, stop-sharing removes links (re-share mints a new link).

## 9. Heptabase [V]

- Private Space by default; sharing is per-whiteboard or per-card, never whole-Space; collaborator levels: Full access / Can edit / Can chat / Can view (chat participation is a separate axis from content rights; private chats never exposed).
- Journal cards are owner-only (no sharing flow); non-subscriber invitees auto-become Free Plan users scoped to shared content; embedded cards do not inherit whiteboard access (must be added or shared directly).
- Self-demotion from Full access is immediate and irreversible without the owner; PDF highlights have separate permissions from PDF cards (collaborator highlights are read-only to themselves); removed-card indicator (numbered box icon) with restore-or-remove-access choice.

## 10. Tana [V]

- The primary (private) workspace can never be shared or deleted, and private content referenced from shared workspaces stays invisible (others see an unopenable alias); node visibility = node ownership × workspace membership.
- Collaboration is deliberately rudimentary: workspace members all have equal rights (any member can remove any member), edit history is time+user per node, in-workspace node notifications; workspaces publish read-only to any user with a link.
- "Allow content from..." is one-directional discovery (search/autocomplete), explicitly NOT access; the crossed-out-eye icon marks membership-blocked references.
- Move-to-workspace transfers ownership (and thus access); deleting a shared workspace = being the last person to leave, after which encrypted data is queued for deletion. Input API refuses workspaces over 750k nodes.

## 11. RemNote [V][D 2026-08-21]

- Sharing is snapshot-based: share publishes a point-in-time copy; re-share updates it under the same link; unshare kills all links permanently (re-sharing later mints a new link).
- Three audiences: Community course (discoverable), link (unlisted), Group (members only).

## 12. Row-level security status (scoped)

- Airtable: the fetched permissions pages document access at workspace/base/interface/form level; no record-level permission appears there [V — absence on cited pages]. Coda: locking is client-side by its own docs, and row-level restriction is not documented on the fetched pages; the documented substitute is sync-page container docs [V]. AppFlowy: row pages cannot deviate from parent-database permissions [V]. True database-style RLS is a genuine gap across this lane [I].

## 13. Proposal-marked Learning Hub hints

- (proposal) Coda's "locking is not a security feature" disclosure is the honesty pattern: label every client-side restriction as usability, never as access control.
- (proposal) Snapshot-sharing (RemNote) and share-what-you-mean propagation rules (Capacities) are two coherent answers to "private by default, public by explicit act".
- (proposal) Airtable's effective-permission = max(workspace, base) plus the WORKSPACE tag is a legible way to explain inherited access; AppFlowy's bidirectional override is the more expressive alternative.
- (proposal) Chat participation as a separate permission axis (Heptabase Can chat) fits a hub with discussion layers.
- (proposal) Audit-log design floor: user+IP+user-agent+payload per event, CSV+JSON dual export, documented retention (Airtable: 180 days).

## 14. Proposed acceptance checks

- [ ] A workspace-Creator + base-Editor user still has Creator rights in that base (Airtable rule).
- [ ] Locking a Coda doc does not block an API write (documented non-security).
- [ ] A doc created in My Docs is private by default; one created in a shared folder inherits the folder.
- [ ] An AppFlowy page set to Can view overrides an inherited space-level Can edit.
- [ ] Unsharing a RemNote document invalidates the old link permanently; re-sharing mints a new one.
- [ ] A Tana private-workspace node referenced in a shared workspace renders as an unopenable alias.

## 15. Overlap with delivered chunks

- Duplicates: Airtable's Owners/Creators/Editors/Commenters matrix and automation permissions are chunk 42's (only the effective-permission rule, WORKSPACE tag, App Sandbox cap, statuses, owner-confirmation flows, audit logs, admin taxonomy are new); Coda automation identity/ownership is chunk 40's (roles, sharing, locking, org controls are new); interface public-share split is chunk 42's. Capacities/Tana/Heptabase/RemNote pricing and export mechanics stay in their pricing/import-export chunks. Craft (chunk 41) sharing is a different product; not re-covered. AFFiNE self-host parity stays in chunk 37; only the two-role member model is new.
- Distinct semantics counted: max-rule + WORKSPACE tag (Airtable), App Sandbox Editor cap, audit-log shape/limits/retention, five-admin taxonomy, maker-billing role model, tier-bound role portability, private-by-default folder inheritance, copy-prevention default, locking-is-not-security disclosure, doc admins, org-admin/SSO/SCIM/legal-hold set, direct-overrides-inherited page precedence (AppFlowy), guest-editor non-member model, row-page inheritance constraint, two-role AFFiNE state, Capacities four propagation rules + no-collaboration stance, Heptabase chat-axis permissions + journal owner-only + highlight split, Tana ownership×membership visibility + private-unsendable workspace + Allow-content-from discovery-vs-access, RemNote snapshot sharing.

## 16. Sources (measured times, 2026-11-29 ~01:15-01:17 EET)

- https://support.airtable.com/articles/3994336578-airtable-permissions-overview [V] (search 301 ms; batch fetch 190 ms)
- https://support.airtable.com/articles/1665450173-accessing-enterprise-audit-logs-in-airtable [V] (same fetch batch; "Last updated 3 months ago" [D])
- https://support.airtable.com/articles/1046253295-airtable-enterprise-permissions [V] (fetch batch 181 ms)
- https://help.coda.io/hc/en-us/articles/39556004184077-Roles-in-Coda-Doc-Makers-Admins-and-Editors [V] (search 262 ms; fetch batch 190 ms)
- https://help.coda.io/hc/en-us/articles/39555738876813-Share-your-doc [V] (same batch)
- https://help.coda.io/hc/en-us/articles/39555860595469-Add-locking-to-the-pages-of-your-doc [V] (fetch batch 181 ms)
- https://help.coda.io/hc/en-us/articles/39555715801741-Overview-Enterprise-security-features [V] (same batch)
- https://appflowy.com/guide/page-level-permissions [V] (fetch batch 10,000 ms — slow response)
- https://appflowy.com/blog/appflowy-updates-space-permissions-member-groups-database-rollups-and-more [V official blog, 2026-09-03] (fetch 159 ms)
- https://docs.affine.pro/core-concepts/elements-of-affine/members [V] (in the 10 s batch)
- https://docs.capacities.io/tutorials/sharing [V] (same batch)
- https://support.heptabase.com/en/articles/10510497-collaboration-and-permissions [V] (fetch batch 176 ms)
- https://outliner.tana.inc/learn/features/workspaces [V] (same batch)
- https://help.remnote.com/en/articles/6030805-sharing-your-notes [V, dated 2026-08-21] (same batch)
- INACCESSIBLE: https://appflowy.com/guide/space-level-permissions (CRAWL_EMPTY_CONTENT, retried via blog instead); product-sweep searches 244-265 ms each.
