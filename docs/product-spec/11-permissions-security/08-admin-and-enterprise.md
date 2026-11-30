# 11.9 Admin and enterprise controls

These entries are the policies an owner can set for a whole workspace. Each one is a switch with a stated default, a named enforcement point and a visible state for members. The repo has no policy table today; the entries assume the principal and grant model from `01-roles-sharing-privacy.md`.

### PRM-110 Domain verification for auto-join

- **Parent / sub-features:** children PRM-110.1 (claim), PRM-110.2 (verify), PRM-110.3 (join rule)
- **What it does:** An owner claims an email domain by adding a DNS TXT record, and then chooses whether an account with a verified address at that domain joins automatically or must be invited.
- **Rules and edge cases:**
  - 1. The claim writes a random 32 character token; the record name is `_lh-verify.<domain>` and the value is `lh-verify=<token>`.
  - 2. Verification is checked on demand and retried at most once per hour; a failed check names the record it looked for.
  - 3. Auto-join is off by default; when on, the joining role is chosen from `viewer`, `commenter` or `editor`, never `admin`.
  - 4. A domain can be claimed by one workspace only; a second claim returns `domain_already_claimed` without naming the other workspace.
  - 5. Removing the DNS record does not remove members; it stops new auto-joins and shows `verification lost` in settings.
  - 6. A public email domain (`gmail.com`, `outlook.com` and a maintained list) is refused as a claim target.
- **Data:** `workspace_domains(id, workspace_id, domain, token_hash, verified_at, auto_join_role, created_at)`, migration `087`.
- **API and events:** `POST /api/workspace/domains`, `POST /api/workspace/domains/:id/verify`. Events `domain.claimed`, `domain.verified`, `domain.lost`.
- **UI:** Settings, Members, `Email domains` with the record to add, a verify button, the auto-join role select and the verification state.
- **Repo placement:** core `packages/core/src/permissions/domains.ts` (new), handler `apps/web/src/server/handlers/workspace/domains/route.ts` (new), page `apps/web/app/settings/members/page.tsx`.
- **Dependencies:** PRM-101, PRM-012, PRM-017.
- **Acceptance:**
  - [ ] The token is random and stored hashed.
  - [ ] Auto-join is off by default and cannot grant admin.
  - [ ] A second claim is refused without leaking the owner.
  - [ ] Public domains are refused.
- **Test plan:** unit (token, public domain list), handler (claim twice, verify with a fixture record), UI (states), manual script (verify a real test domain).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 5 (`[V]` org controls and SCIM provisioning) as an idea only, with no vendor feature adopted as a requirement.
- **Baseline:** `[ ]` no domain table.
- **Arabic and RTL:** Domain names render LTR; the record value is a code span and the instruction sentence is translated.

### PRM-111 Requiring two-factor for members

- **Parent / sub-features:** children PRM-111.1 (policy), PRM-111.2 (grace period), PRM-111.3 (enforcement)
- **What it does:** An owner can require a second factor for every member. Members without one keep read access during a grace period and lose write access at the end of it.
- **Rules and edge cases:**
  - 1. The policy is `off`, `admins_only` or `everyone`, default `off`.
  - 2. Turning it on starts a 14 day grace period shown to every member at sign-in.
  - 3. During the grace period a member without a second factor can read and cannot write; the UI states the date.
  - 4. At the end of the grace period a member without a second factor is refused at sign-in with `mfa_required` and a setup link.
  - 5. The owner cannot exempt themselves from the policy, which prevents a lockout by mistake.
  - 6. Turning the policy off restores access on the next request and writes an audit event.
