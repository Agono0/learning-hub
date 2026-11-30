# 11.99 An audience that needs approval

Some items should not be shared on one person's word. These entries say how an approval step works.

### PRM-1030 An approval is a second person's yes

- **Parent / sub-features:** children PRM-1031 (rule), PRM-1036 (record), PRM-1039 (limits)
- **What it does:** A workspace can require an approval before an item can be shared with someone new, and the sharer's action waits until a second person agrees.
- **Rules and edge cases:**
  - 1. The setting is per workspace and off by default, and the workspace's owner turns it on.
  - 2. With it on, a share of an item to a person without access creates a pending request instead of a grant.
  - 3. The approver is a person with the member management grant and not the sharer, since an approval by the sharer is not a second opinion.
  - 4. A test asserts that a share with the setting on creates no grant.
  - 5. The pending request names the item, the person, the role, and the reason the sharer gives.
  - 6. A share to a person who already has access is not an approval case, since nothing new is granted.
  - 7. The limits say that an approval slows a share and cannot judge it, and the record is what a review later reads.
- **Data:** the approval rule per workspace.
- **API and events:** the share approval requested event.
- **UI:** The pending state on the item.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1031.
- **Acceptance:**
  - [ ] The setting is per workspace and off by default.
  - [ ] A share creates a request.
  - [ ] The approver is not the sharer.
  - [ ] The no grant test exists.
  - [ ] The request names four facts.
  - [ ] Existing access is exempt.
  - [ ] The slows and cannot judge limit is stated.
- **Test plan:** a request test, an approver test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no approval model.
- **Arabic and RTL:** The pending state is Arabic.

### PRM-1031 Which shares need approval

- **Parent / sub-features:** parent PRM-1030
- **What it does:** The rule covers new people and raised roles, and it does not cover a removal or a share inside the item's own audience.
- **Rules and edge cases:**
  - 1. A new person and a raised role both need approval, since both widen the audience.
  - 2. A removal and a lowered role do not, since a removal narrows it.
  - 3. A test asserts that a removal needs no approval.
  - 4. A folder share is one request for the folder, and the approver sees the folder's item count.
  - 5. A share to a guest needs approval, since a guest is a new audience (PRM-800).
  - 6. A link share needs approval when the workspace offers links at all (ENC-560).
  - 7. The limits say that the rule covers shares and not reads, and a person with access can still read.
- **Data:** none new.
- **API and events:** none.
- **UI:** The rule screen.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-800, ENC-560.
- **Acceptance:**
  - [ ] New people and raised roles are covered.
  - [ ] Removals are not.
  - [ ] The removal test exists.
  - [ ] A folder share is one request.
  - [ ] Guests are covered.
  - [ ] Links are covered.
  - [ ] The reads exempt limit is stated.
- **Test plan:** a rule test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen is Arabic.

### PRM-1032 A request that nobody answers

- **Parent / sub-features:** parent PRM-1030
- **What it does:** A pending request expires after three days, which is our number, and the sharer is told once.
- **Rules and edge cases:**
  - 1. The request expires after three days, and the item shows no grant.
  - 2. The sharer gets one line at the end and can send the request again with one action.
  - 3. A test asserts that a request expires at three days.
  - 4. The approver gets one reminder at two days, per the nudge rule (PRM-751).
  - 5. An expired request is recorded with its outcome, so a later review sees it.
  - 6. The person who was to receive the share gets nothing, since no grant was made.
  - 7. The limits say that an unapproved share is a share that did not happen, and the expiry is how the product says so.
- **Data:** the expiry time.
- **API and events:** the share approval expired event.
- **UI:** The end line.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-751, PRM-1036.
- **Acceptance:**
  - [ ] Three days is stated.
  - [ ] One line goes to the sharer.
  - [ ] The expiry test exists.
  - [ ] One reminder at two days.
  - [ ] The outcome is recorded.
  - [ ] The recipient gets nothing.
  - [ ] The did not happen limit is stated.
- **Test plan:** an expiry test, a reminder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1033 An approver who declines

