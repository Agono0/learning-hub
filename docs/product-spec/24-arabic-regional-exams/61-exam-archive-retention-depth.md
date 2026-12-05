# 24.61 Exam archive and retention depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-474+). Anchors: lifecycle ARE-017, retention ARE-472, export ARE-370, trash TRS block.

### ARE-474 Exam archiving

- **Parent / sub-features:** ARE-017.
- **What it does:** teachers archive finished exams; archived exams freeze content, keep results readable, and leave active lists.
- **Rules and edge cases:**
  1. Archiving blocks new attempts and edits; the banner says so.
  2. Archived exams restore with one action, logging the restore (ARE-170).
  3. Members keep read access to their results in archived exams.
  4. Archived exams exclude from library defaults but stay searchable with a filter.
  5. Archiving never deletes anything; deletion is separate (TRS-001 rules).
- **Data:** Archive flag with timestamps.
- **API and events:** Exam routes.
- **UI:** Archive actions.
- **Repo placement:** Exam editor; exam library.
- **Dependencies:** ARE-017, ARE-170, TRS-001.
- **Acceptance:**
  - [ ] New attempts blocked (handler test).
  - [ ] Restore works (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-475 Workspace semester rollover

- **Parent / sub-features:** ARE-474.
- **What it does:** a rollover flow archives a term's exams en masse with a summary of what will archive and what stays active.
- **Rules and edge cases:**
  1. The preview lists per-exam attempt counts and last-activity dates.
  2. Rollover never touches in-progress attempts; they list as blockers with options (extend or force-close with stated consequences).
  3. The flow names the term in free text for history.
  4. Rollover runs offline and syncs as one batch operation.
  5. Undo within the session restores the pre-rollover state exactly.
- **Data:** Rollover batch rows.
- **API and events:** Workspace routes.
- **UI:** Rollover flow.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-474.
- **Acceptance:**
  - [ ] Blockers listed (unit test).
  - [ ] Undo exact (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-476 Long-term results export

- **Parent / sub-features:** ARE-370.
- **What it does:** before archiving or at term end, teachers export results archives: per-learner score lines, attempt metadata, no evidence bundles unless chosen.
- **Rules and edge cases:**
  1. The export states its scope (scores vs full evidence) before generating.
  2. Formats are the standard export set (ARE-370) plus a print-friendly summary.
  3. Exports name the workspace, term and generation time.
  4. Member-side export of their own results stays available after archiving (ARE-475).
  5. Exports never include other workspaces' data.
- **Data:** Export files.
- **API and events:** Exam routes; files.
- **UI:** Export flow.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-370, ARE-468, ARE-474, ARE-475.
- **Acceptance:**
  - [ ] Scope honored (unit test).
  - [ ] Member export post-archive (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-477 Storage reclamation for old exams

- **Parent / sub-features:** ARE-474.
- **What it does:** archived exams offer media offload: packs delete locally while results and structure stay, freeing space with numbers shown.
- **Rules and edge cases:**
  1. The offload screen shows reclaimable size per exam before acting.
  2. Offloaded exams re-download on demand if the share still exists; the state shows honestly.
  3. Offload never touches self-owned content the learner still studies from.
  4. The storage screen (STG-001) reflects offload immediately.
  5. Offload events log for support (ARE-170 pattern).
- **Data:** Offload state per exam.
- **API and events:** Exam routes; storage routes.
- **UI:** Offload flow.
- **Repo placement:** Workspaces; settings; storage.
- **Dependencies:** ARE-474, STG-001, TTL-005.
- **Acceptance:**
  - [ ] Size math correct (unit test).
  - [ ] Re-download path (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-478 Graduation and leaving flows

- **Parent / sub-features:** ARE-474.
- **What it does:** when a learner leaves a workspace, their results export offers automatically and their data handling follows the stated retention.
- **Rules and edge cases:**
  1. The leaving flow states exactly what the teacher keeps (score lines) and what deletes (per workspace policy, ARE-292).
  2. The learner's personal copies of their results live in their history, independent of the workspace.
  3. Self-exam content never touches workspace retention.
  4. The flow completes offline with queued notifications.
  5. Rejoining a workspace never restores deleted personal data; copy says so.
- **Data:** Leaving event rows.
- **API and events:** Workspace routes.
- **UI:** Leaving flow.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-292, ARE-475, ARE-476.
- **Acceptance:**
  - [ ] Export offered (handler test).
  - [ ] Personal history intact (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-479 Retention policy surface

- **Parent / sub-features:** ARE-472.
- **What it does:** one screen per workspace lists every retention window (evidence, disputes, archived exams, channels) in plain words.
- **Rules and edge cases:**
  1. Each window shows its value, where it is configured, and what happens at expiry.
  2. Defaults mark as `proposal` where the product has not finalized them.
  3. The screen links each configuring surface directly.
  4. Members see a learner-scoped version covering their data only.
  5. The screen renders offline from synced config.
- **Data:** Computed from config rows.
- **API and events:** Workspace routes.
- **UI:** Retention screen.
- **Repo placement:** Workspaces; settings.
- **Dependencies:** ARE-292, ARE-472, ARE-474.
- **Acceptance:**
  - [ ] All windows listed (UI test).
  - [ ] Learner scope correct (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
