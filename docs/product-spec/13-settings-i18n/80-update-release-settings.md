# 13.80 Update and release settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: UPG-001, UPG-002, UPG-003, UPG-004, UPG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### UPG-001 Update channel choice

- **Parent / sub-features:** SET-001.
- **What it does:** the learner picks the update channel (stable, beta) from the verified updateChannelSchema options; stable is default.
- **Rules and edge cases:**
  1. The picker states what each channel means and how often builds arrive, honestly.
  2. Beta shows a running list of known rough edges, maintained per release.
  3. Channel changes apply to the next update check; no mid-build switching.
  4. The channel validates against the schema (verified updateChannelSchema) before saving.
  5. The choice is per device, stated on screen.
- **Data:** Channel value in settings store.
- **API and events:** Update module.
- **UI:** Channel picker.
- **Repo placement:** Settings; about.
- **Dependencies:** DVO-004, SET-001.
- **Acceptance:**
  - [ ] Invalid channel refused (unit test).
  - [ ] Per-device persistence (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (update verified).
- **Baseline:** [~] channels exist; [ ] picker UI.
- **Arabic and RTL:** Strings are catalog entries.

### UPG-002 Update download policy

- **Parent / sub-features:** UPG-001.
- **What it does:** updates download automatically on Wi-Fi, ask on mobile data, or manual only, per learner choice.
- **Rules and edge cases:**
  1. The picker shows typical update sizes so the choice is informed.
  2. Update endpoints always use HTTPS (verified assertHttps).
  3. A downloaded update waits for a natural point (app restart) and never interrupts sessions or exams (ARE block).
  4. The download resumes across interruptions.
  5. The choice syncs per account.
- **Data:** Policy enum in settings store.
- **API and events:** Update module.
- **UI:** Policy picker.
- **Repo placement:** Settings; about.
- **Dependencies:** OFF-002, UPG-001.
- **Acceptance:**
  - [ ] HTTPS enforced (unit test).
  - [ ] No mid-session interruption (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (update verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### UPG-003 Release notes in app

- **Parent / sub-features:** UPG-001.
- **What it does:** each update shows its release notes in-app, localized, with a per-version archive.
- **Rules and edge cases:**
  1. Notes write for users, not commit logs: what changed, what to try, what was fixed.
  2. The archive lists versions with dates; compareVersions (verified) orders them.
  3. Notes exist in both locales before a release ships; a release without Arabic notes blocks.
  4. A what's-new highlight shows once per version, dismissible.
  5. Notes render offline after the update.
- **Data:** Notes content per version.
- **API and events:** Update module; local content.
- **UI:** Notes screen; highlight.
- **Repo placement:** Settings; about.
- **Dependencies:** TWF-001, UPG-001.
- **Acceptance:**
  - [ ] Version order matches compareVersions (unit test).
  - [ ] Highlight shows once (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (update verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic notes are a release blocker.

### UPG-004 Database migration transparency

- **Parent / sub-features:** UPG-001.
- **What it does:** when an update runs migrations, the update screen lists them by purpose in plain language before restarting into the new version.
- **Rules and edge cases:**
  1. Each migration line states what it changes (adds a table, converts a field) without jargon.
  2. A failed migration keeps the old version working and reports the failure (BKS-003 restore link).
  3. Migration duration shows a progress bar with honest estimates.
  4. The list versions with the release; technical numbers appear in an expandable section.
  5. Migrations never run during exams or active sessions; the updater waits.
- **Data:** Migration metadata per release.
- **API and events:** Update module; database.
- **UI:** Migration screen.
- **Repo placement:** Settings; about; updater.
- **Dependencies:** BKS-003, UPG-001.
- **Acceptance:**
  - [ ] Failure keeps old version (integration test).
  - [ ] Wait-during-session enforced (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (migrations verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### UPG-005 Version and environment info panel

- **Parent / sub-features:** UPG-001.
- **What it does:** the about screen shows version, build, platform, and sync identity fingerprint, with copy-for-support.
- **Rules and edge cases:**
  1. The fingerprint shows as a short hash, labeled as safe to share.
  2. Copy includes the diagnostics scrub (STG-005 rules) when logs attach.
  3. The panel shows the update channel (UPG-001) and last check time.
  4. Checking for updates manually shows its outcome immediately.
  5. The panel exists in both locales.
- **Data:** Build metadata.
- **API and events:** Update module.
- **UI:** About panel.
- **Repo placement:** Settings; about.
- **Dependencies:** STG-005, UPG-001, UPG-002.
- **Acceptance:**
  - [ ] Copy contains version fields (unit test).
  - [ ] Manual check reports outcome (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (update verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