- **Data:** `workspaces.mfa_policy text not null default 'off' check (mfa_policy in ('off','admins_only','everyone'))`, `workspaces.mfa_grace_ends_at`, migration `088`.
- **API and events:** `PATCH /api/workspace/settings` with `{ mfaPolicy }`. Events `policy.mfa_changed`, `member.mfa_missing`.
- **UI:** Settings, Security: the three-way control, the grace end date and a member list with second-factor state per member.
- **Repo placement:** core `packages/core/src/permissions/mfa-policy.ts` (new), handler `apps/web/src/server/handlers/workspace/settings/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-003, PRM-075, PRM-112.
- **Acceptance:**
  - [ ] The three values exist with `off` as default.
  - [ ] The grace period is 14 days and read-only during it.
  - [ ] The owner cannot exempt themselves.
  - [ ] Turning it off restores access immediately.
- **Test plan:** unit (policy resolution per role), handler (write refused without a factor), UI (state per member), manual script (turn on, sign in without a factor).
- **Sources:** our design.
- **Baseline:** `[ ]` no policy column and no second factor.
- **Arabic and RTL:** The date in the grace sentence follows the locale calendar and the setup link text is translated.

### PRM-112 Session policy

- **Parent / sub-features:** children PRM-112.1 (max age), PRM-112.2 (single session), PRM-112.3 (sign out all)
- **What it does:** An owner can cap session age and require one active session per member. Both settings are enforced at sign-in and on the next request after they change.
- **Rules and edge cases:**
  - 1. `max_session_days` is one of 1, 7, 30 or 90, default 30; a shorter value applies to existing sessions at the next request.
  - 2. `single_session` off by default; when on, signing in on a new device revokes the oldest session and tells the person which device was signed out.
  - 3. An owner changing either setting writes one audit event with before and after.
  - 4. A revoked session returns 401 with `session_revoked`, and the client clears its local token.
  - 5. The policy applies to service tokens as a maximum token lifetime (PRM-125).
  - 6. A member sees the active policy on the security settings page, so a surprise sign-out has an explanation.
- **Data:** `workspaces.max_session_days int not null default 30`, `workspaces.single_session boolean not null default false`, migration `088`.
- **API and events:** part of `PATCH /api/workspace/settings`. Events `policy.session_changed`, `session.revoked_by_policy`.
- **UI:** Settings, Security: two controls with the consequence sentence; member view shows `Sessions expire after 30 days`.
- **Repo placement:** core `packages/core/src/permissions/sessions.ts`, handler `apps/web/src/server/handlers/workspace/settings/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-075, PRM-111, PRM-125.
- **Acceptance:**
  - [ ] The four age values exist with 30 as default.
  - [ ] A shorter age applies at the next request.
  - [ ] Single session revokes the oldest and names it.
  - [ ] Members can see the policy.
- **Test plan:** unit (age math, oldest revocation), handler (request after change), UI (member view), manual script (sign in twice with single session on).
- **Sources:** our design.
- **Baseline:** `[ ]` no session policy.
- **Arabic and RTL:** Day counts use Arabic plural forms; the device name in the sign-out notice keeps its own direction.

### PRM-113 External sharing policy

- **Parent / sub-features:** children PRM-113.1 (levels), PRM-113.2 (effect on links), PRM-113.3 (effect on guests)
- **What it does:** An owner sets whether members can share outside the workspace: `off`, `allowlist` of email domains, or `on`. The policy is enforced when a link is created or a guest is invited, not when the link is opened.
- **Rules and edge cases:**
  - 1. `off` refuses a share link and a guest invite with `external_sharing_off`.
  - 2. `allowlist` permits invites to addresses at the listed domains and refuses others with the domain named.
  - 3. `on` permits any address; it is not the default.
  - 4. Changing to `off` does not revoke existing links; the dialog offers to revoke them and lists the count.
  - 5. The policy never applies to a share inside the workspace.
  - 6. A guest who already has access keeps it until revoked, and the settings page shows the count of active guests.
