# 26. Local sync: rollout failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per rollout failure mode. Rollout basics live in 36-rollout; these entries cover halts, rollbacks, flags and communication when a release goes wrong.

### DISC-176 Staged rollout halt criteria

- **Parent / sub-features:** 36-rollout.
- **What it does:** When to stop a rollout.
- **Rules and edge cases:**
  1. Rollout halts on crash-rate or sync-failure-rate breaches of documented thresholds (proposal thresholds per release plan) (new rule).
  2. Halting is one decision away: an on-call owner can halt without a meeting (new rule).
  3. A halted rollout holds at its current cohort; devices already updated stay updated (new rule).
  4. Halt reasons record with metrics snapshots (new rule).
- **Data:** Rollout state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release tooling (`unknown`).
- **Dependencies:** 36-rollout entries.
- **Acceptance:**
  - [ ] Halts happen within one decision cycle.
- **Test plan:** Halt drill per release.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-177 Rollback decision rules

- **Parent / sub-features:** DISC-176.
- **What it does:** Halt versus rollback versus fix-forward.
- **Rules and edge cases:**
  1. Rollback is the choice when the defect corrupts or risks data; fix-forward otherwise (new rule).
  2. Rollback follows PLAT-504 rules: no auto-downgrade of installed clients; rollback means pulling the update and shipping a fixed higher version (new rule).
  3. The decision and its rationale record in the release log (new rule).
  4. Data-format compatibility checks (PLAT-503) gate any rollback path (new rule).
- **Data:** Decision records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release tooling (`unknown`).
- **Dependencies:** DISC-176, PLAT-503, PLAT-504.
- **Acceptance:**
  - [ ] Rollback paths are compatible and rehearsed.
- **Test plan:** Rollback rehearsal.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-178 Feature flag misconfiguration

- **Parent / sub-features:** 36-rollout.
- **What it does:** Flags enabling the wrong thing for the wrong cohort.
- **Rules and edge cases:**
  1. Flag changes are two-person reviewed like code (new rule).
  2. Flag state is auditable: who changed what, when, from what to what (new rule).
  3. A flag accidentally enabling an unfinished feature rolls back by flag, not by release (new rule).
  4. Flags affecting sync protocol require the versioning rules (55-protocol-versioning-edge) (new rule).
- **Data:** Flag audit log.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release tooling (`unknown`).
- **Dependencies:** DISC-176.
- **Acceptance:**
  - [ ] Every flag change is reviewed and auditable.
- **Test plan:** Flag audit review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-179 Rollout communication

- **Parent / sub-features:** DISC-176.
- **What it does:** Telling users what changed.
- **Rules and edge cases:**
  1. User-facing changes ship with localized release notes (new rule).
  2. Breaking changes announce ahead through in-app messaging where possible (new rule).
  3. Rollout halts that affect users (pulled updates) get a plain explanation in support docs (new rule).
  4. Communication never blames users or other vendors (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Release notes, in-app messages.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** DISC-176.
- **Acceptance:**
  - [ ] Every user-visible change has notes.
- **Test plan:** Release checklist audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notes localized including Arabic.

### LSYN-167 Rollout metrics gates

- **Parent / sub-features:** DISC-176.
- **What it does:** Metrics that decide cohort promotion.
- **Rules and edge cases:**
  1. Promotion requires green crash, sync-success and performance metrics per cohort (new rule).
  2. Metrics compare against the previous cohort, not absolute guesses (new rule).
  3. Missing metrics block promotion; no data means no promotion (new rule).
  4. Metrics sources and queries are documented and stable per release (new rule).
- **Data:** Cohort metrics.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release tooling (`unknown`).
- **Dependencies:** DISC-176, LSYN-133.
- **Acceptance:**
  - [ ] Promotion never happens on missing data.
- **Test plan:** Gate dry run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-168 Hotfix process for sync

- **Parent / sub-features:** DISC-177.
- **What it does:** Emergency sync fixes.
- **Rules and edge cases:**
  1. Hotfixes follow the same review and test rules; emergencies shorten calendar time, not rigor (new rule).
  2. A hotfix touches the minimum surface needed (new rule).
  3. Hotfix releases note the incident and link the postmortem (new rule).
  4. Hotfix frequency is a health signal reviewed per quarter (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** DISC-177.
- **Acceptance:**
  - [ ] Hotfixes never skip tests.
- **Test plan:** Process audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-169 Post-rollout review

- **Parent / sub-features:** DISC-176.
- **What it does:** Learning from each rollout.
- **Rules and edge cases:**
  1. Every rollout ends with a short review: what halted, what surprised, what to change (new rule).
  2. Review actions become tracked items, not meeting notes (new rule).
  3. Reviews feed threshold updates for DISC-176 (new rule).
  4. Postmortems are blameless and factual (new rule).
- **Data:** Review records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** DISC-176.
- **Acceptance:**
  - [ ] Every rollout produces tracked learnings.
- **Test plan:** Process audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-170 Rollback data compatibility

- **Parent / sub-features:** DISC-177.
- **What it does:** Data written by a bad version surviving its rollback.
- **Rules and edge cases:**
  1. New data formats are additive or versioned so a pulled release leaves readable data (aligns with PLAT-503) (new rule).
  2. A version that must write incompatible data ships with a documented recovery path before rollout (new rule).
  3. Sync peers on the old version keep working per DISC-145 mixed-version rules (new rule).
  4. Recovery paths are tested in the rollback rehearsal (DISC-177) (new rule).
- **Data:** Format version records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/db/src/` (`unknown`).
- **Dependencies:** DISC-145, DISC-177, PLAT-503.
- **Acceptance:**
  - [ ] Rolled-back releases leave no unreadable data.
- **Test plan:** Rollback rehearsal with real vaults.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
