# 24.73 Guest and demo attempt depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Anchors: self-exams ARE-231, demo space SML block (13-settings), sharing ARE-340, evidence ARE-468.

### ARE-546 Guest attempt definition

- **Parent / sub-features:** ARE-231.
- **What it does:** a guest attempt lets an unregistered learner try a shared exam link locally without an account; scope and limits state up front.
- **Rules and edge cases:**
  1. The start screen lists what guest mode does not do: no sync, no certificates, no workspace records.
  2. Guest attempts store only on the device, stated, with a deletion note on app removal.
  3. Converting to an account offers to keep the guest result as a personal record, per attempt.
  4. Guest attempts never join leaderboards, workspaces or analytics cohorts.
  5. Teachers see guest attempts as aggregate counts only where the share reports them, labeled anonymous.
- **Data:** Guest attempt rows on device.
- **API and events:** Exam routes; share routes.
- **UI:** Guest flow.
- **Repo placement:** Exam library; sharing.
- **Dependencies:** ARE-231, ARE-340.
- **Acceptance:**
  - [ ] Scope stated (UI test).
  - [ ] No cohort inclusion (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-547 Guest attempt grading

- **Parent / sub-features:** ARE-546.
- **What it does:** guest attempts grade locally with the exam's keys; open answers self-mark with the rubric shown, labeled as self-marked.
- **Rules and edge cases:**
  1. Self-marking displays the rubric descriptors beside the answer.
  2. The result screen labels self-marked sections distinctly.
  3. No grading data leaves the device in guest mode.
  4. The copy states teacher review does not exist in guest mode.
  5. The grading math is identical to account mode, verified by shared fixtures.
- **Data:** Guest result rows.
- **API and events:** Exam routes.
- **UI:** Guest results.
- **Repo placement:** Exam player; results.
- **Dependencies:** ARE-360, ARE-546.
- **Acceptance:**
  - [ ] Fixture parity with account mode (unit test).
  - [ ] Self-mark label (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-548 Demo attempts in the demo space

- **Parent / sub-features:** SML-001.
- **What it does:** the demo space (SML block) includes exam attempts so tours (SML-003) can walk results, disputes and certificates flows.
- **Rules and edge cases:**
  1. Demo attempts use demo exams and generate plausible fixture data, labeled as demo.
  2. Demo certificates carry a demo watermark line and no valid verification id, stated.
  3. Demo disputes exercise the flow without creating real disputes.
  4. Wiping the demo space removes all demo attempts cleanly.
  5. Demo attempts never appear in real history or stats.
- **Data:** Demo attempt rows tagged to demo space.
- **API and events:** Exam routes.
- **UI:** Demo exam flows.
- **Repo placement:** Demo space.
- **Dependencies:** ARE-486, SML-001, SML-002, SML-003.
- **Acceptance:**
  - [ ] Watermark present (UI test).
  - [ ] Wipe complete (integration test).
- **Test plan:** UI; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Demo content in both locales.

### ARE-549 Guest-to-account conversion

- **Parent / sub-features:** ARE-546.
- **What it does:** creating an account after guest attempts offers per-attempt import with a preview of what carries over.
- **Rules and edge cases:**
  1. The preview lists attempt date, exam name and score per guest attempt.
  2. Imported attempts mark their guest origin in history.
  3. Skipped guest attempts delete with the guest data, confirmed in the flow.
  4. No guest attempt joins past exam windows retroactively; timing rules state so.
  5. The flow runs once at account creation and remains available later from settings.
- **Data:** Import rows.
- **API and events:** Exam routes; account routes.
- **UI:** Conversion flow.
- **Repo placement:** Settings; exam library.
- **Dependencies:** ARE-546, ARE-547.
- **Acceptance:**
  - [ ] Preview accurate (unit test).
  - [ ] Origin marking (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-550 Share-side guest controls

- **Parent / sub-features:** ARE-546.
- **What it does:** teachers sharing an exam link choose whether guest attempts are allowed, with the tradeoffs stated.
- **Rules and edge cases:**
  1. The share screen states guest mode's limits for the teacher (no per-learner records, anonymous aggregates only).
  2. Disabling guests shows a join-required notice to link openers.
  3. The choice changes per share without affecting existing guest attempts.
  4. Aggregate guest counts show on the share's stats, labeled.
  5. The control exists per share, not per exam globally.
- **Data:** Guest-allowed flag per share.
- **API and events:** Share routes.
- **UI:** Share settings.
- **Repo placement:** Sharing; workspaces.
- **Dependencies:** ARE-340, ARE-546.
- **Acceptance:**
  - [ ] Flag honored (handler test).
  - [ ] Aggregate labeling (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-551 Guest mode data hygiene

- **Parent / sub-features:** ARE-546.
- **What it does:** guest data clears on demand from settings and automatically on account login to a different account, with the behavior stated.
- **Rules and edge cases:**
  1. The clear action lists what deletes (attempts, results, downloads) with sizes.
  2. Account switching prompts the guest-data choice (keep, merge-offer, delete) with consequences.
  3. Guest packs (ARE-055 downloads) clear with guest data.
  4. No guest data enters backups (BKS block), stated.
  5. The hygiene rules list in the guest start screen's details.
- **Data:** Guest data state.
- **API and events:** Local; exam routes.
- **UI:** Guest data settings.
- **Repo placement:** Settings.
- **Dependencies:** ARE-055, ARE-546, ARE-549, BKS-001.
- **Acceptance:**
  - [ ] Clear complete (integration test).
  - [ ] Backup exclusion (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
