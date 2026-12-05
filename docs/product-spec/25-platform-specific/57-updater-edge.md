# 25. Platform specific: updater failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per updater failure mode. Updater basics live in 07-native-updater; these entries cover download, signature, deferral and rollback failures.

### PLAT-586 Update download failures

- **Parent / sub-features:** 07-native-updater.
- **What it does:** Interrupted or corrupted update downloads.
- **Rules and edge cases:**
  1. Downloads resume from partial state after interruption (new rule).
  2. Corrupted downloads (hash mismatch) discard and re-fetch once, then surface an error (new rule).
  3. Download failures never affect the running version (new rule).
  4. Metered connections defer background downloads per LSYN-080-style rules (new rule).
- **Data:** Partial download state.
- **API and events:** Update events.
- **UI:** Update error state.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** 07-native-updater entries.
- **Acceptance:**
  - [ ] Interrupted downloads resume; corrupt ones refetch once.
- **Test plan:** Network fault injection during download.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.

### PLAT-587 Signature and integrity failures

- **Parent / sub-features:** PLAT-586.
- **What it does:** Updates that fail verification.
- **Rules and edge cases:**
  1. Signature failure refuses the update and logs the event; no retry with the same artifact (new rule).
  2. Verification failures never auto-download alternates; the next check fetches fresh metadata (new rule).
  3. Failures alert through diagnostics, not user-facing alarm copy (new rule).
  4. The signing chain follows 18-signing-and-distribution (new rule).
- **Data:** Failure records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** PLAT-586, 18-signing-and-distribution entries.
- **Acceptance:**
  - [ ] Bad signatures never install.
- **Test plan:** Tampered artifact test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-588 Update deferral and snoozing

- **Parent / sub-features:** PLAT-586.
- **What it does:** Users postponing updates.
- **Rules and edge cases:**
  1. Updates can be deferred; the deferral UX and limits follow 07-native-updater (new rule).
  2. Security updates escalate per policy after the deferral window (proposal 7 days) (new rule).
  3. Deferral state persists across restarts (new rule).
  4. Enterprise policy can disable deferral (23-enterprise-policy) (new rule).
- **Data:** Deferral state.
- **API and events:** None.
- **UI:** Defer prompts.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** PLAT-586, 23-enterprise-policy entries.
- **Acceptance:**
  - [ ] Deferral works and expires per policy.
- **Test plan:** Defer window boundary tests.
- **Sources:** Window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt copy localized.

### PLAT-589 Updates while offline

- **Parent / sub-features:** PLAT-586.
- **What it does:** Update checks with no connectivity.
- **Rules and edge cases:**
  1. Offline update checks fail silently; the next check happens on reconnect (new rule).
  2. A downloaded-but-uninstalled update installs offline on schedule (new rule).
  3. Offline never rolls back or downgrades (aligns with PLAT-504) (new rule).
  4. Check failures log counts only (new rule).
- **Data:** Staged update.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** PLAT-504, PLAT-586.
- **Acceptance:**
  - [ ] Offline periods never break update state.
- **Test plan:** Offline soak with staged update.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-590 Delta update fallback

- **Parent / sub-features:** PLAT-586.
- **What it does:** When a delta update cannot apply.
- **Rules and edge cases:**
  1. Delta failure falls back to the full download automatically (unverified updater framework support) (new rule).
  2. Fallback counts toward the same download failure rules (PLAT-586) (new rule).
  3. Delta eligibility checks version lineage before applying (new rule).
  4. Fallback events log for diagnostics (new rule).
- **Data:** Update lineage.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** PLAT-586.
- **Acceptance:**
  - [ ] Delta failures complete via full download.
- **Test plan:** Broken delta application.
- **Sources:** Framework support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-591 Update telemetry and honesty

- **Parent / sub-features:** PLAT-586.
- **What it does:** What update telemetry records.
- **Rules and edge cases:**
  1. Update telemetry records versions, durations and outcomes, no personal data (aligns with LSYN-040) (new rule).
  2. Failure telemetry includes the failure class, never payloads (new rule).
  3. Opt-out silences update telemetry (LSYN-144) (new rule).
  4. Telemetry drives rollout decisions in 36-rollout of folder 26 style processes (new rule).
- **Data:** Update metrics.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** LSYN-144, PLAT-586.
- **Acceptance:**
  - [ ] Telemetry stays impersonal.
- **Test plan:** Telemetry capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-592 Forced update paths

- **Parent / sub-features:** PLAT-588.
- **What it does:** Updates that cannot be deferred.
- **Rules and edge cases:**
  1. Forced updates apply only to critical security fixes, decided in the release process (new rule).
  2. Forced updates still install at a safe point: not mid-edit, not mid-pairing (new rule).
  3. The forced path explains why in plain words (new rule).
  4. Enterprise policy can schedule forced updates within its own window (23-enterprise-policy) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Forced update notice.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** PLAT-588.
- **Acceptance:**
  - [ ] Forced updates never interrupt work.
- **Test plan:** Forced update simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-593 Update server compromise response

- **Parent / sub-features:** PLAT-587.
- **What it does:** If the update infrastructure is compromised.
- **Rules and edge cases:**
  1. Signing keys are offline; server compromise alone cannot produce valid updates (aligns with 18-signing-and-distribution) (new rule).
  2. Key compromise triggers the revocation and re-signing runbook (documented in release docs) (new rule).
  3. Clients pin expected signing keys; unexpected keys fail verification per PLAT-587 (new rule).
  4. The runbook is rehearsed at least annually (proposal) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release process docs (`unknown`).
- **Dependencies:** PLAT-587.
- **Acceptance:**
  - [ ] Runbook exists and is rehearsed.
- **Test plan:** Runbook rehearsal record.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
