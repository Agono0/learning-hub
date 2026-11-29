# 07.13 Design marketplace: submission review

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/index.ts` (signed publish, 512 KB cap, `filterContentSafety`), `packages/core/src/online/index.ts` (`communityItemSchema`) and `packages/core/src/design-tokens/index.ts` (contrast helpers). Everything below is our design unless a Sources line says otherwise.

### MKT-1200 Automatic checks before review

- **Parent / sub-features:** child of MKT-200, children MKT-1200.1 (checks), MKT-1200.2 (report), MKT-1200.3 (blocking)
- **What it does:** Every submission runs a fixed set of automatic checks and gets a pass, warn or block report before a human sees it.
- **Rules and edge cases:**
  - 1. Checks: schema validation, token family validation, contrast on all six pairs in both declared modes, print set derivation, asset budgets, SVG script scan, description length, licence presence.
  - 2. Each check returns pass, warn or block with one line of detail naming the token or file.
  - 3. Blocking checks stop the submission from entering the queue; warns enter it with the warnings attached.
  - 4. The publisher sees the full report and can fix and resubmit without losing the draft.
  - 5. The same checks run again at review time, because a package can change between submit and review.
  - 6. Check results are stored with the submission so a reviewer sees exactly what the publisher saw.
  - 7. A check that errors internally is reported as a warn with "check failed", never as a silent pass.
- **Data:** `submission_check` results per submission.
- **API and events:** events `theme.submission.checked` with counts by outcome.
- **UI:** a check report with per item detail and a resubmit action.
- **Repo placement:** worker validation pipeline, submission screen.
- **Dependencies:** MKT-200, MKT-700, MKT-004.
- **Acceptance:**
  - [ ] All eight checks run.
  - [ ] Blocks never enter the queue.
  - [ ] Checks rerun at review.
  - [ ] Internal errors never pass silently.
- **Test plan:** unit (one fixture per check), handler (submit blocked, submit warned).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/worker/src/index.ts` already runs `filterContentSafety` on publish; a theme submission pipeline does not exist.
- **Arabic and RTL:** The report is translated; token and file names stay as identifiers.

### MKT-1201 The reviewer queue

- **Parent / sub-features:** child of MKT-1200, children MKT-1201.1 (order), MKT-1201.2 (claim), MKT-1201.3 (sla)
- **What it does:** Submissions wait in one queue ordered by age and risk, a reviewer claims one at a time, and nothing sits unseen for more than a stated time.
- **Rules and edge cases:**
  - 1. Order: blocking warnings first, then first submission before updates, then oldest first.
  - 2. A reviewer claims a submission for 30 minutes; an unclaimed expired claim returns it to the queue with a note.
  - 3. Only one reviewer can hold a claim at a time, enforced on the server.
  - 4. The queue shows the target time for a first decision and flags anything past it.
  - 5. A submission can be sent back to the publisher with questions without a decision, and it leaves the queue until resubmitted.
  - 6. The queue never auto approves, even after a long wait; a stale item escalates instead.
  - 7. A reviewer cannot review their own theme; the claim is refused with a reason.
- **Data:** `submission` with status, claimedBy, claimedAt.
- **API and events:** events `submission.claimed`, `submission.returned`.
- **UI:** a queue list with age, risk flags and a claim button.
- **Repo placement:** worker routes, review screen.
- **Dependencies:** MKT-1200.
- **Acceptance:**
  - [ ] Order rules applied.
  - [ ] Claim expiry returns the item.
  - [ ] No auto approval.
  - [ ] Self review refused.
- **Test plan:** handler (claim race, expiry, self review), UI (queue order).
- **Sources:** our design.
- **Baseline:** `[ ]` no review queue.
- **Arabic and RTL:** The queue is translated; ages use locale digits.

### MKT-1202 Reviewer checklist

