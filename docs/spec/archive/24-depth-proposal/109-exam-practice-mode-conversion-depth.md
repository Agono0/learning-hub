# 24.109 Exam practice-mode conversion depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-762+). Anchors: practice ARE-326, versioning ARE-378, offline ARE-052, sync conflicts ARE-550.

### ARE-762 Conversion scope: what carries over

- **Parent / sub-features:** ARE-326.
- **What it does:** converting an authored exam to a practice instance copies the content and strips the supervision layer; the conversion sheet lists exactly what carries and what drops.
- **Rules and edge cases:**
  1. Carries: questions, media, sections, accepted answers and explanations; drops: proctoring settings, scheduling windows, check-in and honor flows.
  2. The conversion sheet renders both lists before the author confirms, tested.
  3. The practice instance links its source exam version; later source edits do not flow automatically (ARE-766).
  4. Weights convert to informational labels only, since practice has no certified total (ARE-765).
  5. Conversion never alters the source exam, enforced.
- **Data:** Practice instance rows linked to source version.
- **API and events:** Exam routes.
- **UI:** Conversion sheet.
- **Repo placement:** Exam editor; practice library.
- **Dependencies:** ARE-326, ARE-378.
- **Acceptance:**
  - [ ] Carry/drop lists (unit tests).
  - [ ] Source immutability (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Conversion sheet localizes; lists render RTL-correct.

### ARE-763 Practice attempt limits and answer visibility

- **Parent / sub-features:** ARE-762.
- **What it does:** practice instances allow unlimited retakes by default and let the author choose when answers become visible.
- **Rules and edge cases:**
  1. Retakes are unlimited; the docs state practice is for rehearsal, not measurement.
  2. Answer visibility choices: after each question, after the attempt, or never (self-check against ARE-764 self-grading); default after the attempt.
  3. The choice shows on the practice info screen before starting.
  4. Changing visibility applies to new attempts only; past attempt reviews keep their rules.
  5. No cooldowns apply in practice; cooldown policy belongs to certified exams only, stated.
- **Data:** Practice settings per instance.
- **API and events:** Exam routes.
- **UI:** Practice info screen.
- **Repo placement:** Practice library; review.
- **Dependencies:** ARE-326, ARE-762.
- **Acceptance:**
  - [ ] Visibility enforcement (unit tests).
  - [ ] Info display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings strings localize.

### ARE-764 Practice grading and self-check

- **Parent / sub-features:** ARE-763.
- **What it does:** practice grading gives instant feedback for objective questions and a self-check flow for open questions; nothing feeds official results.
- **Rules and edge cases:**
  1. Objective questions (choice, fill-blank, numeric) grade instantly with the exam's own rules (ARE-360).
  2. Open questions show the model answer or rubric beside the learner's text for self-check; the learner marks their own confidence, optional.
  3. Practice scores display with a persistent practice label (ARE-765).
  4. Self-check marks never alter objective scores, enforced.
  5. Feedback text versions with the source content copy, documented.
- **Data:** Practice attempt rows.
- **API and events:** Exam routes.
- **UI:** Practice player; review.
- **Repo placement:** Practice library.
- **Dependencies:** ARE-360, ARE-762, ARE-763.
- **Acceptance:**
  - [ ] Instant grading parity (unit tests).
  - [ ] Self-check separation (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Feedback and rubric text render RTL-correct.

### ARE-765 Practice results labeling and separation

- **Parent / sub-features:** ARE-764.
- **What it does:** practice results are labeled everywhere as practice and never mix into official results, certificates or transcripts.
- **Rules and edge cases:**
  1. Every practice score view carries a visible practice label; exports carry it too.
  2. Certificates (ARE-609) never reference practice attempts, enforced in code and tested.
  3. Workspace analytics (ARE-585) exclude practice attempts by default; an optional practice-only view exists.
  4. Family sharing (ARE-694) shares practice results only when the share explicitly includes them.
  5. The data model keeps practice attempts in their own table or with a hard discriminator; migration number assigned at implementation.
- **Data:** Practice attempt rows, separated.
- **API and events:** Exam routes.
- **UI:** Results; stats; exports.
- **Repo placement:** Practice library; results; teacher board.
- **Dependencies:** ARE-585, ARE-609, ARE-694, ARE-764.
- **Acceptance:**
  - [ ] Certificate exclusion (unit test).
  - [ ] Label presence (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Practice label localizes.

### ARE-766 Conversion audit trail and refresh

- **Parent / sub-features:** ARE-762.
- **What it does:** every conversion records actor, time and source version; refreshing a practice instance from a newer source version is explicit and logged.
- **Rules and edge cases:**
  1. The conversion log lists who converted, when, and the source version; the log shows on the practice instance.
  2. Refresh copies content from a chosen newer source version into a new practice revision; old practice attempts keep their revision.
  3. The log is visible to workspace editors, not learners, stated.
  4. Deleting a source exam never deletes practice instances; they show their source as removed, documented.
  5. Log rows persist with the workspace and never sync outside it beyond normal backup rules.
- **Data:** Conversion log rows.
- **API and events:** Exam routes.
- **UI:** Practice instance page.
- **Repo placement:** Practice library; workspace.
- **Dependencies:** ARE-378, ARE-762.
- **Acceptance:**
  - [ ] Log rendering (UI test).
  - [ ] Revision retention (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Log strings localize; timestamps follow locale formats.

### ARE-767 Offline practice conversion

- **Parent / sub-features:** ARE-052.
- **What it does:** a practice instance packages for offline use like an offline exam pack, with sync-back of practice results on reconnect.
- **Rules and edge cases:**
  1. Packaging follows the offline pack rules (ARE-052) with the practice label embedded in the package metadata.
  2. Practice attempts taken offline sync back as practice rows; conflicts resolve per the sync-conflict rules (ARE-550).
  3. The package states its content version so stale packages identify clearly.
  4. Offline self-check works fully offline; nothing requires a connection mid-attempt.
  5. Package size counts against the device's offline storage budget display, documented.
- **Data:** Offline package rows.
- **API and events:** Exam routes; sync.
- **UI:** Offline packs surface.
- **Repo placement:** Offline packs; practice library.
- **Dependencies:** ARE-052, ARE-550, ARE-762.
- **Acceptance:**
  - [ ] Offline attempt round-trip (integration test).
  - [ ] Conflict resolution (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Package metadata labels localize.
