# 24.45 Exam import and export depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-373+). Anchors: export ARE-252, hub deck JSON (verified `parseHubDeckJson`), Anki formats (verified `anki.ts`, `anki-export.ts`), archive limits (verified `archive-limits.ts`).

### ARE-373 Exam package format

- **Parent / sub-features:** ARE-252.
- **What it does:** an exam exports as one package: questions, rubrics, media references, settings and a manifest, versioned like the offline packet (ARE-301).
- **Rules and edge cases:**
  1. The manifest lists counts per section, the format version and the exporting app version.
  2. Media embeds or references by id, exporter's choice with size shown (STG rules).
  3. The package validates on write: every media reference resolves or the export reports the gap.
  4. The format is documented in the repo and linked from help (HLP block).
  5. Packages open in the exam editor for review before any publish.
- **Data:** Package schema, new migration, number assigned at implementation.
- **API and events:** Export route; exam routes.
- **UI:** Export flow.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-252, ARE-301, HLP-001.
- **Acceptance:**
  - [ ] Manifest counts match content (unit test).
  - [ ] Broken media reference reported (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (anki-export, archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Manifest machine-readable; UI copy localizes.

### ARE-374 Exam import with mapping review

- **Parent / sub-features:** ARE-373.
- **What it does:** importing a package or a supported external format maps fields explicitly: question types, marks, rubrics, with a per-item review screen.
- **Rules and edge cases:**
  1. Unmappable items list with reasons (unsupported type, missing answer) and import-skipped or import-as-draft choices.
  2. The import never publishes; everything lands as drafts (ARE-190 states).
  3. Duplicate question detection follows DTA-003 normalization.
  4. The summary reports imported, skipped and drafted counts per section.
  5. Import runs offline for local files.
- **Data:** Import batch rows (DTA-001 pattern).
- **API and events:** Import routes; exam routes.
- **UI:** Mapping review.
- **Repo placement:** Exams area; import.
- **Dependencies:** ARE-190, ARE-373, DTA-001, DTA-003.
- **Acceptance:**
  - [ ] Nothing imports as published (handler test).
  - [ ] Skip reasons listed per item (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (parseHubDeckJson verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content imports bidi-safe with normalization per ARB rules.

### ARE-375 Question bank reuse across exams

- **Parent / sub-features:** ARE-373.
- **What it does:** a workspace question bank holds questions reusable across its exams; editing a bank question offers update-everywhere or fork.
- **Rules and edge cases:**
  1. Each exam question linked to the bank shows its link state: synced, forked, stale.
  2. Update-everywhere lists the affected exams before applying.
  3. Bank questions carry usage counts per exam.
  4. Removing a bank question never removes it from exams; links convert to local copies with a notice.
  5. The bank supports tags (TAG block) and search (SRH block).
- **Data:** Bank rows with link state.
- **API and events:** Exam routes.
- **UI:** Question bank; link states.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-190, ARE-373, SRH-001, TAG-001.
- **Acceptance:**
  - [ ] Removal converts links safely (handler test).
  - [ ] Update-everywhere preview accurate (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-376 Bulk question entry

- **Parent / sub-features:** ARE-373.
- **What it does:** teachers paste structured text (question, options, answer per line, documented format) to create many questions at once.
- **Rules and edge cases:**
  1. The format documentation lives in the flow itself with examples, not only in help.
  2. Parse errors report line numbers and the offending text, and import nothing until clean or per-line skipped.
  3. Arabic text pastes with direction preserved; mixed lines stay bidi-safe.
  4. The bulk flow caps at 500 questions per paste (`proposal`) with the cap stated.
  5. Created questions land as drafts for review (ARE-374 rules).
- **Data:** Question rows via batch.
- **API and events:** Exam routes.
- **UI:** Bulk paste flow.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-190, ARE-374.
- **Acceptance:**
  - [ ] Error lines reported with numbers (unit test).
  - [ ] Draft-only landing (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic paste is the primary case.

### ARE-377 Export format compatibility notes

- **Parent / sub-features:** ARE-373.
- **What it does:** each export format carries an honest compatibility note: what other tools can read it and what they lose.
- **Rules and edge cases:**
  1. Notes name format versions and are marked [unverified] where third-party behavior is described without a fetched source.
  2. The notes live in the export flow, not only help.
  3. Where a format cannot carry rubrics or media, the note says so before export.
  4. The note text versions with the app and updates fail CI when formats change.
  5. Both locales ship the notes.
- **Data:** Note strings per format.
- **API and events:** Export route.
- **UI:** Compatibility notes.
- **Repo placement:** Exams area; export.
- **Dependencies:** ARE-252, ARE-373.
- **Acceptance:**
  - [ ] Note present per format (UI test).
  - [ ] CI fails on format drift (CI test).
- **Test plan:** UI; CI.
- **Sources:** Repo code (formats verified); third-party behavior [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes are catalog entries.

### ARE-378 Exam version history

- **Parent / sub-features:** ARE-373.
- **What it does:** published exams keep a version history: each publish stores a snapshot summary (question count, marks, key changes) with restore.
- **Rules and edge cases:**
  1. Snapshots store summaries plus full question data; media references point at existing media.
  2. Restore creates a new draft; it never overwrites the published exam directly.
  3. Attempts always reference the version they ran against; results stay interpretable (ARE-282).
  4. The history lists versions with dates and change summaries the teacher writes.
  5. History prunes to the last 20 versions (`proposal`) with the rule shown.
- **Data:** Version rows per exam.
- **API and events:** Exam routes.
- **UI:** History list; restore flow.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-190, ARE-282, ARE-373.
- **Acceptance:**
  - [ ] Attempt-to-version link intact (unit test).
  - [ ] Restore creates draft only (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-379 Exam duplication and cross-workspace copy

- **Parent / sub-features:** ARE-373.
- **What it does:** duplicating an exam copies everything into the same workspace; copying to another workspace re-scopes shares and resets attempt data.
- **Rules and edge cases:**
  1. The copy flow states what resets: attempts, results, share links, channel listings.
  2. Rubric templates and bank links (ARE-375) re-point to the target workspace's bank.
  3. The copy lands as a draft with the name marked as a copy until renamed.
  4. Copying across workspaces requires the teacher role in both (ARE-367).
  5. The original exam is untouched and the audit trail records the copy.
- **Data:** New exam rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Copy flow.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-170, ARE-190, ARE-367, ARE-375.
- **Acceptance:**
  - [ ] Attempt data absent in copy (handler test).
  - [ ] Role check enforced (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
