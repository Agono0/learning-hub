# 17.37 Open formats and folder mirror

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover Markdown folder export, attachments, re-import, JSON schema, format limits, scheduled export, private items and verification. Core capture is 17.1 to 17.16.

### VMR-001 Markdown folder export and mirror

- **Parent / sub-features:** VMR-000 open formats. Children VMR-002 to VMR-008.
- **What it does:** Captures and notes can export to a folder of Markdown files, optionally kept up to date as a one way mirror.
- **Rules and edge cases:**
  1. Folder chosen with the OS picker.
  2. One file per note with front matter for tags and dates.
  3. Mirror runs on request or on a schedule.
  4. Deleted notes are moved to a trash folder in the mirror, not erased.
  5. Never reads the folder back unless the user starts an import.
  6. Filenames are safe on all platforms.
- **Data:** mirror state.
- **API and events:** event `capture.mirror_run`.
- **UI:** a mirror setting.
- **Repo placement:** `packages/core/src/capture/mirror.ts` (new), tests `packages/core/tests/mirror.test.ts` (new)
- **Dependencies:** FDV-008, HLT-007
- **Acceptance:**
  - [ ] Markdown per note.
  - [ ] Front matter.
  - [ ] Trash folder.
  - [ ] Safe filenames.
- **Test plan:** fixture export.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** filenames keep Arabic text and avoid reserved characters.

### VMR-002 Attachment layout in exports

- **Parent / sub-features:** VMR-001.
- **What it does:** Attachments export beside notes with stable names and relative links.
- **Rules and edge cases:**
  1. Folder per note or shared attachments folder by choice.
  2. Names include a short id.
  3. Links are relative.
  4. Large attachments can be skipped.
  5. Hash recorded.
  6. Round trip works.
- **Data:** export manifest.
- **API and events:** none.
- **UI:** an export option.
- **Repo placement:** `packages/core/src/capture/export-attachments.ts` (new), tests `packages/core/tests/export-attachments.test.ts` (new)
- **Dependencies:** VMR-001
- **Acceptance:**
  - [ ] Layout choices.
  - [ ] Relative links.
  - [ ] Skip large.
  - [ ] Round trip.
- **Test plan:** round trip.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VMR-003 Import from the Markdown folder

- **Parent / sub-features:** VMR-001.
- **What it does:** A folder of Markdown can be imported or re-imported with a diff preview.
- **Rules and edge cases:**
  1. Match by id in front matter.
  2. New files become captures.
  3. Changed files show a diff.
  4. Nothing overwrites without confirm.
  5. Conflicts keep both.
  6. Preview counts.
- **Data:** import job.
- **API and events:** event `capture.folder_imported`.
- **UI:** a diff preview.
- **Repo placement:** `packages/core/src/capture/folder-reimport.ts` (new), tests `packages/core/tests/folder-reimport.test.ts` (new)
- **Dependencies:** RLS-007, HND-004
- **Acceptance:**
  - [ ] Match by id.
  - [ ] Diff.
  - [ ] Confirm.
  - [ ] Keep both.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VMR-004 JSON export schema

- **Parent / sub-features:** VMR-001.
- **What it does:** A documented JSON schema covers captures, notes, sources, tags and links.
- **Rules and edge cases:**
  1. Schema versioned.
  2. Ids stable.
  3. Dates ISO.
  4. Binary data referenced by path.
  5. Schema file in the repo.
  6. Validation test.
- **Data:** schema file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/json-schema.ts` (new), tests `packages/core/tests/json-schema.test.ts` (new)
- **Dependencies:** FDV-008
- **Acceptance:**
  - [ ] Versioned.
  - [ ] Stable ids.
  - [ ] Validation.
  - [ ] In repo.
- **Test plan:** schema test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VMR-005 Open format promise and limits

- **Parent / sub-features:** VMR-001.
- **What it does:** A page states which data leaves in open formats and what does not (for example ink uses SVG, not full fidelity).
- **Rules and edge cases:**
  1. Lists each data type and format.
  2. States fidelity limits.
  3. Updated with releases.
  4. No lock in claims beyond tested exports.
  5. Linked from export dialogs.
  6. Both languages.
- **Data:** static.
- **API and events:** none.
- **UI:** a formats page.
- **Repo placement:** `packages/core/src/capture/formats-page.ts` (new), tests `packages/core/tests/formats-page.test.ts` (new)
- **Dependencies:** INX-001
- **Acceptance:**
  - [ ] Lists types.
  - [ ] Limits stated.
  - [ ] Updated.
  - [ ] Both languages.
- **Test plan:** content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VMR-006 Scheduled exports

- **Parent / sub-features:** VMR-001.
- **What it does:** A scheduled export writes a dated backup file to a chosen folder.
- **Rules and edge cases:**
  1. Weekly default option off.
  2. Keep last N files.
  3. Notifications only on failure.
  4. Runs when the app is open or by OS where allowed.
  5. Size shown.
  6. Folder missing shows an error.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a schedule setting.
- **Repo placement:** `packages/core/src/capture/scheduled-export.ts` (new), tests `packages/core/tests/scheduled-export.test.ts` (new)
- **Dependencies:** HLT-007
- **Acceptance:**
  - [ ] Off default.
  - [ ] Keep N.
  - [ ] Failure notice.
  - [ ] Folder error.
- **Test plan:** unit.
- **Sources:** background run limits per OS (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VMR-007 Export of private and locked items

- **Parent / sub-features:** VMR-001.
- **What it does:** Locked and local only items are excluded from exports unless the user includes them after unlocking.
- **Rules and edge cases:**
  1. Excluded by default.
  2. Include needs unlock.
  3. Export file says what was excluded by count.
  4. Encrypted export is out of scope unless added (open).
  5. Mirror obeys the same rule.
  6. Test with locked fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** an include option.
- **Repo placement:** `packages/core/src/capture/export-private.ts` (new), tests `packages/core/tests/export-private.test.ts` (new)
- **Dependencies:** LKS-003, CLN-002
- **Acceptance:**
  - [ ] Excluded default.
  - [ ] Unlock to include.
  - [ ] Count stated.
  - [ ] Mirror same.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VMR-008 Export verification

- **Parent / sub-features:** VMR-001.
- **What it does:** After export, a check counts items and files and compares with the source.
- **Rules and edge cases:**
  1. Counts per type.
  2. Mismatches listed.
  3. Check runs in the background.
  4. Result stored in the log.
  5. Skipped items explained.
  6. Re run option.
- **Data:** result.
- **API and events:** none.
- **UI:** a result card.
- **Repo placement:** `packages/core/src/capture/export-verify.ts` (new), tests `packages/core/tests/export-verify.test.ts` (new)
- **Dependencies:** VMR-001
- **Acceptance:**
  - [ ] Counts.
  - [ ] Mismatches listed.
  - [ ] Background.
  - [ ] Re run.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