- **Parent / sub-features:** child of MKT-1201, children MKT-1202.1 (items), MKT-1202.2 (evidence), MKT-1202.3 (outcome)
- **What it does:** A reviewer works through a fixed checklist with evidence per item, and the outcome is derived from the checklist rather than from a free decision.
- **Rules and edge cases:**
  - 1. Items: legibility on real surfaces, RTL handling, print output, motion and reduced motion, description accuracy, asset licensing, no remote resources, no executable content.
  - 2. Each item needs a pass or fail plus a note when failed; a pass with no note is allowed only for the three objective items.
  - 3. Evidence is a screenshot the reviewer captures in the review tool from the theme preview surfaces, stored with the submission.
  - 4. Any failed item blocks approval; the publisher gets the failed items and notes, not the reviewer's identity.
  - 5. The checklist version is stored with the decision, so an old decision can be re-read against the checklist it used.
  - 6. A reviewer can add one free note per submission, which the publisher sees.
  - 7. Approval requires every item answered; the approve button stays disabled until then.
- **Data:** `review_decision` with checklist version and per item results.
- **API and events:** events `theme.review.decided` with outcome.
- **UI:** a checklist with evidence capture per item.
- **Repo placement:** review screen, storage for evidence images.
- **Dependencies:** MKT-1201, MKT-1104.
- **Acceptance:**
  - [ ] Failed item blocks approval.
  - [ ] Checklist version stored.
  - [ ] Reviewer identity never exposed.
  - [ ] Approve disabled until complete.
- **Test plan:** UI (complete and incomplete checklist), handler (decision stored with version).
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist.
- **Arabic and RTL:** Checklist items include an explicit RTL item; the screen is translated.

### MKT-1203 Publisher feedback loop

- **Parent / sub-features:** child of MKT-1202, children MKT-1203.1 (message), MKT-1203.2 (resubmit), MKT-1203.3 (appeal)
- **What it does:** A publisher gets specific, actionable feedback on a rejection and can resubmit or appeal once, with the whole exchange kept.
- **Rules and edge cases:**
  - 1. Feedback lists failed checklist items with the reviewer note and the evidence image where it helps.
  - 2. Feedback never includes reviewer identity, internal discussion or a generic "does not meet guidelines".
  - 3. Resubmit keeps the draft, the previous submission id and the full check history.
  - 4. An appeal is allowed once per decision, within 14 days, and goes to a second reviewer who did not decide the first time.
  - 5. The appeal outcome is final and states which checklist items were reconsidered.
  - 6. All messages are stored with the submission so a later reviewer sees the history.
  - 7. A publisher can withdraw a submission at any point before a decision.
- **Data:** `submission_message` thread per submission.
- **API and events:** events `theme.submission.appealed`.
- **UI:** a feedback panel with the checklist results and a resubmit or appeal action.
- **Repo placement:** submission screen, worker routes.
- **Dependencies:** MKT-1202, MKT-703.
- **Acceptance:**
  - [ ] Specific feedback only, no reviewer identity.
  - [ ] One appeal within 14 days to a different reviewer.
  - [ ] History preserved across resubmits.
  - [ ] Withdrawal allowed before decision.
- **Test plan:** handler (appeal routing, double appeal refused), UI (feedback panel).
- **Sources:** our design.
- **Baseline:** `[ ]` no feedback loop.
- **Arabic and RTL:** Feedback is translated; publisher text keeps its own direction.

### MKT-1204 Reviewing an update

- **Parent / sub-features:** child of MKT-1202, children MKT-1204.1 (scope), MKT-1204.2 (fast path), MKT-1204.3 (full)
- **What it does:** An update to an already approved theme gets a lighter review that covers only what changed, with a full review triggered by risk.
- **Rules and edge cases:**
  - 1. Light review covers the token diff, the checklist items affected by the diff and the automatic checks.
  - 2. A patch that only fixes values within existing tokens takes the fast path: automatic checks plus a reviewer spot check of one surface.
  - 3. A major version, a new surface, a new asset type or a licence change triggers the full checklist.
  - 4. The reviewer sees the diff first and the full theme second, so the change is the focus.
  - 5. Fast path decisions are still recorded with the checklist version and the reviewer.
  - 6. An update that removes a token the theme itself uses is a block, because it breaks the theme's own pages.
  - 7. Fast path approval never skips the print check when the print set changed.
