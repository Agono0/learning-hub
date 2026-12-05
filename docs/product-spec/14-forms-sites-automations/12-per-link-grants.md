# 14.12 Per-link grants for published pages

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4a58da33` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file specifies the one access gap that `04-public-sites-and-wikis.md` touches but does not define: a single link that grants access to one published page or one site, with its own password, its own expiry and its own revocation, so access can be given and taken back without rotating the site's public link. SIT-002 (view, play and edit modes) and SIT-005 (unpublish, cache and link rotation) own the site-level rules and are not restated here.

Read in the tree before writing:

- `packages/core/src/share-channels/engine.ts` issues `lh2.` tokens and chooses visibility per channel between `link` (anyone with the link) and `invite` (an invite token issued by the creator), and states that author identity is a learner-chosen handle. That is the closest existing pattern for a scoped token and is reused here rather than invented.
- `packages/core/src/share-channels/host-policy.ts` holds the host policy with `MAX_REDIRECT_HOPS = 3` and its own SSRF limitation note.
- `packages/core/src/identity-crypto.ts` holds `SIGNED_REQUEST_WINDOW_MS` (5 minutes) and the signing helpers; `packages/core/src/crypto-sync.ts` holds `hmacSha256`, `constantTimeEqual` and `canonicalJson`, which is the pattern for verifying a token without a database lookup on every request.
- No grant, token or password table exists for published pages. Every table here is `[ ]` new with a migration placeholder.

### LNK-001 A grant is a token scoped to one page or one site

- **Parent / sub-features:** root of 14.12. Children LNK-002 (password), LNK-003 (expiry and revocation).
- **What it does:** An owner creates a grant that names one page or one whole site, and the resulting link carries a token that admits only that scope.
- **Rules and edge cases:**
  - 1. The scope is a single page or a whole site, chosen at creation, and it is stored on the grant, never inferred from the URL a visitor arrived by.
  - 2. The token is opaque and random, stored as a hash with a short prefix for lookup, and never appears in a log line in full (PAPI-002 rule 2 has the same rule for API keys).
  - 3. A token for one page does not admit another page of the same site, even one under the same parent; the test asserts this against a sibling page.
  - 4. A grant on a site does not admit a page the owner has not published, because a grant cannot widen publishing (SIT-001).
  - 5. A grant carries a label the owner chose, so a list of grants is readable a month later.
  - 6. The grant is checked on every request against the scope, and a mismatch returns the same 404 as a missing page so a probe learns nothing (PUB-022, NAV-004 rule 5).
  - 7. Creating a grant requires the share capability, and the grant records who created it.
  - 8. The token in the URL is not sent in the referrer to third parties, through the same no-referrer rule a published page already uses (SIT-006).
  - 9. A test creates a page grant and a site grant and asserts four cases: own page, sibling page, unpublished page, other site.
  - 10. The token is never placed in a URL that also carries a query parameter the owner could be tricked into sharing, because the grant link is generated whole.
- **Data:** `page_grants(id, site_id, scope_kind, scope_id, token_prefix, token_hash, label, created_by, created_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/sites/:id/grants`, `GET /api/sites/:id/grants` (`new`). Events `grant.created`.
- **UI:** the grants list in site settings, with the link shown once at creation.
- **Repo placement:** core `packages/core/src/sites/grants.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-002, PUB-022, PAPI-002.
- **Acceptance:**
  - [ ] Scope is stored on the grant and never inferred.
  - [ ] The token is stored hashed and shown once.
  - [ ] A page grant does not admit a sibling page.
  - [ ] A grant cannot widen publishing.
  - [ ] A mismatch returns the same 404 as a missing page.
- **Test plan:** the four-case scope test; a token-format test; a referrer test; a 404-indistinguishability test.
- **Sources:** our design; the `lh2.` token and the visibility model are read in `packages/core/src/share-channels/engine.ts`.
- **Baseline:** `[ ]` no per-page grant exists.
- **Arabic and RTL:** The grants list mirrors; the link is Latin and left to right, and the label is the owner's own text.

### LNK-002 A password on a grant is checked on the server and never cached in the link

- **Parent / sub-features:** LNK-001. Children LNK-002.1 (password), LNK-002.2 (session).
- **What it does:** A grant can carry a password, the password is verified on the server, and a correct entry issues a short-lived session for that grant instead of putting the password in the URL.
- **Rules and edge cases:**
  - 1. The password is hashed with a slow hash and the hash is never returned by any read route.
  - 2. The password never appears in a URL, a query string or a log line; the visitor types it on a page served for that grant.
  - 3. A correct entry issues a session cookie scoped to that grant and that path, with a stated lifetime (`proposal`: 12 hours).
  - 4. Wrong entries are rate-limited per grant and per source, with the same retry-hint shape as the API (PAPI-004), so guessing is slow without locking out a legitimate visitor.
  - 5. The rate limit does not reveal whether a password exists for a grant; a grant without a password and a grant with a wrong password entry return different pages but the same rate-limit behavior.
  - 6. Changing a password invalidates existing sessions for that grant, and the UI says so before saving.
  - 7. The password is set by the owner through the same secret-handling path as any other secret we store, and it is never echoed back.
  - 8. A session is checked on the server for every request; a client-side flag alone is not enough.
  - 9. A test asserts a wrong password is rate-limited, a right one issues a session, and a password change kills the old session.
  - 10. The grant page states that the link is shareable and the password is what protects it, so an owner is not misled about the strength of a link alone.
- **Data:** password hash on the grant row, and a grant session record (`new`).
- **API and events:** `POST /api/grants/:token/unlock` (`new`). Events `grant.unlocked`, `grant.locked.out`.
- **UI:** the unlock page and the password field in the grant editor.
- **Repo placement:** core `packages/core/src/sites/grant-password.ts` (`new`), tests (`new`).
- **Dependencies:** LNK-001, PAPI-004, PRM-061.
- **Acceptance:**
  - [ ] The hash is never returned by a read route.
  - [ ] No password appears in a URL or a log.
  - [ ] A correct entry issues a path-scoped session with a stated lifetime.
  - [ ] Wrong entries are rate-limited without revealing whether a password exists.
  - [ ] A password change invalidates old sessions.
- **Test plan:** an unlock test; a rate-limit test; a session-invalidation test; a log-scan test.
- **Sources:** our design; the rate-limit header shape is PAPI-004's.
- **Baseline:** `[ ]` no grant password exists.
- **Arabic and RTL:** The unlock page mirrors and its error text is translated; the password field is left to right.

### LNK-003 Expiry and revocation take effect on the next request

- **Parent / sub-features:** LNK-001. Children LNK-003.1 (expiry), LNK-003.2 (revoke), LNK-003.3 (list).
- **What it does:** A grant can expire on a date or after a number of uses, and it can be revoked immediately; both take effect on the next request, and the list shows which grants are still live.
- **Rules and edge cases:**
  - 1. Expiry is a date, a number of uses, or both, and both are optional but at least one is required, because a grant that never ends is a public link with extra steps.
  - 2. A use is counted on a successful unlock or a successful page view through the token, and the counter is stored with the grant, not derived from logs.
  - 3. Revocation is one action, takes effect on the next request, and does not depend on a cache expiring; the check is a database read on the request path, kept cheap by the token prefix lookup (LNK-001 rule 2).
  - 4. A revoked grant returns the same 404 as a missing page (LNK-001 rule 6), so a revoked link is not distinguishable from a wrong one.
  - 5. Sessions issued before a revocation are invalidated with it, not left to run out.
  - 6. The list shows each grant's label, scope, creation date, expiry, uses and state, and the two numbers agree with the counters.
  - 7. Deleting a page revokes its grants in the same transaction, and the list marks them as revoked by deletion rather than leaving them live.
  - 8. A grant's expiry date is shown to a visitor when the grant has expired, so a person with an old link knows to ask for a new one.
  - 9. A test expires a grant by date and by use count, revokes a third, and asserts the next request for each and the session invalidation.
  - 10. An owner can export the grant list with the site export, and the export contains no token and no password hash (XAR-001).
- **Data:** expiry and use fields on the grant row, plus a `revoked_at` (`new`).
- **API and events:** `POST /api/sites/:id/grants/:grantId/revoke`, `DELETE /api/sites/:id/grants/:grantId` (`new`). Events `grant.revoked`, `grant.expired`.
- **UI:** the grants list with state, and the expired page for a visitor.
- **Repo placement:** core `packages/core/src/sites/grant-lifecycle.ts` (`new`), tests (`new`).
- **Dependencies:** LNK-001, LNK-002, SIT-005, XAR-001.
- **Acceptance:**
  - [ ] At least one end condition is required.
  - [ ] Uses are counted on success and stored with the grant.
  - [ ] Revocation takes effect on the next request and kills sessions.
  - [ ] A revoked grant is indistinguishable from a missing page.
  - [ ] Deleting a page revokes its grants in the same transaction.
  - [ ] The export holds no token and no hash.
- **Test plan:** a date-expiry test; a use-count test; a revoke test; a delete-cascade test; an export-scan test.
- **Sources:** our design; SIT-005 owns site-level link rotation, which this complements rather than replaces.
- **Baseline:** `[ ]` no grant lifecycle exists.
- **Arabic and RTL:** The list mirrors; the expiry date uses the reader's locale and the expired page is translated.
