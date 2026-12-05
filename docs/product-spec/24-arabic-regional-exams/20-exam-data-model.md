# 24.20 Exam data model and versioning (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-210+). Anchors: schema tables `examDates` (verified line 490) and `courseExamAttempts` (verified line 551), `courses` (verified line 355); exam-sim interfaces (verified).

### ARE-210 Exam version model

- **Parent / sub-features:** ARE-127.
- **What it does:** an exam's content is versioned: every publish creates an immutable version attempts bind to.
- **Rules and edge cases:**
  1. Attempts always bind to the version they started on (ARE-020 rule); results stay valid after later edits.
  2. Versions carry a changelog line from the author; empty changelogs are allowed and shown as such.
  3. Draft edits never touch published versions; publishing creates the next version number.
  4. Old versions stay exportable (ARE-189) while the exam exists.
- **Data:** Version rows. New migration, number assigned at implementation.
- **API and events:** Exam routes.
- **UI:** Version list; changelog lines.
- **Repo placement:** Exam authoring; schema migration.
- **Dependencies:** ARE-020, ARE-127, ARE-189.
- **Acceptance:**
  - [ ] An attempt started on version 1 still grades against version 1 after version 2 publishes (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (attempts table verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Changelog strings render bidi-safe.

### ARE-211 Question identity across versions

- **Parent / sub-features:** ARE-210.
- **What it does:** questions keep stable ids across versions so statistics (ARE-142) and confusion data (ARE-144) track the same question over edits.
- **Rules and edge cases:**
  1. Editing a question's text creates a new revision of the same question id; changing its key creates a revision flagged as key-change (ARE-168).
  2. Statistics aggregate over revisions of one id, with a marker when revisions differ.
  3. Deleting a question retires the id; future versions omit it, history keeps it.
  4. Imports (ARE-182) always create new ids, never reuse.
- **Data:** Question id and revision fields. New migration, number assigned at implementation.
- **API and events:** Question routes; stats routes.
- **UI:** Revision markers in stats.
- **Repo placement:** Exam authoring; stats page.
- **Dependencies:** ARE-142, ARE-144, ARE-168, ARE-182, ARE-210.
- **Acceptance:**
  - [ ] Stats for one id span its revisions (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No new strings beyond markers.

### ARE-212 Attempt data retention

- **Parent / sub-features:** ARE-048.
- **What it does:** attempt records follow a retention setting per exam: keep all (default), keep last N, or keep summaries only after a period.
- **Rules and edge cases:**
  1. Keep-last-N deletes full per-answer data of older attempts but keeps their score rows for trends (ARE-146).
  2. Summaries-only converts after the chosen period; the conversion lists what it removes.
  3. Audit trail entries (ARE-170) are kept regardless of retention.
  4. Retention never deletes anything referenced by a dispute (ARE-167) still open.
- **Data:** Retention fields per exam; retention job rows.
- **API and events:** Attempt routes; local job.
- **UI:** Retention picker; conversion report.
- **Repo placement:** Exams area; attempt storage.
- **Dependencies:** ARE-048, ARE-146, ARE-167, ARE-170.
- **Acceptance:**
  - [ ] Retention skips attempts with open disputes (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-213 Exam schema migration safety

- **Parent / sub-features:** ARE-210.
- **What it does:** exam data migrations carry forward-compatibility rules: new fields default safely, old app versions read newer data without crashing.
- **Rules and edge cases:**
  1. Every new exam field ships with a default that old code tolerates; migrations state the default.
  2. Unknown enum values read as their fallback state (for example unknown grading model reads as percentage with a mark).
  3. Migration notes list which app version introduced each change.
  4. Downgrade after migration is unsupported and the backup screen says so (BAK-004).
- **Data:** Migration rows (existing pattern).
- **API and events:** Schema migrations.
- **UI:** Backup screen note.
- **Repo placement:** Schema; `packages/db/src/migrations/` (existing pattern).
- **Dependencies:** ARE-210, BAK-004.
- **Acceptance:**
  - [ ] A fixture row with an unknown enum renders its fallback (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (migrations pattern verified).
- **Baseline:** [~] migration infra exists; [ ] exam-specific rules.
- **Arabic and RTL:** Fallback marks are catalog entries.

### ARE-214 Cross-exam card linkage

- **Parent / sub-features:** ARE-002.
- **What it does:** the same underlying card can serve several exams; edits propagate and per-exam metadata stays separate.
- **Rules and edge cases:**
  1. Card content edits show in every exam using the card from the next version build.
  2. Per-exam metadata (difficulty hint, section placement) stays per exam and never leaks across.
  3. Card scheduling state stays global (one learner, one card state); exam filters only draw from it (ARE-134).
  4. Removing a card from one exam never affects another.
- **Data:** Link rows between cards and exam sections.
- **API and events:** Exam routes; card routes.
- **UI:** Linkage indicators in the editor.
- **Repo placement:** Exam authoring; cards area.
- **Dependencies:** ARE-002, ARE-134, ARE-210.
- **Acceptance:**
  - [ ] An edit propagates to both exams; metadata does not (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indicators are catalog entries.

### ARE-215 Exam data size budget

- **Parent / sub-features:** ARE-086.
- **What it does:** exams carry a size budget for offline use: the pack builder reports size per section and warns over a per-exam budget.
- **Rules and edge cases:**
  1. Budget default 200 MB per exam (`proposal`); the builder lists the heaviest items (media first).
  2. Over-budget packs still build; the warning offers the media-trim action (ARE-093).
  3. Budget state shows on the pack screen (ARE-086 block).
  4. Sizes compute from actual bytes, never estimates.
- **Data:** Size computations; budget field.
- **API and events:** Pack build route.
- **UI:** Budget line; trim action.
- **Repo placement:** Offline packs; media pipeline.
- **Dependencies:** ARE-086, ARE-093, ARE-094.
- **Acceptance:**
  - [ ] A fixture pack reports correct bytes (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes format per FMT-005.
