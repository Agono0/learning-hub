# 24.63 Certificate verification depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-486+). Anchors: certificates ARE-332, identity crypto (verified `identity-crypto.ts`), sharing ARE-340.

### ARE-486 Certificate identity model

- **Parent / sub-features:** ARE-332.
- **What it does:** each certificate carries a verification id and states exactly what it attests: exam, score, aggregation rule, date, workspace.
- **Rules and edge cases:**
  1. The id is a random token, not derived from personal data, stated in the docs.
  2. The certificate names the issuer workspace by its public name only.
  3. The attestation fields render on the certificate itself; nothing attested lives only in metadata.
  4. Revocation (score changes after disputes) marks the certificate revoked with the reason class.
  5. The model states plainly that a certificate is an app record, not an accredited credential.
- **Data:** Certificate rows with tokens.
- **API and events:** Exam routes.
- **UI:** Certificate view.
- **Repo placement:** Results; sharing.
- **Dependencies:** ARE-332, ARE-457, ARE-470.
- **Acceptance:**
  - [ ] Token randomness (unit test).
  - [ ] Revocation renders (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (identity-crypto verified for randomness primitives).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Certificate fields localize; names render as entered.

### ARE-487 Verification lookup flow

- **Parent / sub-features:** ARE-486.
- **What it does:** anyone with a verification id checks it against the workspace's published verification endpoint or the teacher's shared lookup.
- **Rules and edge cases:**
  1. The lookup returns attestation fields plus validity state, nothing else about the learner.
  2. Lookup failures distinguish unknown id from revoked, with neutral copy.
  3. The flow works without an account; rate limits apply and are stated.
  4. Revoked certificates show the revocation date and reason class.
  5. The lookup page carries the same not-an-accredited-credential statement.
- **Data:** Lookup reads over certificate rows.
- **API and events:** Exam routes; share routes.
- **UI:** Verification page.
- **Repo placement:** Sharing; public surface.
- **Dependencies:** ARE-340, ARE-486.
- **Acceptance:**
  - [ ] Lookup returns attestation only (handler test).
  - [ ] Unknown vs revoked distinct (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The verification page renders in both locales.

### ARE-488 Certificate sharing controls

- **Parent / sub-features:** ARE-486.
- **What it does:** learners share certificates as image or link; each share shows exactly what the recipient can see before sending.
- **Rules and edge cases:**
  1. The preview lists attestation fields and the verification id.
  2. Link shares can be withdrawn; withdrawal marks the id invalid for lookup, stated in the UI.
  3. Image shares state they cannot be withdrawn once sent.
  4. Shares never include the learner's other results or history.
  5. The share sheet uses SHS block conventions.
- **Data:** Share state per certificate.
- **API and events:** Share routes.
- **UI:** Share flow.
- **Repo placement:** Results; sharing.
- **Dependencies:** ARE-486, ARE-487, SHS-001.
- **Acceptance:**
  - [ ] Withdrawal invalidates (handler test).
  - [ ] Preview accurate (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-489 Tamper-evidence honesty

- **Parent / sub-features:** ARE-486.
- **What it does:** the docs state what prevents tampering (lookup against issuer data) and what does not (the image itself is editable).
- **Rules and edge cases:**
  1. The certificate image carries copy saying verification requires the lookup, with the id visible.
  2. The docs never claim cryptographic proof where none exists.
  3. Where signing is implemented later, the entry updates with the mechanism; the placeholder states current limits.
  4. Teachers see the same honesty statement in the issuance flow.
  5. The verification page repeats the limits statement.
- **Data:** None.
- **API and events:** None.
- **UI:** Honesty copy.
- **Repo placement:** Results; docs.
- **Dependencies:** ARE-486, ARE-487.
- **Acceptance:**
  - [ ] Statement present on image (UI test).
  - [ ] No overclaim in docs (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales carry the statement.

### ARE-490 Bulk issuance for teachers

- **Parent / sub-features:** ARE-486.
- **What it does:** teachers issue certificates for a cohort from the board, previewing names and scores before commit.
- **Rules and edge cases:**
  1. The preview lists every recipient with their aggregated score and rule (ARE-457).
  2. Issuance notifies learners per their NCH settings; the preview states this.
  3. Issuance logs in the audit trail (ARE-170) with the cohort count.
  4. Re-issuance after a dispute creates a new certificate version and revokes the old (ARE-486).
  5. The flow runs offline and queues sends.
- **Data:** Issuance batch rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Bulk issuance flow.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-170, ARE-457, ARE-486, NCH-001.
- **Acceptance:**
  - [ ] Preview accurate (unit test).
  - [ ] Re-issuance revokes old (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-491 Certificate retention and export

- **Parent / sub-features:** ARE-486.
- **What it does:** certificates persist in the learner's results archive (ARE-476) and export with it, independent of workspace membership.
- **Rules and edge cases:**
  1. Leaving a workspace keeps the learner's certificates in their personal archive.
  2. Export formats match the archive export set.
  3. The verification id stays valid after leaving unless the teacher revokes, stated in the leaving flow (ARE-478).
  4. Certificate rows include in account-level exports (BKS block).
  5. Deletion of account data deletes certificates with the stated cascade (PRV lane scope).
- **Data:** Certificate rows in archive.
- **API and events:** Exam routes; export paths.
- **UI:** Archive views.
- **Repo placement:** Results; settings.
- **Dependencies:** ARE-476, ARE-478, ARE-486, BKS-001.
- **Acceptance:**
  - [ ] Persistence after leaving (handler test).
  - [ ] Export inclusion (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