- **Parent / sub-features:** parent PRM-1030
- **What it does:** A decline needs a line, and the sharer reads it and can ask another approver once.
- **Rules and edge cases:**
  - 1. A decline needs a line of text and the line is shown to the sharer.
  - 2. The sharer can send the request to one other approver, and the product does not let a person ask every approver in turn.
  - 3. A test asserts that a second decline ends the request.
  - 4. The declined request is recorded with both lines.
  - 5. A decline is per request and does not block a later request for the same item and person, which needs a new reason.
  - 6. The person who was to receive the share is not told about a decline.
  - 7. The limits say that a decline is a decision about a share and not a judgement about a person, and the record holds the line.
- **Data:** the decline lines.
- **API and events:** the share approval declined event.
- **UI:** The line and the second approver action.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-1032, PRM-460.
- **Acceptance:**
  - [ ] A line is required.
  - [ ] One other approver is allowed.
  - [ ] The second decline test exists.
  - [ ] Both lines are recorded.
  - [ ] A later request is possible.
  - [ ] The recipient is not told.
  - [ ] The decision scope limit is stated.
- **Test plan:** a decline test, a second approver test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1034 An approval by someone who cannot read the item

- **Parent / sub-features:** parent PRM-1030
- **What it does:** An approver needs the item's manage grant, so the product does not create an approver who is judging an item they cannot see.
- **Rules and edge cases:**
  - 1. The approver list is people with the item's manage grant and the member management grant.
  - 2. Where no one else holds both, the request goes to the owner, who holds both by definition (PRM-1005).
  - 3. A test asserts that an approver without the item's manage grant is not offered.
  - 4. The approver sees the item's name, its audience, and the reason, and no content beyond what their grants allow.
  - 5. A person who holds both grants on the item and is not the sharer is a valid approver.
  - 6. The request screen says which grants made a person an approver, so the sharer understands the delay.
  - 7. The limits say that an approval needs a reader, and a workspace with one admin has a bottleneck.
- **Data:** none new.
- **API and events:** none.
- **UI:** The approver list.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-1005, PRM-410.
- **Acceptance:**
  - [ ] Two grants are needed.
  - [ ] The owner is the fallback.
  - [ ] The grant test exists.
  - [ ] The approver sees the allowed fields.
  - [ ] A dual holder is valid.
  - [ ] The reasons are shown.
  - [ ] The bottleneck limit is stated.
- **Test plan:** an approver test, a fallback test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1035 An approval during an incident

- **Parent / sub-features:** parent PRM-1030
- **What it does:** The owner can turn the rule off for a stated period, and the product records the off period and the shares made in it.
- **Rules and edge cases:**
  - 1. The owner can suspend the rule for one hour or one day, per the elevation periods (PRM-1020).
  - 2. The suspension is recorded with the owner's reason and its end.
  - 3. A test asserts that a share needs no approval while the rule is suspended.
  - 4. Every share made during the suspension is recorded with the suspension as its approval, so the record does not pretend a person approved.
  - 5. The rule returns on its own at the end, with no second action.
  - 6. The workspace's admins see one line when the rule is suspended, since it changes how shares work.
  - 7. The limits say that a suspension is an owner's decision to accept the risk, and the record is what a review reads.
- **Data:** the suspension record.
- **API and events:** the approval rule suspended event.
- **UI:** The suspension action.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-1020, PRM-1005.
- **Acceptance:**
  - [ ] Two periods are offered.
  - [ ] The reason and end are recorded.
  - [ ] The suspension test exists.
  - [ ] Shares are marked as unapproved.
  - [ ] The rule returns on its own.
  - [ ] Admins get one line.
  - [ ] The risk limit is stated.
- **Test plan:** a suspension test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-1036 The record of an approval

- **Parent / sub-features:** parent PRM-1030
- **What it does:** The record keeps the request, the approver, the decision line, and the time, and every admin can read it.
- **Rules and edge cases:**
  - 1. The record has the sharer, the recipient, the role, the reason, the approver, the decision, and the time.
  - 2. Every admin reads the record, and the sharer reads their own requests.
  - 3. A test asserts that a decision records the approver's id.
  - 4. The audit log gets one line for the request and one for the decision (PRM-460).
  - 5. The record is kept for one year, so a pattern of shares can be reviewed.
  - 6. The record is removed with the item, and the audit lines stay.
  - 7. The limits say that the record is the value of the whole rule, since an approval without a record is a delay with no trace.
