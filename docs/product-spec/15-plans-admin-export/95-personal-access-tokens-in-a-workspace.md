# 15.95 Personal access tokens in a workspace

Header: repo read at branch head `f0c77b63` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the workspace-administration side of personal access tokens: who may mint one, what the workspace can see and revoke, and what happens when a member leaves. Token authentication itself is a platform concern, and the suspension rule that disables a member's tokens is `11-permissions-security/15-suspension-and-investigation.md` (rule 5); this file does not re-own either.

Read in the tree before writing:

- `packages/db/migrations/` for the migration placeholder
- `11-permissions-security/15-suspension-and-investigation.md` for the disable-not-delete rule

### PAT-001 Any member can mint a token, and an owner can require an expiry date

- **Parent / sub-features:** ADX-001. Children PAT-001.1 (minting), PAT-001.2 (expiry policy).
- **What it does:** A member mints a token for the API with a name, a scope set and an expiry; the workspace can require that every token expires, so no forgotten token lives forever.
- **Rules and edge cases:**
  - 1. A token has a name, a scope set chosen from a fixed list, an expiry date, and the member who owns it; the secret is shown once at creation and only its hash is stored.
  - 2. Scopes never exceed the member's own permissions: a member who cannot export cannot mint a token that exports, because a token is the member acting, not a new principal.
  - 3. A workspace can set a maximum token lifetime; minting beyond it is refused with the limit stated, and existing longer tokens are not retroactively killed but cannot be renewed past the limit.
  - 4. A token's scopes can be narrowed later by its owner; widening requires a new token, because quiet privilege growth is how tokens become master keys.
  - 5. When a member's role drops, tokens keep working only within the new role's permissions, evaluated at use time, because stored scopes go stale and live evaluation does not.
  - 6. When a member is suspended, their tokens are disabled, not deleted, per the security lane's rule, and restoring the member restores them.
  - 7. When a member leaves or is removed, their tokens are revoked at removal, and the audit entry names the tokens by name and scope, never by secret.
  - 8. A token cannot mint another token; automation that needs a second token goes through a human session, because token-minting tokens are how a leak becomes an infestation.
  - 9. The last-used time is recorded per token and shown in the list, so a token unused for months is visibly stale.
  - 10. A token's requests count against the member's own rate limits, not a separate budget, so automation cannot outrun the member's fair share.
- **Data:** `personal_access_tokens(id, member_id, name, scopes jsonb, expires_at, secret_hash, last_used_at, created_at)` (`new`, migration placeholder 079). [ ] verify against the schema whether a token table already exists under another name before migrating.
- **API and events:** mint, list, narrow and revoke routes (`new`); events `token.created`, `token.revoked` for the audit trail (PRM-040).
- **UI:** a Tokens section in the member's own settings, and a workspace token list for owners naming member, token name, scopes, expiry and last use.
- **Repo placement:** the token routes next to the API auth middleware (`new` module); the admin list in the workspace settings screens.
- **Dependencies:** ADX-001 for roles; PRM-040 for audit; the security lane's suspension rule.
- **Acceptance:**
  - [ ] The secret is shown once and only its hash is stored.
  - [ ] Scopes are capped by the member's live permissions at use time.
  - [ ] Removal revokes and audits; suspension disables and restores.
- **Test plan:** a hash-only storage test; a role-drop evaluation test; a removal-revocation test; a no-token-minting-token test.
- **Sources:** our design; standard practice (GitHub-style token hygiene); the security file's suspension rule.
- **Baseline:** [ ] verify the API auth middleware's location and the fixed scope list before writing the routes.
- **Arabic and RTL:** token names are member text in any script; the scope list uses fixed English identifiers with Arabic glosses.

### PAT-002 Owners see every token in the workspace and can revoke one with a stated reason

- **Parent / sub-features:** PAT-001.
- **What it does:** The workspace token list shows all members' tokens, and an owner can revoke any of them, with the reason recorded and the member told.
- **Rules and edge cases:**
  - 1. The list shows member, token name, scopes, expiry, last use and creation date; secrets are never shown anywhere after creation.
  - 2. Revoking another member's token requires a stated reason from a short list (compromise suspected, member asked, policy) plus optional free text, because unexplained revocation teaches members to distrust the audit trail.
  - 3. The member is notified of the revocation and its reason through the workspace's notification channel; their own revocations are not notified, because they did it.
  - 4. A revoked token fails with a plain invalid-token error; the API never says "revoked by an owner" to a caller, because the caller may be the attacker.
  - 5. The audit entry (PRM-040) records revoker, owner, token name, scopes and reason, and is exportable with the audit export (AEX-001).
  - 6. An owner cannot revoke the tokens of another owner without the same reason step; ownership is not a bypass of the record.
- **Data:** revocation state and reason on the token row (`new` columns within migration placeholder 079).
- **API and events:** the revoke route with the reason field; `token.revoked` carries the reason code.
- **UI:** the workspace token list with a revoke action and the reason dialog.
- **Repo placement:** the admin list and dialog in the workspace settings screens (`new`).
- **Dependencies:** PAT-001; PRM-040; AEX-001.
- **Acceptance:**
  - [ ] Revocation requires a reason and notifies the member.
  - [ ] The API error to the caller stays generic.
  - [ ] The audit entry carries the stated fields and exports.
- **Test plan:** a reason-required test; a notification test; a generic-error test.
- **Sources:** our design; PRM-040 owns the audit record shape.
- **Baseline:** [ ] verify the notification channel for security notices before wiring the member notice.
- **Arabic and RTL:** the reason list is localized; the member's notification renders fully in Arabic.
