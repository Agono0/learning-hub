# 24.77 Exam answer-change audit depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-570+). Anchors: evidence ARE-468, attempts ARE-187, disputes ARE-469, timing ARE-450.

### ARE-570 Answer change logging

- **Parent / sub-features:** ARE-187.
- **What it does:** every answer set, change and clear during an attempt logs with its timestamp; the log is append-only.
- **Rules and edge cases:**
  1. The log records per question: initial answer, each change, and the final state.
  2. Log entries record wall-clock times with the attempt's drift-corrected basis (ARE-450).
  3. The learner never sees the log during the attempt; it is a record, not a surface.
  4. The log survives session recovery (ARE-141) intact.
  5. Storage cost per attempt states in the data docs; logs compress for retention (ARE-472).
- **Data:** Answer-change log rows per attempt.
- **API and events:** Exam routes.
- **UI:** None at capture time.
- **Repo placement:** Attempt records.
- **Dependencies:** ARE-141, ARE-187, ARE-450, ARE-472.
- **Acceptance:**
  - [ ] Append-only integrity (unit test).
  - [ ] Recovery preserves log (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Answer content renders as entered.

### ARE-571 Learner-visible change history

- **Parent / sub-features:** ARE-570.
- **What it does:** after results release, the learner can view their own change history per question: what changed and when.
- **Rules and edge cases:**
  1. The view follows the exam's feedback-release rules (ARE-174).
  2. Changes render with relative order and times, no editorializing (no second-guess framing).
  3. The view states the log is complete for the attempt.
  4. The view exists in both locales.
  5. No other learner's history is ever visible.
- **Data:** Reads over change log rows.
- **API and events:** Exam routes.
- **UI:** Change history view.
- **Repo placement:** Results.
- **Dependencies:** ARE-174, ARE-570.
- **Acceptance:**
  - [ ] Release gating (handler test).
  - [ ] Completeness statement (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-572 Change patterns in disputes

- **Parent / sub-features:** ARE-570.
- **What it does:** dispute evidence bundles (ARE-468) include the change log; teachers see change timing, not inferred intent.
- **Rules and edge cases:**
  1. The bundle presents changes factually with timestamps.
  2. Copy states change patterns do not prove anything; they inform review.
  3. Teachers comment on patterns only in resolution notes to the learner, per ARE-470.
  4. The log's inclusion in the bundle states in the dispute flow.
  5. Proctoring signals (ARE-473) display separately from change logs, labeled.
- **Data:** Bundle sections from change rows.
- **API and events:** Exam routes.
- **UI:** Dispute evidence display.
- **Repo placement:** Disputes; workspaces.
- **Dependencies:** ARE-468, ARE-469, ARE-473, ARE-570.
- **Acceptance:**
  - [ ] Bundle inclusion (unit test).
  - [ ] Factual framing (copy review).
- **Test plan:** Unit; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-573 Change-log analytics limits

- **Parent / sub-features:** ARE-570.
- **What it does:** aggregate change analytics (how often answers change, change-to-wrong rates) compute for teachers with stated interpretation limits.
- **Rules and edge cases:**
  1. The analytics state change behavior varies by person and question type; no ability claims.
  2. Cohort privacy thresholds apply (ARE-308).
  3. Per-question change rates feed the question feedback loop (ARE-500) as one signal.
  4. The metrics never surface per-learner to anyone but the learner.
  5. The computation runs over change rows; method documented.
- **Data:** Computed metrics.
- **API and events:** Analytics routes.
- **UI:** Change analytics.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-308, ARE-500, ARE-570.
- **Acceptance:**
  - [ ] Privacy thresholds (unit test).
  - [ ] Limits stated (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-574 Change-log retention and export

- **Parent / sub-features:** ARE-570.
- **What it does:** change logs follow evidence retention (ARE-472) and export with the attempt bundle.
- **Rules and edge cases:**
  1. Retention windows show in the attempt's record view.
  2. Exports include the full log in readable form.
  3. Expiry deletes logs, not scores (ARE-472 rule), restated here.
  4. Open disputes pause deletion for the disputed attempt's log.
  5. Workspace exports never include change logs (ARE-533 scope rule).
- **Data:** Retention state on log rows.
- **API and events:** Exam routes; export paths.
- **UI:** Retention display.
- **Repo placement:** Results; settings-adjacent.
- **Dependencies:** ARE-468, ARE-472, ARE-533, ARE-570.
- **Acceptance:**
  - [ ] Export complete (unit test).
  - [ ] Dispute pause honored (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-575 Offline capture integrity

- **Parent / sub-features:** ARE-570.
- **What it does:** offline attempts log changes locally with monotonic sequence numbers; sync merges logs without loss or reordering.
- **Rules and edge cases:**
  1. Sequence gaps after sync flag as integrity warnings, never silently.
  2. The merge rule (device sequence, then timestamp) documents and test-covers.
  3. Interruption-related duplicates collapse by idempotency keys.
  4. The integrity state of an attempt's log shows in the bundle (ARE-468).
  5. The mechanism states its limits (device clock changes note as warnings).
- **Data:** Sequence metadata on log rows.
- **API and events:** Exam routes; sync engine.
- **UI:** Integrity states in bundle.
- **Repo placement:** Attempt records.
- **Dependencies:** ARE-141, ARE-468, ARE-570, QUE-001.
- **Acceptance:**
  - [ ] No loss on merge (integration test).
  - [ ] Gap detection (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (crypto-sync verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
