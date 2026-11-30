# 16.35 Release readiness and rollout

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover release gates, dogfood, staged rollout, migrations, client compatibility, limits and backup. Core native work is 16.3.

### HLT-001 Release readiness checklist

- **Parent / sub-features:** HLT-000 readiness. Children HLT-002 to HLT-008.
- **What it does:** A single checklist gates a release across accessibility, privacy, offline and performance.
- **Rules and edge cases:**
  1. Sections link to AXR, LKS, ONM and perf checklists.
  2. Each item has an owner role.
  3. A release label needs all sections done.
  4. Skipped items need a written reason.
  5. The checklist is a markdown file per release.
  6. Only run checks are marked done.
- **Data:** files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/readiness.ts` (new), tests `packages/core/tests/readiness.test.ts` (new)
- **Dependencies:** AXR-008, LKS-008, ONM-008
- **Acceptance:**
  - [ ] Sections linked.
  - [ ] Owner roles.
  - [ ] Reasons for skips.
  - [ ] Honest marks.
- **Test plan:** dry run.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-002 Dogfood program

- **Parent / sub-features:** HLT-001.
- **What it does:** A small group uses pre release builds with a feedback form and a known issue list.
- **Rules and edge cases:**
  1. Builds are labeled pre release.
  2. Feedback form needs no account.
  3. Known issues are listed in the build notes.
  4. Rollback is documented.
  5. Crash logs follow LOG-003.
  6. The group size is open (unverified).
- **Data:** none.
- **API and events:** none.
- **UI:** a feedback link.
- **Repo placement:** `packages/core/src/release/dogfood.ts` (new), tests `packages/core/tests/dogfood.test.ts` (new)
- **Dependencies:** AXR-004
- **Acceptance:**
  - [ ] Pre release label.
  - [ ] Notes list issues.
  - [ ] Rollback documented.
  - [ ] No account form.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-003 Staged rollout

- **Parent / sub-features:** HLT-001.
- **What it does:** Releases roll out in stages with a stop rule.
- **Rules and edge cases:**
  1. Stages: 5, 25, 100 percent (proposal).
  2. Stop rule based on crash reports and sync errors.
  3. Rollout state is visible to the team.
  4. A stop reverts the stage.
  5. User data formats are backward compatible for one version.
  6. Only free tooling is used.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/staged.ts` (new), tests `packages/core/tests/staged.test.ts` (new)
- **Dependencies:** UPD-001
- **Acceptance:**
  - [ ] Three stages.
  - [ ] Stop rule.
  - [ ] Compatible formats.
  - [ ] Free tooling.
- **Test plan:** process.
- **Sources:** store rollout features differ per platform (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-004 Data migration safety

- **Parent / sub-features:** HLT-001.
- **What it does:** Every migration is reversible or has a backup step, and is tested on copies.
- **Rules and edge cases:**
  1. Migration numbers are placeholders until assigned.
  2. Each has up and down or a backup note.
  3. Tested on a copy of a large fixture.
  4. Locks are short.
  5. Migration failures leave the app usable on the old data.
  6. Order is documented.
- **Data:** migration files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/migrations.ts` (new), tests `packages/core/tests/migrations.test.ts` (new)
- **Dependencies:** HLT-001
- **Acceptance:**
  - [ ] Up and down or backup.
  - [ ] Tested on copy.
  - [ ] Failure safe.
  - [ ] Order documented.
- **Test plan:** CI.
- **Sources:** migration numbers undecided per LANES.md (read).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-005 Compatibility window for old clients

- **Parent / sub-features:** HLT-001.
- **What it does:** The server accepts older client versions for a stated window and tells users to update.
- **Rules and edge cases:**
  1. Window is 90 days (proposal).
  2. Old clients see an update notice.
  3. Unknown fields are ignored and kept.
  4. Blocked versions explain why.
  5. Notices follow SWC-006 style.
  6. Offline clients sync later.
- **Data:** version table.
- **API and events:** `GET /api/version`.
- **UI:** an update notice.
- **Repo placement:** `packages/core/src/release/compat.ts` (new), tests `packages/core/tests/compat.test.ts` (new)
- **Dependencies:** WNM-006
- **Acceptance:**
  - [ ] Window stated.
  - [ ] Notice shown.
  - [ ] Unknown fields kept.
  - [ ] Offline sync later.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-006 Known limits page

- **Parent / sub-features:** HLT-001.
- **What it does:** A page lists known limits openly: file sizes, counts and unsupported items.
- **Rules and edge cases:**
  1. Generated from constants.
  2. Updated per release.
  3. Plain language.
  4. Both languages.
  5. Links from errors.
  6. No promise beyond tested values.
- **Data:** generated.
- **API and events:** none.
- **UI:** a limits page.
- **Repo placement:** `packages/core/src/release/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** RLS-005
- **Acceptance:**
  - [ ] Generated.
  - [ ] Plain.
  - [ ] Both languages.
  - [ ] Tested values only.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-007 Backup and restore of user data

- **Parent / sub-features:** HLT-001.
- **What it does:** A user can back up all data to a file and restore it on a new install.
- **Rules and edge cases:**
  1. Backup is a single file under chosen size.
  2. Restore validates and previews.
  3. Restore never overwrites without confirm.
  4. Passwords are not stored in the file.
  5. Format has a version.
  6. Attachments are included by choice.
- **Data:** backup file.
- **API and events:** none.
- **UI:** a backup page.
- **Repo placement:** `packages/core/src/release/backup.ts` (new), tests `packages/core/tests/backup.test.ts` (new)
- **Dependencies:** FDV-008, STL-003
- **Acceptance:**
  - [ ] Single file.
  - [ ] Validates.
  - [ ] Confirm before overwrite.
  - [ ] No passwords.
- **Test plan:** round trip.
- **Sources:** backup encryption choice open (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HLT-008 Readiness evidence table

- **Parent / sub-features:** HLT-001.
- **What it does:** A table lists each readiness item, state, and where verified.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Files and runs cited.
  3. Updated per batch.
  4. Open items have steps.
  5. No state without evidence.
  6. Kept in the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/evidence.ts` (new), tests `packages/core/tests/evidence.test.ts` (new)
- **Dependencies:** HLT-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Cited.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
