# 11.49 Trusted domains and joining by email

A verified domain is how a workspace claims its own people. These entries set what verification proves and what it does not.

### PRM-530 Domain verification proves control, nothing more

- **Parent / sub-features:** children PRM-531 (auto join), PRM-532 (disputes), PRM-533 (records), PRM-539 (limits)
- **What it does:** A workspace can verify a domain by a DNS record or a file, and the verification proves control of that domain at that moment.
- **Rules and edge cases:**
  - 1. Verification is by a TXT record with a workspace specific value, or by a file at a stated path served over HTTPS.
  - 2. The record value is random per workspace and per attempt, so a value copied from another workspace fails.
  - 3. Verification is rechecked every 30 days, and a failed recheck suspends the domain's effects without deleting the claim.
  - 4. Verification proves control of the domain's DNS or web root, and the confirmation says so in those words rather than claiming ownership of the company.
  - 5. A subdomain is verified separately, and verifying `example.com` does not verify `mail.example.com`.
  - 6. A public suffix cannot be verified, and the check refuses a value on the public suffix list.
  - 7. A domain can be claimed by only one workspace at a time, and a second claim is refused with the existing claim's date.
- **Data:** a `workspace_domains` table with the domain, the method, the record value, the verified at time, and the next check time.
- **API and events:** claim, verify, remove; `domain.changed`.
- **UI:** The domains page with the record value and the copy action.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-050, PRM-531, PRM-533.
- **Acceptance:**
  - [ ] Both methods work.
  - [ ] The value is per workspace and per attempt.
  - [ ] Rechecks run every 30 days.
  - [ ] The wording claims control only.
  - [ ] Subdomains are separate.
  - [ ] Public suffixes are refused.
  - [ ] One claim per domain, with the date shown.
