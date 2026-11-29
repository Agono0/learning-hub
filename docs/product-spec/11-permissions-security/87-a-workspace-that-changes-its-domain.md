# 11.87 A workspace that changes its domain

A workspace's domain decides who counts as inside. These entries say what a change does to warnings, invites, and guests.

### PRM-910 A domain is verified before it counts

- **Parent / sub-features:** children PRM-911 (warnings), PRM-916 (removal), PRM-919 (limits)
- **What it does:** A domain counts as inside only after a verification record exists, and an unverified domain changes nothing.
- **Rules and edge cases:**
  - 1. The workspace keeps a list of domains with a verified flag and the time of verification.
  - 2. Verification is a DNS record or a file at a stated path, and the record is checked on demand.
  - 3. An unverified domain is stored but does not affect the outside warning or invites.
  - 4. A test asserts that an unverified domain leaves the outside warning in place.
  - 5. The verification is recorded with the actor and the time, and a recheck that fails clears the flag.
  - 6. The workspace can keep at most ten domains, and each needs its own verification.
  - 7. The limits say that a verified domain can be lost by a later DNS change, and the product only learns on a recheck.
- **Data:** the domain rows with flags.
- **API and events:** the domain verified event.
- **UI:** The domain list with states.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-911.
- **Acceptance:**
  - [ ] Domains carry a verified flag and time.
  - [ ] Two verification routes exist.
  - [ ] An unverified domain changes nothing.
  - [ ] The warning test exists.
  - [ ] A failed recheck clears the flag.
  - [ ] The list caps at ten.
  - [ ] The lost domain limit is stated.
- **Test plan:** a verification test, a warning test, a recheck test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no domain record.
- **Arabic and RTL:** The list is Arabic and domains stay Latin.

### PRM-911 What a verified domain changes

- **Parent / sub-features:** parent PRM-910
- **What it does:** A verified domain removes the outside warning for its addresses and lets an invite skip the outside approval, and it does nothing else.
- **Rules and edge cases:**
  - 1. An address on a verified domain does not trigger the outside warning (PRM-742).
  - 2. An invite to a verified domain address needs no admin approval, since the domain is the approval.
  - 3. A verified domain does not grant access to anything by itself, and a person still needs a share or a membership.
  - 4. A test asserts that a verified domain address needs no outside confirmation.
  - 5. The domain does not change the guest rules, so an address on the domain can still be invited as a guest (PRM-800).
  - 6. The change applies at the next request and not retroactively, so an open warning stays until the person acts.
  - 7. The limits say that a domain is a claim about an address and not about a person, and the help says so.
- **Data:** none new.
- **API and events:** none.
- **UI:** The warning change in the share screen.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-742, PRM-800.
- **Acceptance:**
  - [ ] The outside warning is skipped.
  - [ ] Invites need no approval.
  - [ ] No access comes from the domain.
  - [ ] The no confirmation test exists.
  - [ ] Guest rules are unchanged.
  - [ ] The change is not retroactive.
  - [ ] The claim limit is stated.
- **Test plan:** a warning test, an invite test, a guest test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen is Arabic.

### PRM-912 Removing a domain

- **Parent / sub-features:** parent PRM-910
- **What it does:** Removing a domain restores the outside warning at once and does not remove the people who joined through it.
- **Rules and edge cases:**
  - 1. The removal is recorded with the actor and the time, and it is available to an admin.
  - 2. Addresses on the removed domain trigger the outside warning again on the next share.
  - 3. Members who joined while the domain was verified stay members, since a membership is a separate record.
  - 4. A test asserts that a removed domain restores the warning and keeps members.
  - 5. Pending invites to the domain are not cancelled, and each needs approval at acceptance (PRM-852 has the archived case).
  - 6. The removal does not change any existing share, so a share to an address on that domain keeps working.
  - 7. The limits say that a removal cannot undo the trust people placed while the domain was verified, and the help says so.
- **Data:** the removal record.
- **API and events:** the domain removed event.
- **UI:** The removal confirmation.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-911, PRM-020.
- **Acceptance:**
  - [ ] The removal is recorded.
  - [ ] The warning returns.
  - [ ] Members stay.
  - [ ] The warning test exists.
  - [ ] Pending invites need approval.
  - [ ] Existing shares keep working.
  - [ ] The past trust limit is stated.