- **Data:** `workspaces.external_sharing text not null default 'off' check (external_sharing in ('off','allowlist','on'))`, `workspace_external_domains(workspace_id, domain)`, migration `089`.
- **API and events:** part of `PATCH /api/workspace/settings`. Events `policy.external_sharing_changed`, `share.refused_external`.
- **UI:** Settings, Security, `Sharing outside the workspace` with the three options and the domain list editor.
- **Repo placement:** core `packages/core/src/permissions/external-sharing.ts` (new), handler `apps/web/src/server/handlers/workspace/settings/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-010, PRM-012, PRM-007.
- **Acceptance:**
  - [ ] `off` refuses link creation and guest invites.
  - [ ] `allowlist` names the refused domain.
  - [ ] Turning off offers revocation with a count.
  - [ ] The policy never blocks an internal share.
- **Test plan:** unit (policy decision), handler (refusals), UI (options and domain editor), manual script (set off and try to create a link).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 5 (`[V]` external-sharing rules down to full prevention) as an idea.
- **Baseline:** `[ ]` no policy column.
- **Arabic and RTL:** Domain entries render LTR in a chip list that mirrors; the refusal sentence names the domain in a code span.

### PRM-114 Public publishing policy

- **Parent / sub-features:** children PRM-114.1 (who may publish), PRM-114.2 (review), PRM-114.3 (audit)
- **What it does:** Publishing to the open web is off by default. An owner can allow it for admins only or for editors, and can require a review step before a page goes live.
- **Rules and edge cases:**
  - 1. `publish_policy` is `off`, `admins` or `editors`, default `off`.
  - 2. With `off`, the publish action is hidden and the API returns `publish_disabled`.
  - 3. A review step, when on, puts a published page in `pending` and notifies the reviewers, who are admins by default.
  - 4. A published page that is edited after publication shows `changes not published` until it is republished.
  - 5. The policy change is audited with before and after.
  - 6. Unpublishing is always allowed for the publisher and for any admin, whatever the policy.
- **Data:** `workspaces.publish_policy text not null default 'off'`, `workspaces.publish_requires_review boolean not null default true`, `published_pages.status text not null default 'pending'`, migration `090`.
- **API and events:** part of `PATCH /api/workspace/settings`; publish routes from PRM-013. Events `policy.publish_changed`, `page.publish_pending`, `page.publish_approved`.
- **UI:** Settings, Security: the policy control and the review switch; the page header shows the publish state.
- **Repo placement:** core `packages/core/src/permissions/publish.ts`, handler `apps/web/src/server/handlers/pages/publish/route.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-013, PRM-020, PRM-040.
- **Acceptance:**
  - [ ] The default is off.
  - [ ] The API refuses when off.
  - [ ] Review puts a page in pending and notifies reviewers.
  - [ ] Unpublishing is always allowed.
- **Test plan:** unit (policy per role), handler (publish refused, pending flow), UI (state chips), manual script (publish with review on).
- **Sources:** our design.
- **Baseline:** `[ ]` no publish policy.
- **Arabic and RTL:** `changes not published` is a translated chip that fits without truncation in Arabic; the reviewer notification names the page in its own direction.

### PRM-115 Export policy

- **Parent / sub-features:** children PRM-115.1 (who may export), PRM-115.2 (format limits), PRM-115.3 (watermark)
- **What it does:** An owner can restrict export to admins, allow it for everyone, or allow it with a per-file marker that records the exporting principal in the file.
- **Rules and edge cases:**
  - 1. `export_policy` is `admins`, `everyone` or `everyone_marked`, default `everyone`.
  - 2. A marked export adds a line in the manifest and a footer in PDF exports naming the principal and the time.
  - 3. A viewer with export rights gets only their readable set (PRM-035), whatever the policy.
  - 4. The policy never blocks the personal data export from PRM-055, which is a legal path and always available.
  - 5. A refused export returns `export_denied` and the UI names the policy.
  - 6. The policy change is audited.
