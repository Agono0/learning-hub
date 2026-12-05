# 11.22 Access reviews

**Status:** reachable - `packages/core/src/review.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

Someone has to look at who has access, on a schedule, and write down what they decided. These entries define that cycle so it produces evidence rather than a meeting.

### PRM-260 The review cycle

- **Parent / sub-features:** children PRM-261 (scope), PRM-264 (decisions), PRM-268 (evidence)
- **What it does:** A workspace runs an access review on a schedule, and each cycle is one record with a start, a due date and a close.
- **Rules and edge cases:**
  - 1. The default cadence is quarterly (`proposal`) and an organization can set it to monthly or twice a year.
  - 2. A cycle opens on the first day of the period and is due 14 days later.
  - 3. Only one cycle is open at a time per workspace; opening a new one while another is open is refused with the open cycle named.
  - 4. The cycle record holds the period, the reviewer, the due date, the item count and the close time.
  - 5. A cycle that misses its due date is marked `overdue` and appears on the admin page until closed.
  - 6. The cadence can be turned off by an owner, and turning it off is recorded as a decision with a reason.
- **Data:** `access_reviews` (new): `id`, `workspace_id`, `period_start`, `period_end`, `reviewer_id`, `due_at`, `closed_at`, `state`.
- **API and events:** `POST /api/workspaces/:id/access-reviews`; audit `review.opened`, `review.closed`.
- **UI:** A review page with the cycle state and the list.
- **Repo placement:** `packages/core/src/reviews/index.ts` (new), `apps/web/src/app/(admin)/reviews/` (new).
- **Dependencies:** PRM-002, PRM-121, PRM-166.
- **Acceptance:**
  - [ ] The cadence default and two alternatives.
  - [ ] 14 days from the period start.
  - [ ] One open cycle per workspace.
  - [ ] Five fields on the record.
  - [ ] Overdue state exists.
  - [ ] Turning it off is recorded.
- **Test plan:** integration test on the single-open rule, manual script (open and close a cycle).
- **Sources:** our design.
- **Baseline:** `[ ]` no review cycle.
- **Arabic and RTL:** The state labels are three fixed Arabic words and dates use the app's digit style.

### PRM-261 What a review covers

- **Parent / sub-features:** children PRM-261.1 (people), PRM-261.2 (tokens), PRM-261.3 (guests)
- **What it does:** A cycle lists every member, every guest, every team and every active token with its scope, so a reviewer sees the whole access surface in one list.
- **Rules and edge cases:**
  - 1. Members are listed with their role, their last activity date and the number of items they can reach.
  - 2. Guests are listed with their state, the items granted and the date of the grant.
  - 3. Teams are listed with member counts and the items the team can reach.
  - 4. Tokens are listed with their scopes, their owner and their last use date.
  - 5. The list is a snapshot taken at open time, so a decision refers to a known state; later changes appear in the next cycle.
  - 6. A person who appears twice, as a member and a guest, is listed once with both facts.
- **Data:** `review_rows` (new): `review_id`, `subject_kind`, `subject_id`, `facts`, `decision`, `decided_at`.
- **API and events:** the cycle open builds the rows.
- **UI:** One table with a kind column and a facts column.
- **Repo placement:** `packages/core/src/reviews/index.ts`, `apps/web/src/app/(admin)/reviews/`.
- **Dependencies:** PRM-260, PRM-150, PRM-125.
- **Acceptance:**
  - [ ] Four kinds of subject are listed.
  - [ ] Each row carries the stated facts.
  - [ ] The list is a snapshot.
  - [ ] A person appearing twice is one row.
  - [ ] Facts include last activity where available.
  - [ ] Later changes wait for the next cycle.
- **Test plan:** integration test with a fixture workspace, manual script (open a cycle and read the table).
- **Sources:** our design.
- **Baseline:** `[ ]` no snapshot list.
- **Arabic and RTL:** The kind column has four fixed Arabic labels.

### PRM-262 Assigning a reviewer

- **Parent / sub-features:** children PRM-262.1 (who), PRM-262.2 (self-review), PRM-262.3 (reassignment)
- **What it does:** An owner assigns one reviewer per cycle, and a reviewer cannot approve their own row.
- **Rules and edge cases:**
  - 1. The reviewer must be an owner or an admin, and the default is the owner who opened the cycle.
  - 2. The reviewer's own row is decided by a second reviewer, who is assigned automatically when the cycle opens if more than one owner exists.
  - 3. A workspace with one owner and no admin cannot complete a review alone, and the page says a second person is needed.
  - 4. Reassignment is allowed until the first decision is made, and after that it needs a reason.
  - 5. The reviewer receives one notification at open and one reminder 3 days before the due date.
  - 6. The reviewer's name is recorded on every decision they make.
- **Data:** `access_reviews.reviewer_id`, `review_rows.decided_by`.
- **API and events:** `POST /api/reviews/:id/reviewer`; audit `review.reassigned`.
- **UI:** The reviewer row with an assign action.
- **Repo placement:** `packages/core/src/reviews/index.ts`, `apps/web/src/app/(admin)/reviews/`.
- **Dependencies:** PRM-260, PRM-105, PRM-167.
- **Acceptance:**
  - [ ] Reviewer must be an owner or admin.
  - [ ] Self-review needs a second reviewer.
  - [ ] A single-person workspace is told it needs another person.
  - [ ] Reassignment rules by decision state.
  - [ ] Two notifications per cycle.
  - [ ] Every decision carries its decider.
- **Test plan:** integration test on the self-review case, manual script (reassign after a decision).
- **Sources:** our design.
- **Baseline:** `[ ]` no reviewer assignment.
- **Arabic and RTL:** The need-a-second-person sentence is one Arabic line.

### PRM-263 Reviewer guidance on the row

- **Parent / sub-features:** children PRM-263.1 (signals), PRM-263.2 (no auto decision), PRM-263.3 (explain)
- **What it does:** Each row shows the signals that should affect a decision, and the system never decides a row on its own.
- **Rules and edge cases:**
  - 1. Signals: no activity in 90 days, a role above what the person's team suggests, a token unused for 60 days, a guest grant older than the cycle, and an item reach far above the workspace median.
  - 2. A signal is advisory and labelled as such, and a row with no signal is shown as clean rather than hidden.
  - 3. No row is decided automatically, and a cycle cannot be closed with undecided rows.
  - 4. The signal definitions are stated on the page in one line each, so a reviewer knows what the label means.
  - 5. A signal threshold change is recorded with the cycle it applies from.
  - 6. The thresholds are the same for every workspace in a release and are not per-workspace settings.
- **Data:** `review_rows.signals` (new column).
- **API and events:** the cycle open computes signals.
- **UI:** Signal chips on each row with the definitions above the table.
- **Repo placement:** `packages/core/src/reviews/signals.ts` (new), `apps/web/src/app/(admin)/reviews/`.
- **Dependencies:** PRM-261, PRM-135, PRM-044.
- **Acceptance:**
  - [ ] Five signals.
  - [ ] Signals are advisory and clean rows are shown.
  - [ ] No automatic decision.
  - [ ] Definitions are on the page.
  - [ ] Threshold changes are recorded.
  - [ ] Thresholds are global per release.
- **Test plan:** unit tests on the signal computation, manual script (read the definitions and a row).
- **Sources:** our design.
- **Baseline:** `[ ]` no signals.
- **Arabic and RTL:** Each definition is one Arabic line under the table.

### PRM-264 The three decisions

- **Parent / sub-features:** children PRM-264.1 (set), PRM-264.2 (effect), PRM-264.3 (notes)
- **What it does:** A reviewer decides keep, reduce or remove for each row, and the effect of each is fixed.
- **Rules and edge cases:**
  - 1. Keep leaves everything unchanged and records the decision.
  - 2. Reduce applies a named change, which is a role change or a narrower grant, chosen from a list on the row.
  - 3. Remove ends the access: membership removal, guest removal, team removal or token revocation, per the row kind.
  - 4. Reduce and remove take effect when the decision is made, not at cycle close, so a stale account does not survive to the end of the period.
  - 5. Each decision can carry a note of up to 200 characters, and the note is required for `reduce` and `remove`.
  - 6. A decision is final for the cycle and can be changed only by the second reviewer with a note.
- **Data:** `review_rows.decision`, `decided_at`, `note`.
- **API and events:** `POST /api/reviews/:id/rows/:rowId/decide`; audit per effect plus `review.row_decided`.
- **UI:** Three buttons per row with a note field and a change picker for reduce.
- **Repo placement:** `packages/core/src/reviews/index.ts`, `apps/web/src/app/(admin)/reviews/`.
- **Dependencies:** PRM-261, PRM-104, PRM-193.
- **Acceptance:**
  - [ ] Three decisions.
  - [ ] Reduce names a change from a list.
  - [ ] Remove ends the right kind of access.
  - [ ] Effects apply immediately.
  - [ ] Notes are required for two decisions.
  - [ ] Changing a decision needs the second reviewer.
- **Test plan:** integration test per decision and per row kind, manual script (decide a row of each kind).
- **Sources:** our design.
- **Baseline:** `[ ]` no decisions.
- **Arabic and RTL:** The three buttons are three Arabic verbs and the note field is a plain textarea.

### PRM-265 Rows nobody decides

- **Parent / sub-features:** children PRM-265.1 (close rule), PRM-265.2 (escalation), PRM-265.3 (record)
- **What it does:** A cycle cannot close with undecided rows, and an overdue cycle escalates to every owner rather than quietly expiring.
- **Rules and edge cases:**
  - 1. Closing with undecided rows is refused and the count of undecided rows is returned.
  - 2. On the due date, all owners receive one notification naming the undecided count and the reviewer.
  - 3. After 7 more days the cycle is marked `overdue` and appears on the organization page if the workspace has a parent.
  - 4. An overdue cycle does not change access by itself; nothing is revoked for inaction, because that would punish the wrong people.
  - 5. An owner can take over an overdue cycle as reviewer, which is recorded with the previous reviewer.
  - 6. The escalation notices are sent once per cycle per stage.
- **Data:** `access_reviews.state`.
- **API and events:** the close route; audit `review.escalated`.
- **UI:** The close button disabled with the undecided count.
- **Repo placement:** `packages/core/src/reviews/index.ts`, `apps/web/src/app/(admin)/reviews/`.
- **Dependencies:** PRM-264, PRM-262, PRM-166.
- **Acceptance:**
  - [ ] Closing is refused with undecided rows.
  - [ ] Owners are notified on the due date.
  - [ ] Overdue escalates after 7 days.
  - [ ] No automatic revocation.
  - [ ] Takeover is recorded.
  - [ ] One notice per stage.
- **Test plan:** integration test with a backdated due date, manual script (try to close with one undecided row).
- **Sources:** our design.
- **Baseline:** `[ ]` no close rule.
- **Arabic and RTL:** The disabled-close sentence gives the undecided count with the Arabic plural form.

### PRM-266 Guests and tokens in the same cycle

- **Parent / sub-features:** children PRM-266.1 (guest rows), PRM-266.2 (token rows), PRM-266.3 (owner rows)
- **What it does:** Guest and token rows use the same three decisions but with the effects that fit them, and owner rows need a second reviewer.
- **Rules and edge cases:**
  - 1. A guest row's `reduce` narrows the grant to named items, and `remove` sets the guest state to `removed` (PRM-150).
  - 2. A token row's `reduce` narrows scopes, and `remove` revokes the token with reason `access_review` (PRM-126).
  - 3. A team row's `reduce` removes members from the team, and `remove` deletes the team grant (PRM-246).
  - 4. An owner row is decided by the second reviewer and never by the owner themselves.
  - 5. A decision that would leave a workspace without an owner is refused, per PRM-170.
  - 6. The row kind determines the effect list, and the interface never offers an effect that does not fit the kind.
- **Data:** `review_rows`.
- **API and events:** the decide route dispatches by kind.
- **UI:** The effect picker varies by row kind.
- **Repo placement:** `packages/core/src/reviews/index.ts`.
- **Dependencies:** PRM-264, PRM-150, PRM-126, PRM-246.
- **Acceptance:**
  - [ ] Guest effects are stated.
  - [ ] Token effects are stated.
  - [ ] Team effects are stated.
  - [ ] Owner rows use the second reviewer.
  - [ ] Last-owner removal is refused.
  - [ ] Effects match the row kind.
- **Test plan:** integration test per row kind, manual script (decide a guest and a token row).
- **Sources:** our design.
- **Baseline:** `[ ]` no rows.
- **Arabic and RTL:** Effect labels are Arabic verbs matching the row kind's Arabic noun.

### PRM-267 The review and the policy set

- **Parent / sub-features:** children PRM-267.1 (detect), PRM-267.2 (report), PRM-267.3 (no auto change)
- **What it does:** The cycle also reports access that the current policies would not allow, so a review catches drift and not only stale people.
- **Rules and edge cases:**
  - 1. Detection compares the snapshot against the live policy set and lists rows whose access exceeds a policy.
  - 2. The list names the policy and the row, and the reviewer can decide reduce or remove from the same row.
  - 3. Detection runs at cycle open and again at close, so a policy change during the cycle is caught.
  - 4. Nothing is changed automatically, per PRM-149.
  - 5. The drift count appears in the cycle summary.
  - 6. A workspace with no policies shows no drift rows and says so.
- **Data:** `review_rows.drift_policy_id` (new column).
- **API and events:** the open and close handlers compute drift.
- **UI:** A drift section above the table.
- **Repo placement:** `packages/core/src/reviews/index.ts`, `packages/core/src/policies/impact.ts`.
- **Dependencies:** PRM-149, PRM-141, PRM-260.
- **Acceptance:**
  - [ ] Drift is detected against live policies.
  - [ ] The policy and row are named.
  - [ ] Detection runs twice per cycle.
  - [ ] Nothing changes automatically.
  - [ ] The count is in the summary.
  - [ ] No policies means no drift and a sentence.
- **Test plan:** integration test with a narrowed policy, manual script (read the drift section).
- **Sources:** our design.
- **Baseline:** `[ ]` no drift detection.
- **Arabic and RTL:** The no-policies sentence is one Arabic line.

### PRM-268 Evidence of the cycle

- **Parent / sub-features:** children PRM-268.1 (export), PRM-268.2 (contents), PRM-268.3 (retention)
- **What it does:** A closed cycle can be exported as one document that names the reviewer, the rows, the decisions and the effects, so an auditor can read it without the product.
- **Rules and edge cases:**
  - 1. The export is a PDF and a JSON with the same content, and both are generated from the stored rows.
  - 2. Contents: period, reviewer, open and close times, each row with its facts, decision, decider, note and applied effect, and the drift list.
  - 3. The export carries no item content and no secret, only ids and counts where content would otherwise appear.
  - 4. The export is available to owners and admins for the retention period of the workspace audit log.
  - 5. Exporting is audited with the row count.
  - 6. A cycle that was closed without an export can be exported later, since the rows are kept.
- **Data:** `access_reviews`, `review_rows`.
- **API and events:** `GET /api/reviews/:id/export`; audit `review.exported`.
- **UI:** An export action on a closed cycle.
- **Repo placement:** `packages/core/src/reviews/export.ts` (new).
- **Dependencies:** PRM-260, PRM-264, PRM-041.
- **Acceptance:**
  - [ ] Two formats from one source.
  - [ ] Five content groups.
  - [ ] No content or secrets.
  - [ ] Two reader groups with the audit retention.
  - [ ] The export is audited with a count.
  - [ ] Late export works.
- **Test plan:** integration test on the late export, manual script (read both formats).
- **Sources:** our design.
- **Baseline:** `[ ]` no export.
- **Arabic and RTL:** The PDF uses the Arabic labels for decisions and the JSON uses the enum values.

### PRM-269 A review is not a permission change

- **Parent / sub-features:** children PRM-269.1 (statement), PRM-269.2 (copy), PRM-269.3 (review)
- **What it does:** The product says that a completed review means someone looked and decided, and does not claim that access is correct or that the workspace is compliant.
- **Rules and edge cases:**
  - 1. The review page carries one line saying the cycle records decisions and does not certify correctness.
  - 2. No copy anywhere uses the words certified, compliant or audited for a completed cycle.
  - 3. The export's first page carries the same line.
  - 4. The line is reviewed with the security copy rule (PRM-089).
  - 5. A support answer for the common compliance question says the same thing.
  - 6. The statement does not weaken the review's value: the record is still evidence of the process.
- **Data:** no table.
- **API and events:** none.
- **UI:** The line on the page and in the export.
- **Repo placement:** `apps/web/src/app/(admin)/reviews/`, `apps/web/src/i18n/`.
- **Dependencies:** PRM-268, PRM-260, PRM-089.
- **Acceptance:**
  - [ ] The line exists in both languages.
  - [ ] Three forbidden words are absent from copy.
  - [ ] The export carries the line.
  - [ ] The review is part of the copy check.
  - [ ] The support answer matches.
  - [ ] The line does not deny the record's value.
- **Test plan:** catalog grep for the forbidden words, manual script (read the page and the export).
- **Sources:** our design.
- **Baseline:** `[ ]` no access review module exists; `packages/core/src/review.ts` is the study-session module and unrelated (verified).
- **Arabic and RTL:** The line is one Arabic sentence kept under 120 characters.