- **Test plan:** a removal test, a member test, an invite test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic.

### PRM-913 A domain that belongs to another workspace

- **Parent / sub-features:** parent PRM-910
- **What it does:** A domain verified by one workspace can be verified by another, and each verification is its own record, so neither can claim the other's people.
- **Rules and edge cases:**
  - 1. Verification is per workspace, and two workspaces can verify the same domain independently.
  - 2. A verified domain in one workspace gives no access in another.
  - 3. The domain list shows no other workspace's name, since that would leak a relationship.
  - 4. A test asserts that a domain verified elsewhere has no effect here.
  - 5. A person with addresses on the domain in two workspaces keeps two member rows (PRM-820).
  - 6. The verification record is kept per workspace and is not shared between them.
  - 7. The limits say that a large public domain can be verified by many workspaces, and the verification proves control of DNS and not of people.
- **Data:** the per workspace verification.
- **API and events:** none.
- **UI:** The domain list.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-820, PRM-911.
- **Acceptance:**
  - [ ] Verification is per workspace.
  - [ ] No cross workspace access.
  - [ ] No other workspace is named.
  - [ ] The independence test exists.
  - [ ] Two member rows are kept.
  - [ ] Records are not shared.
  - [ ] The DNS limit is stated.
- **Test plan:** an independence test, a list test, a member test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-914 A domain change and existing guests

- **Parent / sub-features:** parent PRM-910; children PRM-800
- **What it does:** Guests invited from a newly verified domain keep their guest kind, and the product offers to convert them rather than converting silently.
- **Rules and edge cases:**
  - 1. The guest list marks guests whose address is on a verified domain, with a count.
  - 2. An admin can convert them to members in one action, with a typed count above ten.
  - 3. A conversion gives a role the admin chooses and keeps the shares, per the guest conversion rule (PRM-804).
  - 4. A test asserts that a guest on a verified domain stays a guest without an action.
  - 5. The conversion is recorded per person, and each person gets one notice.
  - 6. The product does not convert on its own, since a domain is not a decision about a person.
  - 7. The limits say that a conversion changes what a person can do, and the notice is the only warning they get.
- **Data:** the count on the guest list.
- **API and events:** the guest converted event.
- **UI:** The marked guests and the convert action.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-800, PRM-804.
- **Acceptance:**
  - [ ] Guests are marked with a count.
  - [ ] A bulk convert exists with a typed count above ten.
  - [ ] Shares are kept on conversion.
  - [ ] The stays guest test exists.
  - [ ] Per person records and notices.
  - [ ] No automatic conversion.
  - [ ] The notice limit is stated.
- **Test plan:** a mark test, a conversion test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action label is Arabic.

### PRM-915 A domain that a person types by hand

- **Parent / sub-features:** parent PRM-910
- **What it does:** A typed address is matched against verified domains by its exact domain part, and a lookalike domain is treated as outside.
- **Rules and edge cases:**
  - 1. The match uses the domain part exactly, with no prefix or suffix matching.
  - 2. A subdomain of a verified domain counts as outside unless it is verified itself, and the warning says which domain would need verifying.
  - 3. A lookalike domain, such as one with a doubled letter, is outside and gets the warning.
  - 4. A test asserts that a subdomain is outside when only its parent is verified.
  - 5. The warning names the typed domain and the verified ones, so the difference is visible.
  - 6. The product does not suggest a correction, since a suggestion could push a person toward the wrong address.
  - 7. The limits say that the product cannot detect every lookalike, and the exact match is the rule.
- **Data:** none.
- **API and events:** none.
- **UI:** The warning naming both domains.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-742, PRM-911.
- **Acceptance:**
  - [ ] The match is exact on the domain part.
  - [ ] Subdomains are outside by default.
  - [ ] Lookalikes are outside.
  - [ ] The subdomain test exists.
  - [ ] Both domains are named in the warning.
  - [ ] No correction is suggested.
  - [ ] The lookalike limit is stated.
- **Test plan:** a match test, a subdomain test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic and domains stay Latin.

### PRM-916 A domain that is verified and then lost

