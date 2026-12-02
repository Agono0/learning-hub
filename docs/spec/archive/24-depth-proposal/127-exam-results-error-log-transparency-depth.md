# 24.127 Exam results error-log transparency depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-870+). Anchors: versioning ARE-378, review ARE-744, and the results and workspace rules.

### ARE-870 Correction log scope

- **Parent / sub-features:** ARE-378.
- **What it does:** every change to a published result (regrade, score fix, band adjustment) writes a correction log entry the learner can see on their result.
- **Rules and edge cases:**
  1. Log entries record what changed, the old and new values where applicable, who changed it and when, tested.
  2. The log shows on the learner's result view as a corrections section, tested.
  3. Silent corrections are impossible: the write path requires a log entry, enforced (code review check).
  4. Log entries are plain language, never internal codes, reviewed in copy review.
  5. The log is part of the result's permanent record; entries never delete, documented.
- **Data:** Correction log rows.
- **API and events:** Exam routes.
- **UI:** Result view.
- **Repo placement:** Results; teacher board.
- **Dependencies:** ARE-378, ARE-744.
- **Acceptance:**
  - [ ] Log completeness (unit test).
  - [ ] No silent writes (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Log text localizes; timestamps follow locale formats.

### ARE-871 Correction reasons

- **Parent / sub-features:** ARE-870.
- **What it does:** each correction carries a reason category and an optional note; categories list plainly without blame framing.
- **Rules and edge cases:**
  1. Categories: grading error, question fault, technical issue, policy change; the set documents in help.
  2. The note is optional plain text visible to the learner, tested.
  3. Question-fault corrections link the question's version change (ARE-378), tested.
  4. Category names avoid blame wording (for example: question fault, not teacher mistake), copy-reviewed.
  5. The reason shows on the learner's corrections section with the entry, tested.
- **Data:** Reason fields on log rows.
- **API and events:** Exam routes.
- **UI:** Correction entry.
- **Repo placement:** Results; teacher board.
- **Dependencies:** ARE-378, ARE-870.
- **Acceptance:**
  - [ ] Category set (UI test).
  - [ ] Copy review (release process check).
- **Test plan:** UI; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Category names localize in both locales.

### ARE-872 Learner notification of corrections

- **Parent / sub-features:** ARE-870.
- **What it does:** a correction to a learner's result notifies them quietly with the changed summary; the notification links the corrections section.
- **Rules and edge cases:**
  1. The notification names the exam and that a result changed, linking the result (NTF rules), tested.
  2. Notification content never includes scores in the preview; details stay in the app (the notification preview rules).
  3. The learner sees the correction even if they miss the notification, via the corrections section (ARE-870), tested.
  4. Bulk corrections (a faulty question regraded for the class) notify each affected learner individually, documented.
  5. The notification sends once per correction batch per learner, tested.
- **Data:** Notification rows.
- **API and events:** Exam routes.
- **UI:** Notifications.
- **Repo placement:** Notification surfaces; results.
- **Dependencies:** ARE-870, NTF-001.
- **Acceptance:**
  - [ ] Notification content (UI test).
  - [ ] Batching (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notification text localizes.

### ARE-873 Corrections in stats and exports

- **Parent / sub-features:** ARE-870.
- **What it does:** stats and exports reflect corrected values with their effective dates; the correction history travels with exports that include the result.
- **Rules and edge cases:**
  1. Teacher stats use current (corrected) values and label the exam version (ARE-826 rules), tested.
  2. Result exports include the corrections section for results that have one (ARE-810 export rules), tested.
  3. Stats surfaces never show pre-correction values as current, enforced.
  4. The transcript appendix lists corrections with dates (ARE-811 rules), tested.
  5. Aggregate stats recompute on demand; no cached aggregates hold stale values, documented.
- **Data:** Computed rows; log rows.
- **API and events:** Exam routes.
- **UI:** Stats; exports.
- **Repo placement:** Teacher board; exports.
- **Dependencies:** ARE-810, ARE-811, ARE-826, ARE-870.
- **Acceptance:**
  - [ ] Corrected values (unit tests).
  - [ ] Export inclusion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Export labels localize.

### ARE-874 Correction authority

- **Parent / sub-features:** ARE-870.
- **What it does:** only roles with grading authority on the exam can write corrections; every correction names its author to the learner.
- **Rules and edge cases:**
  1. Correction writes check the same authority as grading on that exam (the grading rules), enforced.
  2. The learner's corrections section shows the author's display name and role, tested.
  3. Substitute corrections label with the substitute marker (ARE-848), tested.
  4. Admins correcting without grading authority write through the exam's teacher flow, never a backdoor, enforced.
  5. Authority checks log to the workspace log, documented.
- **Data:** Log rows with author fields.
- **API and events:** Exam routes.
- **UI:** Result view.
- **Repo placement:** Results; teacher board.
- **Dependencies:** ARE-848, ARE-870.
- **Acceptance:**
  - [ ] Authority enforcement (unit tests).
  - [ ] Author display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Role labels localize.

### ARE-875 Correction disputes

- **Parent / sub-features:** ARE-870.
- **What it does:** a learner who disagrees with a correction uses the normal dispute flow; the correction log entry links the dispute state.
- **Rules and edge cases:**
  1. The corrections section offers the dispute action where the exam allows disputes (the dispute rules), tested.
  2. A disputed correction shows its dispute state on the log entry, tested.
  3. Dispute outcomes append their own log entries, keeping one timeline, tested.
  4. The docs state corrections and disputes are one continuous record, not separate channels.
  5. Dispute timing rules apply from the correction date, not the original grade date, documented.
- **Data:** Log rows; dispute rows.
- **API and events:** Exam routes.
- **UI:** Corrections section.
- **Repo placement:** Results.
- **Dependencies:** ARE-870.
- **Acceptance:**
  - [ ] Dispute linkage (UI test).
  - [ ] Timeline append (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dispute labels localize.
