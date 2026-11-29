# 15.102 Deleting your own account

Header: repo read at branch head `055e9725` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the self-serve act of deleting one's own account from the workspace side: what must be settled first, what happens to workspaces, and what the record keeps. Member data requests are `17-member-data-requests.md` (DGL-001); ownership transfer is ADX-004; workspace deletion is ADX-006; suspension is `19-suspension-and-legal-hold.md`. The sign-in and identity mechanics themselves are the platform's, and this file does not re-own them.

Read in the tree before writing:

- `04-admin-and-workspace-controls.md` (ADX-004, ADX-006) for the transfer and deletion rules this composes

### ACD-001 An account with obligations cannot vanish: transfer, cancel or close first, then delete

- **Parent / sub-features:** ADX-004. Children ACD-001.1 (the checklist), ACD-001.2 (the act).
- **What it does:** Deleting an account runs a stated checklist first: every owned workspace is transferred or scheduled for deletion, every subscription is cancelled, and then the account goes, with a final confirmation naming what will happen.
- **Rules and edge cases:**
  - 1. The checklist lists each owned workspace with its choice made: transferred (ADX-004) or scheduled for deletion (ADX-006). A sole owner who skips this cannot delete, and the screen names the blocking workspaces, because an orphaned workspace is a trap for its members.
  - 2. An active paid subscription must be cancelled first (CNL-001's family); the final invoice and any credit balance (CRB-001) follow the billing rules, and the checklist links to each.
  - 3. Membership in other people's workspaces ends at deletion: the member rows are removed, the join source recorded, and those workspaces' owners see an ordinary member departure (55's family), never the reason.
  - 4. The final confirmation states in plain lines: workspaces transferred or closing, membership ended everywhere, billing closed, personal data erased per the data-request rules (DGL-001), and what the law requires us to keep (BRR-001's billing records).
  - 5. After confirmation the account enters the same grace discipline as workspace deletion: a short stated window where signing back in cancels the deletion, because the act is irreversible and people click fast. `[unverified]` the window's length; it is one policy constant.
  - 6. During the grace window the account's memberships show the member as departed to owners, and restoring the account restores the person, not the departed memberships, which follow the invitation rules to rejoin.
  - 7. Content the person authored in shared workspaces stays, attributed to a departed-member marker, per the workspace's ownership of its own history; their private pages follow the data-request rules.
  - 8. Sessions and devices end at confirmation (26's family), and personal access tokens are revoked (PAT-001's removal rule), not left for the grace window's edge cases.
  - 9. The deletion is audited on our side with what was settled, and the audit outlives the account per the audit retention rules (RET-001's family and BRR-001 where billing is concerned).
  - 10. An account under a legal hold or open dispute cannot delete until the hold clears (RET-005's family), and the screen says that without detailing the hold.
- **Data:** the account row gains deletion state and grace-until (`new` columns, migration placeholder 090); removals follow the membership and token rules cited.
- **API and events:** the deletion request and cancel routes (`new`); events for audit (PRM-040), never carrying content.
- **UI:** the checklist screen, the final confirmation, the grace-window sign-in notice.
- **Repo placement:** the orchestration next to the account routes (`new` module); the checklist composes the workspace, billing and membership surfaces.
- **Dependencies:** ADX-004, ADX-006, CNL-001's family, CRB-001, DGL-001, BRR-001, RET-001, RET-005's family, PAT-001, 26's sessions family, PRM-040.
- **Acceptance:**
  - [ ] No deletion while an owned workspace is unsettled or a subscription is live.
  - [ ] The grace window cancels on sign-in and never restores memberships.
  - [ ] Tokens and sessions end at confirmation; audit records the settlement.
- **Test plan:** a blocked-deletion test; a grace-cancel test; a token-revocation test; a legal-hold refusal test.
- **Sources:** our design; ADX-004 rule 5 already assumes this act exists.
- **Baseline:** [ ] verify the account row's location and the sign-in path where the grace notice lives.
- **Arabic and RTL:** the checklist and confirmation are fully localized, with workspace names in their own scripts.

### ACD-002 What is kept after deletion is a stated minimum, and everything else goes

- **Parent / sub-features:** ACD-001.
- **What it does:** The deletion's data statement says exactly what remains: billing records for their legal period, the audit line, and the departed-member marker, and nothing else identifies the person.
- **Rules and edge cases:**
  - 1. The kept set is the one in ACD-001 rule 4, each item with its reason and its retention source, listed on the confirmation screen, because "we delete everything" is false and "we keep some things" without the list is evasive.
  - 2. The departed-member marker is a generic label with no name, handle or avatar, because a pseudonymous tombstone that still identifies is not deletion.
  - 3. The email address is freed for reuse after the grace window, and the screen says so, because holding it forever is a quiet kind of keeping.
  - 4. A later data-request search (DGL-001) for the deleted account returns the kept set only, which is how the promise in rule 1 is checked.
- **Data:** none new beyond ACD-001.
- **API and events:** none.
- **UI:** the kept-set list on the confirmation.
- **Repo placement:** the erasure routine next to the data-request machinery (`new` module).
- **Dependencies:** ACD-001; DGL-001; BRR-001; PRM-040.
- **Acceptance:**
  - [ ] The kept set is listed, minimal and reasoned.
  - [ ] The marker carries no identifying data.
- **Test plan:** a kept-set enumeration test; a marker-content test; an email-release test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the kept-set list is a fully localized statement.
