# 24.74 Exam appeal escalation depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-552+). Anchors: disputes ARE-469/470/471, normalization disputes ARE-513, audit ARE-170.

### ARE-552 Escalation model

- **Parent / sub-features:** ARE-470.
- **What it does:** where a workspace enables it, a resolved dispute escalates once to a second reviewer who was not the first grader.
- **Rules and edge cases:**
  1. Escalation is workspace-configurable per exam; the exam info screen states whether it exists.
  2. The second reviewer sees the dispute, the evidence bundle (ARE-468) and the first resolution with its note.
  3. The second resolution is final within the app; the copy says so and routes further concerns outside the app.
  4. Escalation windows are stated (default 7 days from resolution `proposal`).
  5. The model states it is a review mechanism, not a legal process.
- **Data:** Escalation config; escalation rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Escalation flow.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-468, ARE-469, ARE-470.
- **Acceptance:**
  - [ ] Second-reviewer independence enforced (handler test).
  - [ ] Window enforced (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-553 Escalation filing

- **Parent / sub-features:** ARE-552.
- **What it does:** the learner escalates from the resolved dispute view with one action, adding optional text; the original evidence carries over.
- **Rules and edge cases:**
  1. The escalate action appears only inside the window and only where the exam allows escalation.
  2. The filing states the second reviewer's role honestly (a second human read, not a reversal guarantee).
  3. Filing works offline and queues (QUE-001).
  4. The learner sees escalation status beside the original dispute.
  5. One escalation per dispute, enforced.
- **Data:** Escalation rows.
- **API and events:** Exam routes.
- **UI:** Escalate action.
- **Repo placement:** Results.
- **Dependencies:** ARE-469, ARE-552, QUE-001.
- **Acceptance:**
  - [ ] Window and config gating (handler test).
  - [ ] Single escalation enforced (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-554 Second-reviewer workbench

- **Parent / sub-features:** ARE-552.
- **What it does:** the second reviewer's queue shows escalations with full context and the same resolution actions as first review.
- **Rules and edge cases:**
  1. The queue hides the first reviewer's identity where the workspace enables blind second review, stated.
  2. Resolution options match ARE-470 (uphold, adjust, void) with a required note.
  3. The workbench shows whether the second reviewer graded any of the learner's other work, for recusal awareness.
  4. Resolutions log in the audit trail (ARE-170) with the escalation link.
  5. The learner's notification explains the outcome in the same plain style (ARE-471).
- **Data:** Second-resolution rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Escalation workbench.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-170, ARE-470, ARE-471, ARE-552.
- **Acceptance:**
  - [ ] Blind option works (handler test).
  - [ ] Trail logging (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-555 Escalation metrics

- **Parent / sub-features:** ARE-552.
- **What it does:** workspace analytics show escalation counts, uphold rates and time-to-resolution, framed as process health.
- **Rules and edge cases:**
  1. Metrics present per exam and per term, never per grader by default.
  2. Where a workspace enables per-grader views, the workspace policy page (ARE-544 pattern) states it.
  3. Metrics compute from escalation rows only.
  4. Small numbers mark as such.
  5. The view is teacher-scope (ARE-289).
- **Data:** Computed metrics.
- **API and events:** Analytics routes.
- **UI:** Escalation metrics.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-289, ARE-502, ARE-552.
- **Acceptance:**
  - [ ] Metric math (unit test).
  - [ ] Scope enforced (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-556 Escalation and certificates

- **Parent / sub-features:** ARE-552.
- **What it does:** a pending escalation holds certificate issuance for the affected exam; issued certificates flag when an escalation opens.
- **Rules and edge cases:**
  1. The hold states on the certificate screen with the escalation status.
  2. Score-changing outcomes trigger re-issuance per ARE-490 with the old version revoked.
  3. The learner sees the hold reason in plain words.
  4. Workspaces can configure issuance-after-window instead of holds, stated per workspace.
  5. All state changes log (ARE-170).
- **Data:** Hold state per certificate.
- **API and events:** Exam routes.
- **UI:** Certificate hold displays.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-170, ARE-486, ARE-490, ARE-552.
- **Acceptance:**
  - [ ] Hold blocks issuance (handler test).
  - [ ] Re-issuance on change (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-557 Escalation documentation for members

- **Parent / sub-features:** ARE-552.
- **What it does:** the workspace's member-facing docs explain escalation in plain words: when, how, what to expect, and the finality rule.
- **Rules and edge cases:**
  1. The doc states expected response handling honestly (no SLA promised, ARE-469 rule).
  2. The doc exists in both locales with equal prominence.
  3. The doc links from the dispute resolution screen.
  4. The doc states the escalation path exists only where the workspace enabled it.
  5. Changes to the doc notify members per ARE-429 where material.
- **Data:** Doc content rows.
- **API and events:** Workspace routes.
- **UI:** Member docs.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-429, ARE-469, ARE-552.
- **Acceptance:**
  - [ ] Doc linked from resolution screen (UI test).
  - [ ] Both locales (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