- **Data:** the approval record.
- **API and events:** none.
- **UI:** The admin view.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-460, PRM-1033.
- **Acceptance:**
  - [ ] Seven facts are recorded.
  - [ ] Two audiences can read it.
  - [ ] The approver id test exists.
  - [ ] Two audit lines appear.
  - [ ] One year is stated.
  - [ ] Removal follows the item.
  - [ ] The record value limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1037 An approval rule for one folder

- **Parent / sub-features:** parent PRM-1030; children PRM-050
- **What it does:** The owner can apply the rule to one folder and its items, and the rule is checked on the item's folder at the time of the share.
- **Rules and edge cases:**
  - 1. The rule is set per folder and inherited by its items.
  - 2. An item moved into the folder takes the rule, and an item moved out loses it (PRM-980).
  - 3. A test asserts that a move changes which rule applies.
  - 4. The folder's rule is shown on the item's share screen, so a sharer is not surprised by a pending state.
  - 5. The unfiled area can carry the rule, per the unfiled rule (PRM-987).
  - 6. The workspace rule and a folder rule can both apply, and the stricter one wins.
  - 7. The limits say that a folder rule follows the item and not the person, and a move is the only way an item changes rule.
- **Data:** the rule per folder.
- **API and events:** none.
- **UI:** The rule on the folder.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-050, PRM-980.
- **Acceptance:**
  - [ ] The rule is per folder.
  - [ ] Items inherit it.
  - [ ] The move test exists.
  - [ ] The rule is shown on the share screen.
  - [ ] The unfiled area can carry it.
  - [ ] The stricter rule wins.
  - [ ] The follows the item limit is stated.
- **Test plan:** a folder rule test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The rule is Arabic.

### PRM-1038 An approval request that the sharer withdraws

- **Parent / sub-features:** parent PRM-1030
- **What it does:** The sharer can withdraw a pending request, and the approver sees it as withdrawn rather than declined.
- **Rules and edge cases:**
  - 1. The withdraw is one action and needs no reason.
  - 2. The approver's list removes the request and shows it as withdrawn for a day.
  - 3. A test asserts that a withdrawn request creates no grant.
  - 4. The record keeps the request and its withdrawal.
  - 5. A withdrawal does not count against the sharer, since a changed mind is normal.
  - 6. A withdraw after a decision has no effect, since the grant or the decline already applied.
  - 7. The limits say that a withdrawal is the sharer's own action and does not need the approver's agreement.
- **Data:** the withdrawal time.
- **API and events:** the share approval withdrawn event.
- **UI:** The withdraw action.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-1036, PRM-1032.
- **Acceptance:**
  - [ ] No reason is needed.
  - [ ] The approver sees it withdrawn.
  - [ ] The no grant test exists.
  - [ ] The record keeps it.
  - [ ] It counts against no one.
  - [ ] A late withdraw has no effect.
  - [ ] The own action limit is stated.
- **Test plan:** a withdraw test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-1039 What an approval rule cannot promise

- **Parent / sub-features:** parent PRM-1030
- **What it does:** The limits are stated, because a second yes feels like a check on judgement.
- **Rules and edge cases:**
  - 1. It cannot judge whether a share is wise, and the approver's line is the only judgement.
  - 2. It cannot stop a person who holds both grants from approving their own share, since the rule excludes the sharer and not a person in two roles.
  - 3. It cannot cover a read by a person who already has access.
  - 4. It cannot survive an owner's suspension of the rule, and the suspension is recorded.
  - 5. It cannot make a recipient aware of the delay, since the recipient is not told until a grant exists.
  - 6. It cannot keep a workspace with one admin from waiting on that admin or the owner.
  - 7. Nothing here weakens a permission check, and a conflict between a quick share and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the approval help.
- **Repo placement:** `packages/core/src/permissions/approval.ts` (new).
- **Dependencies:** PRM-1030, PRM-1034, PRM-1035.
- **Acceptance:**
  - [ ] The judgement limit is stated.
  - [ ] The two roles limit is stated.
  - [ ] The reads limit is stated.
  - [ ] The suspension limit is stated.
  - [ ] The recipient limit is stated.
  - [ ] The bottleneck limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