- **Parent / sub-features:** parent PRM-910
- **What it does:** A recheck that fails clears the flag and tells the admins once, and the outside warning returns.
- **Rules and edge cases:**
  - 1. The recheck runs daily for each verified domain and on demand.
  - 2. A failed recheck clears the flag and records the failure with the time.
  - 3. The admins get one line naming the domain and the failed check.
  - 4. A test asserts that a failed recheck restores the outside warning.
  - 5. A domain that passes again is re-verified by the same check, and the flag returns without an admin action.
  - 6. Three failures in a week show a count in the workspace report, which points at a DNS problem.
  - 7. The limits say that a domain can be lost for a day before the recheck notices, and the product does not check more often.
- **Data:** the recheck records.
- **API and events:** the domain check failed event.
- **UI:** The one line to admins.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-911, PRM-912.
- **Acceptance:**
  - [ ] Daily and on demand rechecks exist.
  - [ ] A failure clears the flag.
  - [ ] One line goes to admins.
  - [ ] The warning test exists.
  - [ ] A pass restores the flag.
  - [ ] Three failures show a count.
  - [ ] The one day limit is stated.
- **Test plan:** a recheck test, a notice test, a recovery test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic and the domain stays Latin.

### PRM-917 A domain change and a public link

- **Parent / sub-features:** parent PRM-910
- **What it does:** A domain change does not affect a public link, since a link has no address, and the link screen says so.
- **Rules and edge cases:**
  - 1. The link settings carry one line saying a link is not limited by domain.
  - 2. Verifying a domain does not narrow any existing link.
  - 3. Removing a domain does not widen any link.
  - 4. A test asserts that a link works for a reader on any domain.
  - 5. An address limited link is a different feature and needs its own share (PRM-768).
  - 6. The link list does not show a domain column, since a link has none.
  - 7. The limits say that a person may think a domain protects a link, and the line is the only correction.
- **Data:** none.
- **API and events:** none.
- **UI:** The line on link settings.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-029, PRM-768.
- **Acceptance:**
  - [ ] The line appears on link settings.
  - [ ] Verification does not narrow links.
  - [ ] Removal does not widen links.
  - [ ] The any domain test exists.
  - [ ] An address bound link is separate.
  - [ ] No domain column exists.
  - [ ] The misunderstanding limit is stated.
- **Test plan:** a link test, a settings test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-918 A domain that many addresses share

- **Parent / sub-features:** parent PRM-910
- **What it does:** A verified public domain is allowed and carries a warning, since verifying a shared domain does not make its addresses colleagues.
- **Rules and edge cases:**
  - 1. The verification screen shows one line when the domain is a known public mail provider.
  - 2. The line says that a public domain does not identify colleagues, and the admin can continue.
  - 3. The list of public providers is part of the build and is not user editable.
  - 4. A test asserts that a public provider domain shows the line.
  - 5. The warning does not block, since some organizations use a public provider.
  - 6. The domain list marks a public provider domain with a short label.
  - 7. The limits say that the list can miss a provider, and the warning is a help and not a rule.
- **Data:** none.
- **API and events:** none.
- **UI:** The one line and the label.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-911, PRM-915.
- **Acceptance:**
  - [ ] The line appears for a known provider.
  - [ ] It states the limitation.
  - [ ] The list is in the build.
  - [ ] The line test exists.
  - [ ] It does not block.
  - [ ] The label appears in the list.
  - [ ] The list gap limit is stated.
- **Test plan:** a provider test, a label test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-919 What a domain cannot promise

- **Parent / sub-features:** parent PRM-910
- **What it does:** The limits are stated, because a verified domain sounds like a trust boundary.
- **Rules and edge cases:**
  - 1. It cannot prove that an address belongs to a person, since an address can be shared or forwarded.
  - 2. It cannot grant access by itself, and a share or membership is still needed.
  - 3. It cannot cover a subdomain without its own verification.
  - 4. It cannot narrow a public link, which has no address.
  - 5. It cannot detect every lookalike domain.
  - 6. It cannot keep trust given while it was verified from being misplaced, and removal does not undo it.
  - 7. Nothing here weakens a permission check, and a conflict between a broader domain trust and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the domain help.
- **Repo placement:** `packages/core/src/permissions/domain.ts` (new).
- **Dependencies:** PRM-910, PRM-915, PRM-917.
- **Acceptance:**
  - [ ] The address limit is stated.
  - [ ] The access limit is stated.
  - [ ] The subdomain limit is stated.
  - [ ] The link limit is stated.
  - [ ] The lookalike limit is stated.
  - [ ] The past trust limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
