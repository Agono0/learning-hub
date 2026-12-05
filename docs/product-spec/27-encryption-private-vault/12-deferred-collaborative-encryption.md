# 27.12 Deferred collaborative encryption

**Status:** reachable - `packages/core/src/access/audit-view.ts` exists and the import graph reaches it; `packages/core/tests/vault-search.test.ts` imports it; not driven in a browser.

Everything here is out of release 1. The entries exist so that a later build inherits the decisions instead of re-litigating them, and so that no entry elsewhere promises something this file rules out.

**Citation check, 2026-12-02, main d1fefbaea:** 4 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-110 Real-time editing over encrypted content

- **Parent / sub-features:** children ENC-111 (search), ENC-112 (rendering), ENC-113 (key escrow)
- **What it does:** Real-time collaborative editing of encrypted pages is deferred, and this entry records why and what a later version would need.
- **Rules and edge cases:**
  - 1. The blocker is the server: a server that merges operations must read plaintext, and a server that does not read plaintext cannot resolve conflicts without a client round trip.
  - 2. A later version would need client-side merge with an encrypted operation log and a way to bound the log without the server inspecting it.
  - 3. Until then, encrypted content is edited by one client at a time with the last write winning, and a conflict produces a copy rather than a merge (see the page editing entry in 03).
  - 4. No entry in this folder promises a live cursor, presence or multiplayer editing on encrypted content.
  - 5. If the feature is attempted, the operation log must not be readable by the server, which rules out a server-side sequence authority.
  - 6. The decision is revisited only with a design that answers rules 1 and 5 in writing.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-037, ENC-078, ENC-065.
- **Acceptance:**
  - [ ] The blocker is stated.
  - [ ] The last-write-wins behavior is stated.
  - [ ] No entry promises live editing on encrypted content.
  - [ ] Revisiting requires a written design.
- **Test plan:** review checklist for new entries in this folder, manual script (grep the folder for multiplayer claims).
- **Sources:** our design; research `../research/encryption-local-first-E1.md` section 5 covers local-first conflict handling and is used here as the constraint, not as an implementation.
- **Baseline:** `[ ]` deferred by this entry.
- **Arabic and RTL:** No interface text.

### ENC-111 Workspace-wide search over encrypted content

- **Parent / sub-features:** children ENC-111.1 (local), ENC-111.2 (server), ENC-111.3 (index)
- **What it does:** Search across encrypted content runs on the device that holds the key, and the server never builds an index over plaintext.
- **Rules and edge cases:**
  - 1. The device keeps a local index built from decrypted content and searches it without a network call.
  - 2. The server may store an encrypted index blob per device, but it cannot query it, so a server-side search is impossible by construction.
  - 3. A search on a locked device returns nothing and the surface says the vault is locked rather than "no results".
  - 4. An encrypted index is per device, so a second device builds its own and the two are not required to match.
  - 5. The index is deleted when the vault is deleted, and it is not included in a backup unless the backup is encrypted (ENC-054).
  - 6. A design that would let the server match a query against encrypted content is out of scope until it can be shown not to leak the query.
- **Data:** local index files; `vault_index_blobs` (deferred).
- **API and events:** none in release 1.
- **UI:** The search surface states the locked case.
- **Repo placement:** Not built. There is no vault or encrypted search: `packages/core/src/search/` (index-freshness, query-parser, rebuild, snippet, tag-chips, visibility) and `packages/db/src/repos/search-index.ts` never mention vault, locked or encrypt. The rule belongs in `searchVault` in `packages/core/src/vault/search.ts` (new).
- **Dependencies:** ENC-033, ENC-031, ENC-072.
- **Acceptance:**
  - [ ] Search is local only.
  - [ ] The server cannot query the index.
  - [ ] Locked search says locked.
  - [ ] Indexes are per device.
  - [ ] A server-side matching design is out of scope.