- **Data:** `workspaces.export_policy text not null default 'everyone'`, migration `090`.
- **API and events:** part of `PATCH /api/workspace/settings`; export routes from PRM-035.
- **UI:** Settings, Security: the three options with a sample of the marked footer.
- **Repo placement:** core `packages/core/src/permissions/export-scope.ts`, handler `apps/web/src/server/handlers/export/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-035, PRM-055, PRM-040.
- **Acceptance:**
  - [ ] The default is `everyone`.
  - [ ] A marked export names the principal.
  - [ ] The personal export is never blocked.
  - [ ] A refusal names the policy.
- **Test plan:** unit (policy decision, marker text), handler (refusal), UI (sample footer), manual script (marked export as a viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` no export policy.
- **Arabic and RTL:** The marker line is authored in the export language, not the workspace language, and states its own direction in the manifest.

### PRM-116 Retention policy per content type

- **Parent / sub-features:** children PRM-116.1 (types), PRM-116.2 (what is exempt), PRM-116.3 (preview)
- **What it does:** An owner can set how long trashed pages, review logs and audit events are kept. Each type has its own value and the dialog previews what would be deleted today.
- **Rules and edge cases:**
  - 1. Types and defaults: trashed pages 30 days, review logs 24 months, audit events 90 days (PRM-041).
  - 2. A retention value has a minimum and a maximum per type, and the field refuses a value outside them with the range shown.
  - 3. The preview runs the same query the job will run and shows counts per type, without deleting.
  - 4. A shorter value never applies retroactively without the preview being shown first.
  - 5. Content in a legal hold (PRM-117) is exempt and the preview lists the exempt count separately.
  - 6. The job deletes whole days and writes one summary event per run.
- **Data:** `workspaces.retention_json`, migration `091`.
- **API and events:** `PATCH /api/workspace/retention`, `GET /api/workspace/retention/preview`. Events `policy.retention_changed`, `retention.run`.
- **UI:** Settings, Storage: three numeric fields with ranges, a `Preview` action and the exempt count.
- **Repo placement:** core `packages/core/src/permissions/retention.ts` (new), worker `apps/worker/src/retention.ts` (new), page `apps/web/app/settings/storage/page.tsx` (new).
- **Dependencies:** PRM-041, PRM-117, 12.
- **Acceptance:**
  - [ ] Each type has its own value and range.
  - [ ] The preview deletes nothing.
  - [ ] A shorter value requires a preview first.
  - [ ] Held content is exempt and counted.
- **Test plan:** unit (range validation, preview query), worker test (whole-day delete), UI (preview), manual script (shorten retention with a preview).
- **Sources:** our design; the audit retention default of 90 days is our `proposal`, matching PRM-041.
- **Baseline:** `[ ]` no retention setting.
- **Arabic and RTL:** Ranges are written as `من 7 إلى 365 يومًا` with Arabic plural forms, not assembled from three fragments.

### PRM-117 Legal hold

- **Parent / sub-features:** children PRM-117.1 (hold scope), PRM-117.2 (effect), PRM-117.3 (release)
- **What it does:** An owner can place a hold on a principal, a page tree or the whole workspace so retention and deletion skip the held content until the hold is released.
- **Rules and edge cases:**
  - 1. A hold is scoped to a principal, a page tree or the workspace, and carries a reason string of 1 to 500 characters.
  - 2. Held content is exempt from retention (PRM-116) and from account deletion for that principal (PRM-054).
  - 3. A hold does not block editing or sharing; it only blocks deletion.
  - 4. Releasing a hold makes the content eligible at the next retention run, and the dialog shows the count that becomes eligible.
  - 5. Every hold and release is audited with the reason and the actor.
  - 6. A hold is visible to admins only, so a member is not told they are under one.
