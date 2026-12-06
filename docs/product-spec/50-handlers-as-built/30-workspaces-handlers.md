# 50.30 Workspaces handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/workspaces/**` (route headers cite WCR-001..004, INV-001, INV-003, INV-004 and ENT-004 from spec 15.12/15.14, cross-owner). No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### WKS-101 Two workspace concepts on one route

- **Parent / sub-features:** WKS (workspaces handlers). Children: WKS-102..111.
- **What it does:** `GET /api/workspaces` lists page workspaces; `POST` dispatches three actions covering two different workspace concepts.
- **Rules and edge cases:**
  1. Page workspaces (the pages tree) use `action: 'create'` (name 1 to 200 chars) and `action: 'project-notes'` (the legacy notes projection, an explicit user action, never a mutating GET or an automatic overwrite).
  2. The tenant registry (WCR-001) uses `action: 'create-tenant'`: one transaction creating one owner, free plan, first-run defaults, no content (rules 1 to 3). The response is the id, the slug and the owner's role: nothing the client has to guess (rule 8).
  3. `create-tenant` takes name, optional slug (3 to 40 chars), creatorId, creatorEmail (validated email) and creatorLanguage (default `en`).
  4. The body is a discriminated union on `action`; unknown actions are 400.
- **Data:** writes page workspaces or tenant rows.
- **API and events:** `GET` and `POST /api/workspaces`. No events.
- **UI:** the workspace switcher and the create screen.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/route.ts`; `createPageWorkspace`, `createWorkspace`, `listPageWorkspaces`, `projectLegacyNotes` in `packages/db`; `pageAction` from the pages route family.
- **Dependencies:** WKS-103 (the slug), PGW (pages).
- **Acceptance:**
  - [ ] A tenant create answers id, slug and role in one body.
- **Test plan:** handler tests per action of the union.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** names pass through unchanged; `creatorLanguage` accepts `ar`.

### WKS-102 Deleting an empty workspace in one step

- **Parent / sub-features:** WKS. Parent WKS-101.
- **What it does:** `POST /api/workspaces/delete-empty` deletes an empty workspace immediately.
- **Rules and edge cases:**
  1. Typed name confirmation, no grace period, slug freed immediately (WCR-004).
  2. A workspace with content or history is refused: it must go through the two-step delete (ADM-107..109) instead (rule 3).
- **Data:** deletes the tenant row.
- **API and events:** `POST /api/workspaces/delete-empty`. No events.
- **UI:** the workspace settings danger zone.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/delete-empty/route.ts`; `deleteEmptyWorkspace` in `packages/db`.
- **Dependencies:** ADM-107.
- **Acceptance:**
  - [ ] A non-empty workspace cannot take this path.
- **Test plan:** handler test for the empty check.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the typed name matches exactly, Arabic names included.

### WKS-103 Changing a slug

- **Parent / sub-features:** WKS. Parent WKS-101.
- **What it does:** `POST /api/workspaces/slug` changes a workspace's slug.
- **Rules and edge cases:**
  1. One free change inside the window (WCR-002 rule 5), then a redirect from the old slug (rule 6); the old slug is never reused while the redirect lives (rule 8).
  2. The new slug is 3 to 40 chars, validated by the repo.
- **Data:** writes the slug and the redirect record.
- **API and events:** `POST /api/workspaces/slug`. No events.
- **UI:** the workspace settings.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/slug/route.ts`; `changeWorkspaceSlug` in `packages/db`.
- **Dependencies:** WKS-104.
- **Acceptance:**
  - [ ] The old slug keeps redirecting after the change.
- **Test plan:** handler test for the redirect record.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** slugs are constrained by core `validateSlug`.

### WKS-104 Checking slug availability

- **Parent / sub-features:** WKS. Sibling WKS-103.
- **What it does:** `GET /api/workspaces/slug-available?slug=` answers whether the create screen's slug field can use a slug.
- **Rules and edge cases:**
  1. A slug is available only when no workspace holds it AND no live redirect keeps it (WCR-002 rules 2 and 8).
  2. A slug failing core `validateSlug` answers `{ available: false, reason }` rather than an error, so the field can show why.
- **Data:** reads slugs and redirects.
- **API and events:** `GET /api/workspaces/slug-available?slug=`. No events.
- **UI:** the create screen's slug field.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/slug-available/route.ts`; `isSlugAvailable` in `packages/db`; `validateSlug` in `packages/core/workspace`.
- **Dependencies:** WKS-103.
- **Acceptance:**
  - [ ] A redirect-held slug answers unavailable.
- **Test plan:** handler tests for both unavailable kinds.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-105 Creating an invite

- **Parent / sub-features:** WKS (INV-001, spec 15.14).
- **What it does:** `POST /api/workspaces/invites` creates an invite.
- **Rules and edge cases:**
  1. The five facts (workspace, address, role, inviter, expiry) are decided by core; `expiryDays` is 1 to 30 when given.
  2. The token returns ONCE for the email link; only its hash persists (rule 8).
  3. The seat counts from acceptance, not from invite creation (ENT-004 rule 4).
  4. The seat cap is the workspace's plan, read by the handler (`seatLimit(workspaceId, now)`); the request carries no seat limit of its own, so a caller cannot raise it or remove it (PRM-029).
  5. Answers 201.