- **Test plan:** a verification fixture test per method, a suffix refusal test, a recheck test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` no domain verification module exists.
- **Arabic and RTL:** The record value is shown left to right in a copy field inside the Arabic page.

### PRM-531 Joining by verified domain

- **Parent / sub-features:** parent PRM-530
- **What it does:** A person with an address on a verified domain can join, and the default is an invitation rather than automatic membership.
- **Rules and edge cases:**
  - 1. The default for a verified domain is invite required, and automatic joining is a separate setting an owner turns on with a confirmation that names what it means.
  - 2. With automatic joining on, a person with a matching address who signs up is added to the member role and nothing more.
  - 3. The person is told which workspace they joined and how to leave, in the same notice.
  - 4. Automatic joining never applies to a domain whose verification is suspended.
  - 5. A person with an address on two verified domains of two workspaces joins neither automatically and is asked to choose.
  - 6. Automatic joining never grants an owner or admin role, and a workspace cannot configure it to.
  - 7. A workspace can require an approval step even with automatic joining on, and then the person waits as a pending member who can see nothing.
- **Data:** a per domain join mode of invite, automatic, or automatic with approval.
- **API and events:** the join path and `member.joined` with the mode.
- **UI:** The domain row with the join mode and the confirmation for automatic.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-530, PRM-050, PRM-080.
- **Acceptance:**
  - [ ] The default is invite required.
  - [ ] Automatic joining is a confirmed setting.
  - [ ] Automatic members get the member role only.
  - [ ] The notice names the workspace and how to leave.
  - [ ] Suspended verification stops automatic joining.
  - [ ] Two domains means a choice.
  - [ ] Approval mode is available and sees nothing.
- **Test plan:** a join test per mode, a two domain test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is two short Arabic sentences with the workspace name as a proper noun.

### PRM-532 When two workspaces claim one domain

- **Parent / sub-features:** parent PRM-530
- **What it does:** A disputed domain is decided by evidence the product can check, and the losing claim is suspended rather than deleted.
- **Rules and edge cases:**
  - 1. The second claim is refused while the first is verified, with the first claim's date and the contact route for a dispute.
  - 2. A dispute is opened by a workspace owner with a statement and evidence, and both workspaces' owners are told.
  - 3. The product decides on verifiable facts only: which workspace currently passes the recheck, and which claimed it first.
  - 4. A workspace that fails a recheck during a dispute loses the domain's effects immediately.
  - 5. The losing claim is suspended with a reason, and its members are not removed from that workspace.
  - 6. Neither workspace's items are touched by a dispute, because the dispute is about the domain and not about content.
  - 7. The dispute record names both workspaces, the decision, the reason, and the date, and is readable by both owners.
- **Data:** a disputes table with the domain, both workspaces, and the decision.
- **API and events:** open and decide; `domain.disputed` and `domain.decided`.
- **UI:** The dispute form and the decision view for both owners.
- **Repo placement:** `packages/core/src/permissions/domain-disputes.ts` (new).
- **Dependencies:** PRM-530, PRM-533.
- **Acceptance:**
  - [ ] A second claim is refused with the date and the route.
  - [ ] Both owners are told when a dispute opens.
  - [ ] The decision uses the two verifiable facts only.
  - [ ] A failed recheck ends the effects at once.
  - [ ] The losing claim is suspended, members kept.
  - [ ] No content is touched.
  - [ ] The record has all four fields.
- **Test plan:** a dispute fixture test per outcome, a recheck during dispute test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The decision view names both workspaces as stored and the dates in the reader's timezone.

### PRM-533 The record of a domain claim

- **Parent / sub-features:** parent PRM-530; children PRM-100
- **What it does:** Every claim, recheck, suspension, and removal is recorded, so a reviewer can see who claimed what and when.
- **Rules and edge cases:**
  - 1. Each transition writes a row with the domain, the workspace, the person, and the time.
  - 2. A recheck row carries the outcome and the method used, and no DNS response body.
  - 3. The rows are readable by workspace owners and by the operator's support with a reason.
  - 4. The export includes the domain rows with their transitions.
  - 5. Retention is the workspace period, at least 400 days.
  - 6. The row never stores the person's email address, only their account id, because the domain record is about the domain.
  - 7. A dispute decision row links to the claim rows of both workspaces, so the sequence is readable in one view.
- **Data:** domain rows in the audit table with a transition kind.
- **API and events:** the audit filter for domain kinds.
- **UI:** The audit view with a domain column.
- **Repo placement:** `packages/core/src/permissions/audit.ts` (new).
- **Dependencies:** PRM-100, PRM-530, PRM-532.
- **Acceptance:**
  - [ ] All four fields are on every row.
  - [ ] Recheck rows carry outcome and method only.
  - [ ] Owners and support with a reason can read them.
  - [ ] The export includes them.
  - [ ] Retention is at least 400 days.
  - [ ] No email address is stored.
  - [ ] A decision links both claim sequences.
- **Test plan:** a row shape test per transition, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no domain kinds.
- **Arabic and RTL:** The domain column shows the domain in Latin characters left to right.

### PRM-534 What verification does not prove

- **Parent / sub-features:** parent PRM-530
- **What it does:** The confirmation and the settings page state what a verified domain is not, so nobody treats it as a stronger claim.
- **Rules and edge cases:**
  - 1. It does not prove the workspace is authorised by the company that owns the domain, only that someone with DNS or web root control chose to verify.
  - 2. It does not give the workspace any right over people's accounts, and a person can always decline to join.
  - 3. It does not verify the people who already have addresses on the domain, only the domain itself.
  - 4. It does not prevent another workspace from using a different domain the same company owns.
  - 5. It does not expire with the company's ownership, only with the DNS control, and the recheck is the mechanism.
  - 6. It does not grant access to anyone's content, and automatic joining gives the member role only.
  - 7. The settings page lists these six in plain words, next to the claim, not in a help article.
- **Data:** none new.
- **API and events:** none.
- **UI:** The six statements on the domains page.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-530, PRM-531.
- **Acceptance:**
  - [ ] The authorisation limit is stated.
  - [ ] The no right over accounts limit is stated.
  - [ ] The people are not verified.
  - [ ] Other domains are named as separate.
  - [ ] The recheck is named as the expiry mechanism.
  - [ ] No content access is granted.
  - [ ] The six sit next to the claim.
- **Test plan:** a copy review of the six statements, a page render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each statement is its own Arabic sentence so the list survives translation.

### PRM-535 Domains and a person who leaves

- **Parent / sub-features:** parent PRM-531; children PRM-130
- **What it does:** Leaving a workspace is the person's decision even on a verified domain, and the product never blocks it.
- **Rules and edge cases:**
  - 1. A person can leave a workspace they joined automatically, in one action, and the notice says how.
  - 2. Leaving does not delete their account or their content, and content stays attributed to a former member.
  - 3. The workspace cannot mark a person as cannot leave, and no setting exists for it.
  - 4. A person who leaves can be re-added only by an invitation, not by automatic joining, unless they delete their account and return.
  - 5. The last owner of a workspace cannot leave without transferring, which is the same rule as any workspace (PRM-130).
  - 6. A workspace whose domain is suspended keeps its existing members and gains none.
  - 7. A person who leaves and later rejoins automatically gets a fresh membership with no history from before, unless items were shared again.
- **Data:** a joined by mode on the membership row.
- **API and events:** the leave endpoint and `member.left`.
- **UI:** The leave action with the notice.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-531, PRM-130.
- **Acceptance:**
  - [ ] Leaving is one action.
  - [ ] Content stays attributed.
  - [ ] No cannot leave setting exists.
  - [ ] Re-adding needs an invitation.
  - [ ] The last owner rule applies.
  - [ ] A suspended domain adds nobody.
  - [ ] A later rejoin starts fresh.
- **Test plan:** a leave test, a rejoin test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The leave notice is one Arabic sentence with the action as a button.

### PRM-536 Domains and email address changes

- **Parent / sub-features:** parent PRM-531
- **What it does:** Changing an address to one on a verified domain is checked like any other change, and automatic joining does not bypass the confirmation.
- **Rules and edge cases:**
  - 1. An address change requires confirming the new address, whether or not it is on a verified domain.
  - 2. Automatic joining happens only after the address is confirmed, never before.
  - 3. A person who changes to an address on a verified domain with automatic joining is added at confirmation and told in the same notice.
  - 4. A person who changes away from a domain keeps their membership, because membership is not tied to the address.
  - 5. An address change never moves a person between workspaces automatically, and joining a second workspace is a separate notice.
  - 6. The old address is notified of the change, so a person whose account was taken over notices.
  - 7. A change to an address on a domain with approval mode puts the person in the pending state, where they can see nothing.
- **Data:** a confirmed at time on the address.
- **API and events:** the address change flow and the join event.
- **UI:** The change flow with the notice.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-531, PRM-350.
- **Acceptance:**
  - [ ] Confirmation is always required.
  - [ ] Joining happens after confirmation only.
  - [ ] The notice names the workspace.
  - [ ] Leaving the domain keeps membership.
  - [ ] No automatic move between workspaces.
  - [ ] The old address is notified.
  - [ ] Approval mode leads to a pending state.
- **Test plan:** a change flow test per case, an old address notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is one Arabic sentence and the address stays left to right.

### PRM-537 Removing a domain claim

- **Parent / sub-features:** parent PRM-530
- **What it does:** Removing a claim stops automatic joining at once and leaves every membership in place.
- **Rules and edge cases:**
  - 1. Removal takes effect at once for joining, and a person mid sign up is told the workspace no longer accepts automatic joining.
  - 2. Every existing member stays, including those who joined automatically, and the removal notice says so.
  - 3. The record of the claim stays for the retention period, with a removed at time.
  - 4. A removed domain can be claimed again after 24 hours, which prevents a claim and removal loop from being used to probe.
  - 5. Removal by an owner needs no second person, because it reduces access rather than granting it.
  - 6. A domain removed during a dispute ends the dispute with a removed outcome, and both owners are told.
  - 7. The removal never changes anyone's role or access to any item.
- **Data:** a removed at time on the claim row.
- **API and events:** `domain.changed` with a removed status.
- **UI:** The remove action with the notice preview.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-530, PRM-531, PRM-532.
- **Acceptance:**
  - [ ] Joining stops at once.
  - [ ] Members stay and the notice says so.
  - [ ] The claim record stays with a removed time.
  - [ ] The 24 hour re-claim delay exists.
  - [ ] No second person is needed.
  - [ ] A dispute ends with a removed outcome.
  - [ ] No role or item access changes.
- **Test plan:** a removal test, a re-claim delay test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice preview is Arabic and names the domain in Latin characters.

### PRM-538 Domains and the evidence pack

- **Parent / sub-features:** parent PRM-530; children PRM-490
- **What it does:** A workspace's verified domains appear in its evidence pack, with the verification method and the last check, because a buyer asks how people get in.
- **Rules and edge cases:**
  - 1. The pack lists each verified domain with the method and the last recheck date.
  - 2. It states the join mode per domain, so a buyer can see whether joining is automatic.
  - 3. It never lists the people with addresses on the domain, only the domain and the counts of members by join mode.
  - 4. A suspended claim appears with its suspension reason.
  - 5. The pack does not include the DNS record value, because that is a live secret for control.
  - 6. The section is generated at pack time, so a change since the last pack shows.
  - 7. A workspace with no verified domain says so plainly rather than omitting the section.
- **Data:** the domain rows read at pack time.
- **API and events:** part of the evidence export.
- **UI:** The domain section of the pack.
- **Repo placement:** `packages/core/src/security/evidence.ts` (new).
- **Dependencies:** PRM-490, PRM-530, PRM-531.
- **Acceptance:**
  - [ ] Each domain shows method and last check.
  - [ ] The join mode is stated.
  - [ ] No people are listed, only counts.
  - [ ] A suspended claim shows the reason.
  - [ ] The record value is excluded.
  - [ ] The section is generated at pack time.
  - [ ] No domain is stated plainly.
- **Test plan:** a generator test per case, a secret exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Domains stay in Latin characters inside the English document.

### PRM-539 What domain claims cannot promise

- **Parent / sub-features:** parent PRM-530
- **What it does:** The limits are stated, because a verified domain looks like a stronger claim than it is.
- **Rules and edge cases:**
  - 1. A claim cannot stop a person with a company address from using their own account elsewhere, and it does not try.
  - 2. A claim cannot remove a person from the workspace, which is a separate decision with its own record.
  - 3. A claim cannot stop someone with DNS control from verifying the same domain for another workspace later, once the claim is removed.
  - 4. A claim cannot prove that the workspace is operated by the company, only that control was demonstrated.
  - 5. A claim cannot enforce a policy on people's devices or on how they use their accounts.
  - 6. A claim cannot be verified by an email sent to an address on the domain, because that proves an address and not the domain.
  - 7. Nothing here weakens a permission check, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text on the domains page.
- **Repo placement:** `packages/core/src/permissions/domains.ts` (new).
- **Dependencies:** PRM-530, PRM-534, PRM-537.
- **Acceptance:**
  - [ ] The elsewhere account limit is stated.
  - [ ] The removal limit is stated.
  - [ ] The later re-claim limit is stated.
  - [ ] The operation limit is stated.
  - [ ] The device policy limit is stated.
  - [ ] The email verification refusal is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a domains page render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