- **Test plan:** manual script (search while locked), review of network calls during search.
- **Sources:** our design.
- **Baseline:** `[x]` search is local only today, per ENC-033; the server-side part is deferred.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/src/vault/search.ts` does not resolve, and no symbol named in this entry exists anywhere in `packages` or `apps`. The feature is not there at all, which is consistent with this file being the deferred one and still worth flagging on a ticked entry.
- **Arabic and RTL:** The locked-search sentence is one Arabic line and does not say "no results".

### ENC-112 Server-side rendering of encrypted pages

- **Parent / sub-features:** children ENC-112.1 (no SSR), ENC-112.2 (shell), ENC-112.3 (preview)
- **What it does:** An encrypted page is rendered on the client only, and the server sends a shell with no content, so a server-side renderer never sees plaintext.
- **Rules and edge cases:**
  - 1. The server response for an encrypted page contains the page id, the envelope version and a loading shell, and no title or body.
  - 2. The document title in the browser tab is set by the client after decryption, so it does not appear in server logs.
  - 3. A link preview crawler receives the shell and no metadata beyond the workspace name, which is not encrypted.
  - 4. The shell is cached but contains nothing secret, so caching it is safe.
  - 5. A future server-side renderer is out of scope while the server has no key, which is the same rule as ENC-110.
  - 6. A test asserts that the server response for an encrypted page contains no title string from the fixture.
- **Data:** no table.
- **API and events:** the page route returns the shell.
- **UI:** The loading shell.
- **Repo placement:** `apps/web/src/app/(app)/pages/[id]/`, tests `packages/core/tests/encrypted-shell.test.ts` (new).
- **Dependencies:** ENC-037, ENC-017, PRM-072.
- **Acceptance:**
  - [ ] The shell carries id and version only.
  - [ ] The tab title is set client side.
  - [ ] Crawlers get no title.
  - [ ] The shell is safe to cache.
  - [ ] The fixture test exists.
- **Test plan:** the shell test in CI, manual script (curl an encrypted page and read the body).
- **Sources:** our design.
- **Baseline:** `[ ]` no encrypted pages exist yet, so the shell is a design commitment.
- **Arabic and RTL:** The shell shows no text, so no direction applies.

### ENC-113 Organization key escrow is refused

- **Parent / sub-features:** children ENC-113.1 (refusal), ENC-113.2 (alternative), ENC-113.3 (revisit)
- **What it does:** A workspace cannot hold a copy of a member's vault key, and the supported enterprise recovery path is a recovery key the person controls plus an admin-assisted reset that loses old data.
- **Rules and edge cases:**
  - 1. No endpoint accepts a key or a wrapped key from a member for storage by a workspace.
  - 2. The reason is stated plainly: escrow would make the workspace able to read member secrets, which contradicts ENC-037 and the privacy claims in 11.
  - 3. The supported path is the recovery key (ENC-060) and, failing that, ENC-064: the data is gone and the person is told so.
  - 4. An admin can help a person reset their vault, which deletes the old ciphertext after the person confirms, and this is recorded.
  - 5. A customer requirement for escrow is answered with this entry rather than a bespoke feature.
  - 6. Revisiting requires a design where the workspace holds a share that it cannot use alone, and that design is not approved here.
- **Data:** no table.
- **API and events:** no endpoint exists, which is the enforcement.
- **UI:** The reset flow states that old items are lost.
- **Repo placement:** Policy, no module. The correct implementation is the absence of a code path: no endpoint may accept a wrapped key. The only mention of escrow is `CALIBRATED_FLEXIBILITY_SUITES` in `packages/core/src/flexibility/content.ts`, which is unrelated. Nothing to build.
- **Dependencies:** ENC-037, ENC-060, ENC-064, PRM-051.
- **Acceptance:**
  - [ ] No escrow endpoint exists.
  - [ ] The refusal reason is written.
  - [ ] The supported path is named.
  - [ ] Admin reset is recorded.
  - [ ] Revisiting needs an unusable-alone share design.
- **Test plan:** review checklist (an endpoint inventory check that no route stores a key), manual script (search the route registry for key upload).
- **Sources:** our design.
- **Baseline:** `[x]` no escrow exists today, and this entry keeps it that way.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/src/vault/recovery.ts` does not resolve and no symbol named in this entry exists. Unbuilt, consistent with the file being deferred.
- **Arabic and RTL:** The reset confirmation is Arabic and names the loss in one sentence before the destructive action.

### ENC-114 Shared vaults between people

- **Parent / sub-features:** children ENC-114.1 (model), ENC-114.2 (revocation), ENC-114.3 (no release)
- **What it does:** A vault shared between people is deferred, and the entry records the model it would need so a partial version is not shipped by accident.
- **Rules and edge cases:**
  - 1. The model would be a per-shared-vault data key wrapped for each member, with a key epoch per membership change (ENC-065).
  - 2. Revocation would require re-wrapping and re-encrypting, and a removed member keeps whatever they copied, which the product would have to state.
  - 3. Until then the vault is single person (ENC-037) and there is no way to add a second reader to an item.
  - 4. A share link on a vault item does not exist and is not planned for release 1.
  - 5. An attempt to build this must answer revocation, epoch growth and the copied-data admission before it starts.
  - 6. The entry is the place a future team cites, so the constraints are not rediscovered.