- **Data:** review scope per submission.
- **API and events:** events `theme.review.decided` with `scope: light|full`.
- **UI:** a diff first review screen.
- **Repo placement:** review screen, worker routes.
- **Dependencies:** MKT-1202, MKT-1101.
- **Acceptance:**
  - [ ] Light review covers affected items only.
  - [ ] Risk triggers full review.
  - [ ] Self breaking removal blocked.
  - [ ] Print check never skipped when relevant.
- **Test plan:** handler (each trigger), UI (diff first view).
- **Sources:** our design.
- **Baseline:** `[ ]` no update review path.
- **Arabic and RTL:** Diff labels are translated; the RTL item stays in the light review when the diff touches typography.

### MKT-1205 Reviewer tooling for evidence

- **Parent / sub-features:** child of MKT-1202, children MKT-1205.1 (capture), MKT-1205.2 (annotate), MKT-1205.3 (storage)
- **What it does:** The review screen can capture and annotate screenshots of the theme on each preview surface, and stores them with the decision.
- **Rules and edge cases:**
  - 1. Capture uses the same preview surfaces as the editor (MKT-1104) at fixed widths, so two reviews are comparable.
  - 2. Annotation is limited to a rectangle, an arrow and a text note; no free drawing.
  - 3. Annotations never include reviewer names or internal notes.
  - 4. Images are stored at the captured resolution, capped at 1 MB each and 8 per submission.
  - 5. Evidence is shown to the publisher only when it explains a failure, and the reviewer chooses per image.
  - 6. Evidence is deleted 180 days after the decision, and the decision record keeps the checklist results without the images.
  - 7. Capture never includes the reviewer's own user interface or browser chrome.
- **Data:** evidence images linked to the decision.
- **API and events:** none.
- **UI:** capture and annotate controls in the review screen.
- **Repo placement:** review screen, image storage.
- **Dependencies:** MKT-1202, MKT-1104.
- **Acceptance:**
  - [ ] Fixed widths for comparability.
  - [ ] Annotation tools limited.
  - [ ] Publisher only sees chosen images.
  - [ ] 180 day deletion.
- **Test plan:** UI (capture and annotate), handler (retention job).
- **Sources:** our design.
- **Baseline:** `[ ]` no evidence tooling.
- **Arabic and RTL:** Evidence includes an RTL capture by default; annotations are language neutral.

### MKT-1206 Publishing the decision

- **Parent / sub-features:** child of MKT-1202, children MKT-1206.1 (publish), MKT-1206.2 (listing), MKT-1206.3 (reversal)
- **What it does:** An approval publishes the theme to browse with its declared coverage and mode badges, and a later problem can be handled without deleting the publisher's work.
- **Rules and edge cases:**
  - 1. Approval publishes within 60 seconds and the publisher sees the live link.
  - 2. The listing shows coverage (MKT-1000) and modes (MKT-1003) as labels derived from the manifest, never edited by hand.
  - 3. A published theme can be unlisted (hidden from browse, installs keep working) without a new review.
  - 4. Re-listing after an unlisting needs a light review.
  - 5. A takedown for a moderation reason (MKT-805) is immediate and shows the reason category to the publisher.
  - 6. Publishing never sends a notification to anyone but the publisher.
  - 7. Every state change is recorded with who, when and why, readable by the publisher for their own theme.
- **Data:** `theme.status` history.
- **API and events:** events `theme.published`, `theme.unlisted`, `theme.taken.down`.
- **UI:** publisher view with the state history.
- **Repo placement:** worker publish path, theme detail page.
- **Dependencies:** MKT-1202, MKT-703.
- **Acceptance:**
  - [ ] Publish within 60 seconds.
  - [ ] Labels derived from the manifest.
  - [ ] Unlist without review, relist with light review.
  - [ ] State history visible to the publisher.
- **Test plan:** handler (publish, unlist, relist, takedown), UI (state history).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/worker/src/index.ts` has a signed publish path for community items; theme listing states do not exist.
- **Arabic and RTL:** State labels are translated; the history list mirrors.