- **Data:** `legal_holds(id, workspace_id, scope_type, scope_id, reason, created_by, created_at, released_at)`, migration `092`.
- **API and events:** `POST /api/workspace/holds`, `DELETE /api/workspace/holds/:id`. Events `hold.created`, `hold.released`.
- **UI:** Settings, Security, `Holds` table with scope, reason, creator and a release action.
- **Repo placement:** core `packages/core/src/permissions/holds.ts` (new), handler `apps/web/src/server/handlers/workspace/holds/route.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-116, PRM-054, PRM-040.
- **Acceptance:**
  - [ ] Holds exempt content from retention and deletion.
  - [ ] Editing and sharing still work.
  - [ ] Release shows the newly eligible count.
  - [ ] Holds are admin-only.
- **Test plan:** unit (exemption check), worker test (retention skips held rows), UI (table), manual script (hold a page, trash it, run retention).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 5 (`[V]` legal holds and eDiscovery as paid add-ons) is recorded as a comparison only, and our hold is not tied to a paid tier.
- **Baseline:** `[ ]` no holds.
- **Arabic and RTL:** The reason field accepts Arabic and the table wraps it at word boundaries; the scope label is a translated phrase naming the page or principal.

### PRM-118 Security contact and disclosure policy

- **Parent / sub-features:** children PRM-118.1 (contact), PRM-118.2 (published policy), PRM-118.3 (report intake)
- **What it does:** Each workspace names a security contact and links to a disclosure policy, so a researcher or a member knows where to report a problem.
- **Rules and edge cases:**
  - 1. The contact is one email address and an optional PGP key fingerprint.
  - 2. The policy page states the response window we aim for (`proposal`: 5 business days) and what is out of scope.
  - 3. The contact is shown on the security settings page and in the app's about screen.
  - 4. A report sent through the in-app form creates a private thread visible to admins only.
  - 5. The contact address is not published to anonymous visitors unless the workspace publishes pages.
  - 6. Changing the contact is audited.
- **Data:** `workspaces.security_contact_email`, `workspaces.security_contact_key`, migration `093`.
- **API and events:** `PATCH /api/workspace/settings`, `POST /api/security-report`. Events `policy.contact_changed`, `security_report.created`.
- **UI:** Settings, Security: contact field, key fingerprint and a `Report a security issue` action.
- **Repo placement:** core `packages/core/src/permissions/security-contact.ts` (new), handler `apps/web/src/server/handlers/security-report/route.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-040, PRM-020.
- **Acceptance:**
  - [ ] The contact and key are stored and shown.
  - [ ] The policy states a response window.
  - [ ] A report creates an admin-only thread.
  - [ ] The contact is not public unless pages are published.
- **Test plan:** unit (validation), handler (report intake), UI (contact card), manual script (submit a report as a member).
- **Sources:** our design; the response window is our `proposal`, not a vendor claim.
- **Baseline:** `[ ]` no contact or report path.
- **Arabic and RTL:** The email and fingerprint render LTR; the policy page is available in Arabic and states the window in business days.

### PRM-119 Break-glass access

- **Parent / sub-features:** children PRM-119.1 (purpose), PRM-119.2 (record), PRM-119.3 (limits)
- **What it does:** An owner can grant themselves temporary admin access to a page they cannot read, for support. The action is recorded, time-boxed and visible to every admin.
- **Rules and edge cases:**
  - 1. Break-glass is available only to the owner, only for one page, and only for 60 minutes.
  - 2. Starting it requires a reason string and a second confirmation that names the page.
  - 3. Every admin receives a notification immediately and the action appears in the audit log as `access.break_glass`.
  - 4. The access ends automatically and cannot be extended; a new break-glass needs a new reason.
  - 5. It never applies to the private vault (ENC-037) or to a vault item, which has no server-side decrypt path.
  - 6. The workspace setting can disable break-glass entirely, and the default is disabled.
- **Data:** `break_glass_grants(id, workspace_id, page_id, principal_id, reason, created_at, expires_at)`, migration `094`.
- **API and events:** `POST /api/pages/:id/break-glass`. Events `access.break_glass`, `access.break_glass_ended`.
- **UI:** Page share dialog, owner-only `Request temporary access` with the reason field and the 60 minute notice.
- **Repo placement:** core `packages/core/src/permissions/break-glass.ts` (new), handler `apps/web/src/server/handlers/pages/access/route.ts`, component `apps/web/src/components/ShareDialog.tsx`.
- **Dependencies:** PRM-006, PRM-040, ENC-037.
- **Acceptance:**
  - [ ] Owner only, one page, 60 minutes.
  - [ ] A reason is required.
  - [ ] Every admin is notified and the action is audited.
  - [ ] It cannot reach vault content.