- **Data:** none in release 1.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-037, ENC-065, ENC-039.
- **Acceptance:**
  - [ ] The key model is written.
  - [ ] Revocation limits are written.
  - [ ] The vault is single person today.
  - [ ] No share link on vault items.
  - [ ] Three questions must be answered first.
- **Test plan:** review checklist, manual script (grep for a share path on vault items).
- **Sources:** our design.
- **Baseline:** `[x]` single-person vault today, matching ENC-037.
- **Arabic and RTL:** No interface text.

### ENC-115 Encrypted audit logs

- **Parent / sub-features:** children ENC-115.1 (today), ENC-115.2 (why not), ENC-115.3 (hash chain)
- **What it does:** The audit log is not encrypted, because an owner must be able to read it without a member's key, and the integrity protection is the hash chain instead.
- **Rules and edge cases:**
  - 1. Audit events are stored in clear with ids and titles only, and never with item bodies (PRM-042, PRM-146).
  - 2. Encrypting the log per member would make it unreadable to the owner and to a reviewer, which defeats its purpose.
  - 3. Integrity comes from the hash chain in PRM-043, so tampering is detectable even though the content is readable.
  - 4. An event that must reference encrypted content stores the item id, never a decrypted snippet.
  - 5. A workspace policy cannot switch the audit log to encrypted storage, because that would silently break the owner's ability to review.
  - 6. The trade-off is stated in the security note (ENC-089) so nobody assumes the log is private from the workspace.
- **Data:** `audit_events` (existing).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** Real: `clampRetentionDays` and `matchesFilter` in `packages/core/src/access/audit-view.ts` and `auditCsv` in `packages/core/src/admin-export/audit.ts`. Not built: neither file mentions encryption, so this entry's encrypted-audit rules have no code.
- **Dependencies:** PRM-040, PRM-043, ENC-089.
- **Acceptance:**
  - [ ] The log is not encrypted.
  - [ ] The reason is written.
  - [ ] Integrity is the hash chain.
  - [ ] Events carry ids, not snippets.
  - [ ] The trade-off appears in the security note.
- **Test plan:** review of the audit writer for body fields, manual script (read the security note).
- **Sources:** our design.
- **Baseline:** `[x]` the log is unencrypted today.
- **Citation check (2026-12-02, main d1fefbaea):** `packages/core/src/audit/` does not resolve and no symbol named in this entry exists. Unbuilt, consistent with the file being deferred.
- **Arabic and RTL:** The security note sentence is Arabic and says the workspace can read the log.

### ENC-116 Post-quantum readiness

- **Parent / sub-features:** children ENC-116.1 (today), ENC-116.2 (plan), ENC-116.3 (no promise)
- **What it does:** No post-quantum primitive is used in release 1, and the envelope version field is the path a later migration would take.
- **Rules and edge cases:**
  - 1. Release 1 uses AES-256-GCM, ECDSA P-256 and SHA-256 as listed in ENC-086.
  - 2. A later hybrid key exchange or signature scheme would arrive as a new envelope version (ENC-006) plus a migration entry (ENC-066).
  - 3. Stored ciphertext is not required to be re-encrypted for confidentiality against a future quantum attacker, because the symmetric layer is the one that matters for data at rest and its strength is unchanged.
  - 4. Signature migration is the harder case, and the plan is to accept both signature kinds during a transition window rather than to re-sign history.
  - 5. The product makes no post-quantum claim in any copy, which ENC-089 enforces.
  - 6. The review in ENC-086 covers this row when a standard changes.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-086, ENC-006, ENC-066, ENC-089.
- **Acceptance:**
  - [ ] No post-quantum primitive today.
  - [ ] The migration path is the version field.
  - [ ] The symmetric reasoning is written.
  - [ ] Signature transition accepts both kinds.
  - [ ] No post-quantum claim in copy.
- **Test plan:** review checklist, catalog grep for the claim words.
- **Sources:** our design; the primitive list in research `../research/encryption-local-first-E1.md` section 2 is the current baseline.
- **Baseline:** `[x]` no post-quantum primitive today.
- **Arabic and RTL:** No interface text.

### ENC-117 Encrypted attachments in shared pages

- **Parent / sub-features:** children ENC-117.1 (today), ENC-117.2 (would need), ENC-117.3 (statement)
- **What it does:** An attachment on a shared page is protected by the share's access control, not by per-recipient encryption, and the entry says so instead of implying otherwise.
- **Rules and edge cases:**
  - 1. An attachment uploaded to a shared page is stored as the page's content is stored, with access enforced by the server on every request.
  - 2. Per-recipient encryption of a shared attachment would need a key per recipient and re-encryption on every access change, which release 1 does not do.
  - 3. The vault's own attachment encryption (ENC-071) applies only inside the vault, which is single person.
  - 4. A page moved from the vault into a shared workspace loses vault encryption and becomes server-protected, and the move warns once before it happens.
  - 5. A person who downloads a shared attachment has a copy the product cannot revoke, and the share dialog says so once per workspace.
  - 6. The security note lists this limit under ENC-093 style wording.
