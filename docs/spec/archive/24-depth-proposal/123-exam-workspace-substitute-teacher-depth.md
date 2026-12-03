# 24.123 Exam workspace substitute teacher depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-846+). Anchors: announcements ARE-738, guest role ARE-816, and the workspace role and grading rules.

### ARE-846 Substitute role scope

- **Parent / sub-features:** The workspace role rules.
- **What it does:** a substitute teacher takes over an existing teacher's duties for a bounded period: grading, announcements and exam scheduling, under the original teacher's eventual review.
- **Rules and edge cases:**
  1. The substitute can grade, post announcements and manage exam windows in the workspace during the assignment, per the documented capability list.
  2. The substitute cannot manage members, change workspace settings or export workspace data, enforced.
  3. The assignment names the covered teacher and the period; both show in the member list, tested.
  4. The role differs from the guest role (ARE-816): substitutes act on the covered teacher's exams, not their own, documented.
  5. The capability list publishes in the workspace help.
- **Data:** Substitute assignment rows.
- **API and events:** Workspace routes.
- **UI:** Assignment flow; member list.
- **Repo placement:** Workspace settings; member list.
- **Dependencies:** ARE-738, ARE-816, and the grading and workspace role rules.
- **Acceptance:**
  - [ ] Capability boundaries (unit tests).
  - [ ] Member list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Role labels localize; assignment text localizes.

### ARE-847 Assignment and acceptance flow

- **Parent / sub-features:** ARE-846.
- **What it does:** an admin or the covered teacher assigns the substitute; the substitute accepts after seeing the exact scope and period.
- **Rules and edge cases:**
  1. The assignment names scope, period and covered teacher before the substitute accepts, tested.
  2. The covered teacher sees the assignment and can end it early, tested.
  3. Overlapping substitutes for the same teacher are impossible, enforced.
  4. The assignment log records who assigned, who accepted and the period (the workspace log rules).
  5. Declining an assignment notifies the assigner without a reason required, documented.
- **Data:** Assignment rows; log rows.
- **API and events:** Workspace routes.
- **UI:** Assignment screens.
- **Repo placement:** Workspace settings.
- **Dependencies:** ARE-846, and the workspace log rules.
- **Acceptance:**
  - [ ] Scope display (UI test).
  - [ ] Overlap prevention (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Assignment strings localize; dates follow locale formats.

### ARE-848 Substitute grading attribution

- **Parent / sub-features:** ARE-846.
- **What it does:** grades and feedback given by a substitute show their name with a substitute marker; the covered teacher sees everything on return.
- **Rules and edge cases:**
  1. Grading actions by the substitute show the substitute's name and role label in the learner's review (ARE-744 rules), tested.
  2. The covered teacher's return view lists all substitute actions during the period, tested.
  3. Substitute grades are as final as any grade; disputes follow the normal flow, documented.
  4. The substitution never hides authorship anywhere, enforced.
  5. Log rows for the period keep both teachers' names where both acted on the same item, documented.
- **Data:** Grading rows with role labels.
- **API and events:** Exam routes.
- **UI:** Review; return view.
- **Repo placement:** Teacher board; review.
- **Dependencies:** ARE-360, ARE-744, ARE-846.
- **Acceptance:**
  - [ ] Attribution display (UI test).
  - [ ] Return view completeness (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Attribution labels localize.

### ARE-849 Handover notes

- **Parent / sub-features:** ARE-846.
- **What it does:** the covered teacher can leave a handover note for the substitute, and the substitute can leave a return note; both are editor-visible documents.
- **Rules and edge cases:**
  1. The handover note shows to the substitute on their first open of the workspace during the assignment, tested.
  2. The return note shows to the covered teacher on their return view (ARE-848), tested.
  3. Notes are plain text, editor-visible only, never shown to learners, enforced.
  4. Notes persist with the assignment record after it ends, documented.
  5. The docs state notes are the professional handover channel; no other hidden state transfers.
- **Data:** Note rows per assignment.
- **API and events:** Workspace routes.
- **UI:** Note surfaces.
- **Repo placement:** Workspace (editor scope).
- **Dependencies:** ARE-846, ARE-848.
- **Acceptance:**
  - [ ] Visibility scope (unit tests).
  - [ ] Persistence (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note editors handle Arabic input (FRM rules).

### ARE-850 Assignment end and audit

- **Parent / sub-features:** ARE-846.
- **What it does:** at the period's end the substitute's access converts back automatically; the workspace keeps a full audit of the assignment.
- **Rules and edge cases:**
  1. At the end time the substitute's capabilities revoke automatically; in-progress grading sessions finish their open item, then close, documented.
  2. The audit lists assignments, actions taken and notes, kept per the workspace's retention rules, documented.
  3. Early ending by the covered teacher or an admin works immediately with the same audit entry, tested.
  4. Learners see no disruption: their surfaces never name the substitution mechanics beyond grading attribution, documented.
  5. The audit export follows the workspace data-export rules, documented.
- **Data:** Assignment and audit rows.
- **API and events:** Workspace routes.
- **UI:** Audit view.
- **Repo placement:** Workspace settings.
- **Dependencies:** ARE-846, ARE-848.
- **Acceptance:**
  - [ ] Automatic revocation (unit test).
  - [ ] Audit completeness (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Audit labels localize.

### ARE-851 Substitute notifications

- **Parent / sub-features:** ARE-846.
- **What it does:** both teachers get quiet notifications at assignment start, approaching end and end; learners are never notified about staffing.
- **Rules and edge cases:**
  1. Start, three-days-before-end and end notifications go to the substitute and the covered teacher (NTF rules), tested.
  2. Notifications name the workspace and the period in one line, tested.
  3. Learners receive no staffing notifications, enforced.
  4. Admins see the start and end events in the workspace log, not as push notifications, documented.
  5. Notification content follows the neutral wording rules, reviewed in copy review.
- **Data:** Notification rows.
- **API and events:** Workspace routes.
- **UI:** Notifications.
- **Repo placement:** Notification surfaces.
- **Dependencies:** ARE-846, NTF-001.
- **Acceptance:**
  - [ ] Recipient set (unit tests).
  - [ ] Content (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notification text localizes; dates follow locale formats.