- **Test plan:** unit (expiry, scope), handler (non-owner refused), UI (dialog), manual script (break-glass on a page and watch it expire).
- **Sources:** our design.
- **Baseline:** `[ ]` no break-glass.
- **Arabic and RTL:** The notification names the page in its own direction and the reason is shown verbatim in the audit row.

### PRM-120 Policy state is visible to members

- **Parent / sub-features:** children PRM-120.1 (member view), PRM-120.2 (change notice), PRM-120.3 (no silent policy)
- **What it does:** Every workspace policy that affects a member is listed on one page a member can read, with its current value and the date it changed.
- **Rules and edge cases:**
  - 1. The list covers: second factor, session age, single session, external sharing, publishing, export, retention, break-glass.
  - 2. Each row states the value in plain words, not an enum name.
  - 3. A policy change notifies members once, with the before and after in words.
  - 4. The page is readable by every member including a guest, limited to policies that affect guests.
  - 5. The page never shows the admin-only rows from PRM-117.
  - 6. The page is the same component as the admin view, rendered read-only, so the two cannot drift.
- **Data:** no new table; reads the policy columns.
- **API and events:** `GET /api/workspace/policies` returns the member-visible set.
- **UI:** Settings, Security read-only for members; the admin view adds the edit controls.
- **Repo placement:** core `packages/core/src/permissions/policy-view.ts` (new), handler `apps/web/src/server/handlers/workspace/policies/route.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-111, PRM-112, PRM-113, PRM-114, PRM-115.
- **Acceptance:**
  - [ ] Every member-affecting policy is listed.
  - [ ] Values are words, not enum names.
  - [ ] Changes notify members once.
  - [ ] Admin-only rows are absent for members.
- **Test plan:** unit (visible set per role), handler (guest view), UI (read-only render), manual script (change a policy and read the notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no policy view.
- **Arabic and RTL:** Each value phrase is a complete Arabic sentence fragment that reads correctly in a definition list, not a translated enum token.

### PRM-121 Policy changes are audited with before and after

- **Parent / sub-features:** children PRM-121.1 (event shape), PRM-121.2 (filter), PRM-121.3 (export)
- **What it does:** Every policy change writes one audit event that carries the previous and the new value, so a review can reconstruct the policy history without a separate table.
- **Rules and edge cases:**
  - 1. The event type is `policy.changed` with `before_json` and `after_json` holding only the changed key.
  - 2. The actor is the principal that made the change and the surface is recorded (PRM-044).
  - 3. The audit filter has a `Policy` preset that selects this type.
  - 4. The policy history for one key is reconstructable by sorting events by time; a test replays them and compares the result with the current column value.
  - 5. A policy change made by a worker or a migration uses `actor_type = 'system'` with the job name.
  - 6. A failed policy change writes nothing.
- **Data:** `audit_events` rows from PRM-040.
- **API and events:** written by the settings handler.
- **UI:** Audit log rows render the policy key and the two values in a diff table.
- **Repo placement:** core `packages/core/src/permissions/audit.ts`, handler `apps/web/src/server/handlers/workspace/settings/route.ts`, component `apps/web/src/components/AuditRow.tsx`.
- **Dependencies:** PRM-040, PRM-044, PRM-045.
- **Acceptance:**
  - [ ] One event per change with both values.
  - [ ] The filter preset exists.
  - [ ] Replay matches the current value.
  - [ ] System changes are attributed.
- **Test plan:** unit (event shape, replay), handler (change then read the log), UI (diff row), manual script (change three policies and replay).
- **Sources:** our design.
- **Baseline:** `[ ]` no audit table.
- **Arabic and RTL:** The diff table mirrors and the two values keep their original script; the policy key stays LTR.

### PRM-122 Second factor enrollment and recovery codes

- **Parent / sub-features:** children PRM-122.1 (enroll), PRM-122.2 (codes), PRM-122.3 (lost factor)
- **What it does:** A member enrolls a second factor with an authenticator app, receives ten single-use recovery codes, and can use one code to sign in when the app is unavailable.
- **Rules and edge cases:**
  - 1. Enrollment shows a secret as a QR code and as text, and confirms with one valid code before the factor is active.
  - 2. Ten recovery codes are generated, shown once, stored hashed, and each works once.
  - 3. The codes are 10 characters in Crockford base32, grouped as two groups of five.
  - 4. Using a recovery code signs the person in and marks the code used; the remaining count is shown.
  - 5. At three remaining codes the account page warns and offers regeneration, which invalidates the old set.
  - 6. Losing both the factor and the codes requires an admin reset, which is audited and removes the factor.
- **Data:** `member_factors(principal_id, secret_enc, confirmed_at)`, `recovery_codes(principal_id, code_hash, used_at)`, migration `095`.
- **API and events:** `POST /api/auth/mfa/enroll`, `POST /api/auth/mfa/verify`, `POST /api/auth/recovery-codes`. Events `mfa.enrolled`, `mfa.recovery_used`, `mfa.reset_by_admin`.
- **UI:** Enrollment wizard with three steps, the code list with a print action and the remaining-count warning.
- **Repo placement:** core `packages/core/src/permissions/mfa.ts` (new), handler `apps/web/src/server/handlers/auth/mfa/route.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-111, PRM-040, ENC-014.
- **Acceptance:**
  - [ ] Enrollment confirms with one valid code.
  - [ ] Codes are hashed and single use.
  - [ ] The remaining count warns at three.
  - [ ] An admin reset is audited.