- **Data:** no table.
- **API and events:** the move handler warns and records the acknowledgement.
- **UI:** The warning on move and the once-per-workspace line in the share dialog.
- **Repo placement:** `apps/web/src/app/(app)/pages/`, `packages/core/src/vault/move.ts` (new).
- **Dependencies:** ENC-071, ENC-037, ENC-093, PRM-073.
- **Acceptance:**
  - [ ] Shared attachments are server-protected.
  - [ ] The vault path is separate.
  - [ ] Moving out of the vault warns and records the acknowledgement.
  - [ ] Download copies are admitted.
  - [ ] The limit is in the security note.
- **Test plan:** integration test on the move, manual script (move an attachment and read the warning).
- **Sources:** our design.
- **Baseline:** `[ ]` no move path from vault to workspace.
- **Arabic and RTL:** The warning is Arabic and its acknowledgement is a checkbox with a one-word label.

### ENC-118 What would have to change for end-to-end encrypted workspaces

- **Parent / sub-features:** children ENC-118.1 (list), ENC-118.2 (cost), ENC-118.3 (decision)
- **What it does:** The entry lists every server capability that would have to change for a fully end-to-end encrypted workspace, so the cost is visible when someone asks for it.
- **Rules and edge cases:**
  - 1. Would change: server-side search, server-side permission checks on content, audit events that name items, link previews, notifications with titles, export, and the share link flow.
  - 2. Each item is a current feature that depends on the server reading content, so each is a real cost rather than a preference.
  - 3. Permission checks could move to key distribution, which changes what a revocation means and how fast it takes effect (PRM-102 would no longer be one minute).
  - 4. The decision recorded here is that release 1 keeps server-enforced permissions on shared content and encrypts only the personal vault.
  - 5. A request for encrypted workspaces is answered with this list and the decision, not with a partial build.
  - 6. The entry is reviewed when a feature in rule 1 is redesigned for another reason.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file.
- **Dependencies:** ENC-037, ENC-110, ENC-112, ENC-115.
- **Acceptance:**
  - [ ] Seven capabilities are listed.
  - [ ] Each is tied to a current feature.
  - [ ] The revocation consequence is stated.
  - [ ] The decision is written.
  - [ ] Review is tied to redesigns.
- **Test plan:** review checklist, manual script (walk a new feature through the list).
- **Sources:** our design.
- **Baseline:** `[x]` the decision matches the current architecture.
- **Arabic and RTL:** No interface text.

### ENC-119 Deferred items are marked in the folder

- **Parent / sub-features:** children ENC-119.1 (marking), ENC-119.2 (index), ENC-119.3 (test)
- **What it does:** Every deferred item in this folder is marked as deferred in one place, so a reader does not mistake a design note for a shipped behavior.
- **Rules and edge cases:**
  - 1. A deferred entry uses baseline `[ ]` with the reason starting with `deferred`, and a shipped one uses `[x]` with the file and constant that prove it.
  - 2. The folder's `00-scope.md` lists the deferred entries by id in one paragraph.
  - 3. A documentation test asserts that every entry whose baseline is `[ ]` appears in the scope list.
  - 4. The test also asserts that no deferred entry uses wording that claims it works.
  - 5. Adding a deferred entry requires updating the scope list in the same pull request.
  - 6. The scope list is regenerated from the entries rather than maintained by hand where the test can do it.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `27-encryption-private-vault/00-scope.md`, tests `docs/product-spec/tests/deferred.test.mjs` (new).
- **Dependencies:** ENC-001, ENC-089.
- **Acceptance:**
  - [ ] Deferred entries are marked in a fixed way.
  - [ ] The scope list names them.
  - [ ] The test checks the list against the entries.
  - [ ] The test checks the wording.
  - [ ] Adding one updates the list.
- **Test plan:** the documentation test in CI, manual script (add a deferred entry and watch the test fail).
- **Sources:** our design.
- **Baseline:** `[ ]` no such test.
- **Citation check (2026-12-02, main d1fefbaea):** `27-encryption-private-vault/00-scope.md` resolves relative to this file's own directory (`docs/product-spec/27-encryption-private-vault/00-scope.md` exists); it is written as a bare relative path and reads as non-resolving from the repository root.
- **Arabic and RTL:** No interface text.