- **Data:** writes the invite row.
- **API and events:** `POST /api/workspaces/invites`. No events; the email send is outside this route.
- **UI:** the invite dialog.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/invites/route.ts`; `createInvite` in `packages/db`.
- **Dependencies:** WKS-106, WKS-107, ADM-101.
- **Acceptance:**
  - [ ] The stored row never contains the raw token.
- **Test plan:** handler test for the token handling.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-106 Resending an invite

- **Parent / sub-features:** WKS. Sibling WKS-105.
- **What it does:** `POST /api/workspaces/invites/resend` issues a fresh token for an invite.
- **Rules and edge cases:**
  1. The old token invalidates at resend (INV-003 rule 1).
  2. A resend after expiry issues a fresh expiry (rule 6).
- **Data:** writes the invite row.
- **API and events:** `POST /api/workspaces/invites/resend`. No events.
- **UI:** the pending invites list.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/invites/resend/route.ts`; `resendInvite` in `packages/db`.
- **Dependencies:** WKS-105.
- **Acceptance:**
  - [ ] The pre-resend link fails afterward.
- **Test plan:** handler test for token rotation.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-107 Revoking an invite

- **Parent / sub-features:** WKS. Sibling WKS-105.
- **What it does:** `POST /api/workspaces/invites/revoke` revokes a pending invite.
- **Rules and edge cases:**
  1. The link fails with a stated reason from this moment; the seat frees immediately (INV-003 rules 3 and 4).
  2. Someone who already accepted is NOT revoked here: that is the member removal flow (ADM-103, rule 5).
- **Data:** writes the invite row.
- **API and events:** `POST /api/workspaces/invites/revoke`. No events.
- **UI:** the pending invites list.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/invites/revoke/route.ts`; `revokeInvite` in `packages/db`.
- **Dependencies:** WKS-105, ADM-103.
- **Acceptance:**
  - [ ] Revoking an accepted invite is refused.
- **Test plan:** handler test for the accepted case.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-108 Registering a join domain

- **Parent / sub-features:** WKS (INV-004, spec 15.14).
- **What it does:** `POST /api/workspaces/domains` registers a domain people can join through.
- **Rules and edge cases:**
  1. A public email provider is refused with the reason (rule 3).
  2. The join switch stays off until the domain verifies (rule 2); answers 201.
- **Data:** writes the domain row.
- **API and events:** `POST /api/workspaces/domains`. No events.
- **UI:** the workspace security settings.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/domains/route.ts`; `registerDomain` in `packages/db`.
- **Dependencies:** WKS-109..111.
- **Acceptance:**
  - [ ] A gmail.com domain is refused.
- **Test plan:** handler test for the provider refusal.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-109 Recording a domain verification

- **Parent / sub-features:** WKS. Sibling WKS-108.
- **What it does:** `POST /api/workspaces/domains/verify` stores a domain verification outcome.
- **Rules and edge cases:**
  1. The DNS or well-known-file proof itself is hosted work; this route only records the outcome with its date and method (`dns-txt` or `well-known-file`) and the `ok` flag (INV-004 rule 2).
- **Data:** writes the domain row.
- **API and events:** `POST /api/workspaces/domains/verify`. No events.
- **UI:** the verification flow.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/domains/verify/route.ts`; `markDomainVerified` in `packages/db`.
- **Dependencies:** WKS-108, WKS-110.
- **Acceptance:**
  - [ ] An unverified domain cannot enable join (enforced by WKS-111).
- **Test plan:** handler test for the record fields.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-110 Joining through a verified domain

- **Parent / sub-features:** WKS. Sibling WKS-108.
- **What it does:** `POST /api/workspaces/domains/join` joins a workspace through a verified domain.
- **Rules and edge cases:**
  1. The join is confirmed by the person (`confirmedByJoiner: true` required), never silent (INV-004 rules 4 and 5).
  2. The seat limit stops the join with a stated reason. The cap is the workspace's plan, read by the handler (`seatLimit(workspaceId, now)` in `@/server/admin-console`); the request carries no seat limit of its own, so a caller cannot raise it or remove it (PRM-029).
  3. Answers 201 on success.
- **Data:** writes the member row.
- **API and events:** `POST /api/workspaces/domains/join`. No events.
- **UI:** the join flow.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/domains/join/route.ts`; `joinViaDomain` in `packages/db`.
- **Dependencies:** WKS-109, WKS-111, PLE-106.
- **Acceptance:**
  - [ ] `confirmedByJoiner: false` never joins.
- **Test plan:** handler tests for the confirmation and the seat stop.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WKS-111 The domain join switch

- **Parent / sub-features:** WKS. Sibling WKS-108.
- **What it does:** `POST /api/workspaces/domains/join-switch` turns domain join on or off.
- **Rules and edge cases:**
  1. Enabling needs a verified domain and a stated non-owner `defaultRole` (INV-004 rules 1, 2 and 6).
  2. Disabling leaves existing members in place: no one is removed by the switch.
- **Data:** writes the domain row.
- **API and events:** `POST /api/workspaces/domains/join-switch`. No events.
- **UI:** the workspace security settings.
- **Repo placement:** `apps/web/src/server/handlers/workspaces/domains/join-switch/route.ts`; `setDomainJoinEnabled` in `packages/db`.
- **Dependencies:** WKS-109, WKS-110.
- **Acceptance:**
  - [ ] Enabling with an owner defaultRole is refused.
- **Test plan:** handler tests for the enable preconditions.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