- **Test plan:** unit (code hashing, single use, count), handler (enroll, verify, reset), UI (wizard), manual script (sign in with a recovery code).
- **Sources:** our design; the factor secret is stored encrypted with the device key path from ENC-020, not in plain text.
- **Baseline:** `[ ]` no second factor.
- **Arabic and RTL:** The QR code is centered, the secret is LTR monospace, and the code list uses locale digits only for the count, never inside a code.

### PRM-123 Admin role for support without content access

- **Parent / sub-features:** children PRM-123.1 (capabilities), PRM-123.2 (exclusions), PRM-123.3 (assignment)
- **What it does:** A support role can manage members, sessions and policies without reading page content, so a support person does not need a content grant.
- **Rules and edge cases:**
  - 1. Capabilities: `member.manage`, `session.manage`, `audit.read`, `policy.manage`; it does not include `page.read`.
  - 2. A support principal sees titles only in the audit log, never page bodies.
  - 3. It cannot grant itself a page role; the ceiling rule (PRM-107) applies with its own capability set.
  - 4. Assignment is by the owner and is audited with the scope of the assignment.
  - 5. A support principal can reset a second factor and revoke sessions, which are the two actions that justify the role.
  - 6. Removing the role removes the capabilities at the next request.
- **Data:** `workspace_members.role` gains `support` in the enum, migration `096`.
- **API and events:** role change through PRM-002. Events `member.role_changed`.
- **UI:** Members table offers `Support` in the role select for owners, with a tooltip listing the capabilities.
- **Repo placement:** core `packages/core/src/permissions/capabilities.ts`, `roles.ts`, handler `apps/web/src/server/handlers/workspace/members/route.ts`.
- **Dependencies:** PRM-002, PRM-003, PRM-107, PRM-122.
- **Acceptance:**
  - [ ] The capability set excludes page reads.
  - [ ] The audit view shows no bodies.
  - [ ] The role cannot grant page roles.
  - [ ] Removal takes effect at the next request.
- **Test plan:** unit (capability set, subset relation), handler (support reads a page, expect 403), UI (role select), manual script (support resets a factor).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 2 (`[V]` five admin role types) is an idea input, and our set is smaller on purpose.
- **Baseline:** `[ ]` no roles at all.
- **Arabic and RTL:** The role label `دعم` is short enough for the select; the capability tooltip is a translated list.
