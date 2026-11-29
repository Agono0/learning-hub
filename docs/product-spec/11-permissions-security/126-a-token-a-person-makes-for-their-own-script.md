# 11.126 A token a person makes for their own script

A person may make a token for a small script. These entries say what a token can do and how it stops.

### PRM-1258 A token is the person at a lower level

- **Parent / sub-features:** children PRM-1259, PRM-1260, PRM-1261, PRM-1265
- **What it does:** A personal token acts as its owner and never has more right than the owner has now.
- **Rules and edge cases:**
  - 1. A token has a scope of read or read and write for chosen areas.
  - 2. A token is checked against the owner's access at each call.
  - 3. A test asserts that a token loses a right when the owner loses it.
  - 4. A token cannot grant a role or invite a person.
  - 5. A token is shown once and stored as a hash.
  - 6. A person has at most ten tokens.
  - 7. The limits say that a script holding a token can do what the scope allows.
- **Data:** a token hash and scope.
- **API and events:** token created event.
- **UI:** The tokens page.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1259, PRM-1260, PRM-1261, PRM-1265
- **Acceptance:**
  - [ ] Scopes are chosen.
  - [ ] Rights are checked per call.
  - [ ] The loss test exists.
  - [ ] Tokens cannot grant roles.
  - [ ] The token is shown once.
  - [ ] The cap is ten.
  - [ ] The script limit is stated.
- **Test plan:** a scope test, a loss test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no personal token module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1259 Expiry

- **Parent / sub-features:** parent PRM-1258
- **What it does:** A token expires in 90 days by default and can be set shorter.
- **Rules and edge cases:**
  - 1. The maximum is 365 days, our number.
  - 2. An expired token returns a stable answer.
  - 3. A test asserts that an expired token fails.
  - 4. A notice goes to the owner 7 days before expiry.
  - 5. Renewal makes a new token and ends the old one.
  - 6. The limits say that a notice can be missed.
- **Data:** an expiry time.
- **API and events:** token expired event.
- **UI:** The expiry field.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258
- **Acceptance:**
  - [ ] The default is 90 days.
  - [ ] The maximum is 365.
  - [ ] The test exists.
  - [ ] A notice comes 7 days before.
  - [ ] Renewal replaces.
  - [ ] The missed limit is stated.
- **Test plan:** an expiry test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1260 Where a token may be used

- **Parent / sub-features:** parent PRM-1258
- **What it does:** A token can be limited to a network range or a named integration.
- **Rules and edge cases:**
  - 1. The range is optional.
  - 2. A call from outside the range is refused.
  - 3. A test asserts that an outside call is refused with a stated answer.
  - 4. The refusal does not say the token is valid.
  - 5. A range is shown on the token page.
  - 6. The limits say that a range can be spoofed by a shared network.
- **Data:** a range value.
- **API and events:** token refused event.
- **UI:** The range field.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258
- **Acceptance:**
  - [ ] A range is optional.
  - [ ] Outside calls are refused.
  - [ ] The test exists.
  - [ ] The refusal is blind.
  - [ ] The range is shown.
  - [ ] The spoof limit is stated.
- **Test plan:** a range test, a blind test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1261 Seeing what a token did

- **Parent / sub-features:** parent PRM-1258
- **What it does:** The owner sees a short log of calls by each token.
- **Rules and edge cases:**
  - 1. The log shows the time, the route, and the result.
  - 2. The log holds no body.
  - 3. A test asserts that no body is stored.
  - 4. The log is kept 30 days, our number.
  - 5. An unusual rate raises a notice.
  - 6. The limits say that the log shows what happened and not why.
- **Data:** a call log.
- **API and events:** token used event.
- **UI:** The token log.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258, PRM-1130
- **Acceptance:**
  - [ ] The log has three fields.
  - [ ] No body is stored.
  - [ ] The test exists.
  - [ ] The life is 30 days.
  - [ ] Unusual rates are noted.
  - [ ] The why limit is stated.
- **Test plan:** a log test, a rate test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1262 Revoking

- **Parent / sub-features:** parent PRM-1258
- **What it does:** Revoking a token ends it at once, and a leaked token can be reported by anyone who finds it.
- **Rules and edge cases:**
  - 1. Revoke takes effect within 5 seconds, our number.
  - 2. A found token can be reported through a form that names the token prefix.
  - 3. A test asserts that a revoked token fails.
  - 4. The owner is told of a report.
  - 5. A token prefix is the first 6 characters and is not enough to use.
  - 6. The limits say that a report cannot prove the finder.
- **Data:** a revoked flag.
- **API and events:** token revoked event.
- **UI:** The revoke button.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258
- **Acceptance:**
  - [ ] Revoke is within 5 seconds.
  - [ ] Reports are possible.
  - [ ] The test exists.
  - [ ] Owners are told.
  - [ ] The prefix is 6 characters.
  - [ ] The finder limit is stated.
- **Test plan:** a revoke test, a report test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1263 Tokens and vault items

- **Parent / sub-features:** parent PRM-1258
- **What it does:** A token never reads a vault item, whatever its scope.
- **Rules and edge cases:**
  - 1. Vault items are excluded from every token scope.
  - 2. A call to a vault item returns the same answer as a missing item.
  - 3. A test asserts that no token reads a vault item.
  - 4. The scope screen says so.
  - 5. A token cannot ask the person to unlock.
  - 6. The limits say that a vault item's existence is not hidden from the owner.
- **Data:** none.
- **API and events:** none.
- **UI:** The scope note.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258, ENC-560
- **Acceptance:**
  - [ ] Vault items are excluded.
  - [ ] The answer matches a missing item.
  - [ ] The test exists.
  - [ ] The screen says so.
  - [ ] Tokens cannot ask for unlock.
  - [ ] The owner limit is stated.
- **Test plan:** a vault test, an answer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1264 Rate limits for tokens

- **Parent / sub-features:** parent PRM-1258
- **What it does:** A token has a call limit that the owner can see.
- **Rules and edge cases:**
  - 1. The limit is 1,000 calls an hour, our number.
  - 2. A refused call returns a retry after.
  - 3. A test asserts that the 1,001st call is refused.
  - 4. The limit is per token and not per owner.
  - 5. A workspace can lower the limit.
  - 6. The limits say that the number is ours.
- **Data:** a counter per token.
- **API and events:** token throttled event.
- **UI:** The limit line.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258
- **Acceptance:**
  - [ ] The limit is 1,000.
  - [ ] Retry after is returned.
  - [ ] The test exists.
  - [ ] The limit is per token.
  - [ ] Workspaces can lower it.
  - [ ] The number is marked ours.
- **Test plan:** a rate test, a lower test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1265 What this cannot promise

- **Parent / sub-features:** parent PRM-1258
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A token cannot protect itself once leaked.
  - 2. A token cannot prove who holds it.
  - 3. A token cannot hide that a call happened from its owner.
  - 4. A token cannot stop a script from misusing its scope.
  - 5. A token cannot be spoof proof by range.
  - 6. A token cannot read a vault item.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/personal-tokens.ts` (new).
- **Dependencies:** PRM-1258
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
