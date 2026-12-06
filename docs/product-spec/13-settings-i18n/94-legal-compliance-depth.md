# 13.94 Legal and compliance depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LGL-001, LGL-002, LGL-003, LGL-004, LGL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LGL-001 In-app legal documents

- **Parent / sub-features:** ABT-005.
- **What it does:** terms, privacy policy and license list render in-app from bundled copies with version and date stamps.
- **Rules and edge cases:**
  1. Each document shows its version and effective date at the top.
  2. Updates to documents note the change in the release notes (UPG-003) and on the document screen.
  3. Documents ship in both locales; untranslated documents state their status (EDT-002 pattern).
  4. The license list (SRC-003) lives here with search.
  5. Documents render offline.
- **Data:** Bundled document assets.
- **API and events:** Local.
- **UI:** Legal screens.
- **Repo placement:** Settings; about.
- **Dependencies:** ABT-005, EDT-002, SRC-003, UPG-003.
- **Acceptance:**
  - [ ] Version stamps visible (UI test).
  - [ ] Offline render (UI test).
- **Test plan:** UI.
- **Sources:** Repo code; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic copies required before claiming locale coverage.

### LGL-002 Consent records

- **Parent / sub-features:** LGL-001.
- **What it does:** each consent (AI, contact access, backup relays) records what was accepted, when, and the document version at the time.
- **Rules and edge cases:**
  1. The records list in Settings under privacy-adjacent legal screens, read-only to the learner.
  2. Withdrawing consent records the withdrawal with its date.
  3. Records export with the backup export (BKS block).
  4. The list states that records prove the app's own state, nothing about the learner to others.
  5. Records delete only with the account-level deletion path (PRV lane's rules govern scope).
- **Data:** Consent record rows.
- **API and events:** Settings routes.
- **UI:** Consent records list.
- **Repo placement:** Settings; legal.
- **Dependencies:** AIF-002, BKS-003, LGL-001.
- **Acceptance:**
  - [ ] Withdrawal recorded (handler test).
  - [ ] Export covers records (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LGL-003 Age-appropriate defaults

- **Parent / sub-features:** LGL-001.
- **What it does:** learners who state they are minors get default-off social surfaces (leagues, shares) with the defaults explained.
- **Rules and edge cases:**
  1. Age is self-stated, never verified; the flow says so honestly.
  2. A stated minor can still turn surfaces on; the flow notes a guardian conversation is encouraged.
  3. Changing the age statement re-offers the defaults without forcing them.
  4. The setting never gates learning features, only social exposure.
  5. The statement syncs and can be removed at any time.
- **Data:** Age-statement row.
- **API and events:** Settings routes.
- **UI:** Defaults screen.
- **Repo placement:** Settings; legal; onboarding-adjacent.
- **Dependencies:** LGL-001, XPL-002.
- **Acceptance:**
  - [ ] Defaults apply on statement (UI test).
  - [ ] Learning features ungated (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LGL-004 Region-specific disclosure strings

- **Parent / sub-features:** LGL-001.
- **What it does:** where a region requires specific disclosures (for example data-residency notes), the legal screens show them per the learner's region setting.
- **Rules and edge cases:**
  1. Disclosure strings are content, localized like any catalog entry, maintained per region.
  2. Missing regional strings fall back to the base text and state that fact.
  3. The screen lists which regions have specific disclosures.
  4. No disclosure claims a legal determination; wording stays informational.
  5. Regional strings update with document versions (LGL-001).
- **Data:** Regional string bundles.
- **API and events:** Locale service; local.
- **UI:** Legal screens.
- **Repo placement:** Settings; legal.
- **Dependencies:** ARE-042, LAN-001, LGL-001.
- **Acceptance:**
  - [ ] Fallback stated (UI test).
  - [ ] Region list renders (UI test).
- **Test plan:** UI.
- **Sources:** Our design; legal wording is a content task at implementation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic regional variants required.

### LGL-005 Open-source license compliance

- **Parent / sub-features:** SRC-003.
- **What it does:** the app ships under its license; the legal screens state the license, link the source, and list bundled third-party licenses.
- **Rules and edge cases:**
  1. The statement names the app's license version exactly as the repo declares it.
  2. The source link opens the repository, kept current in one constant.
  3. Third-party licenses match shipped packages, verified in CI (SRC-003).
  4. The screen states that content made with the app belongs to the learner under the terms in LGL-001.
  5. License text ships in the app's bundle, not fetched.
- **Data:** License assets; package manifest.
- **API and events:** Local.
- **UI:** License screens.
- **Repo placement:** Settings; about; legal.
- **Dependencies:** ABT-005, LGL-001, SRC-003.
- **Acceptance:**
  - [ ] Third-party list matches manifest (CI test).
  - [ ] License constant current (CI test).
- **Test plan:** CI.
- **Sources:** Repo code; package manifest.
- **Baseline:** [~] license exists in repo; [ ] in-app screens.
- **Arabic and RTL:** License texts stay in original language with Arabic summaries (`proposal`).
