# 26. Local sync: testing hooks edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per testing-infrastructure failure mode. Testing hooks basics live in 20-testing-hooks; these entries cover isolation, determinism and fidelity of the test rigs themselves.

### DISC-168 Test hooks never ship to production

- **Parent / sub-features:** 20-testing-hooks.
- **What it does:** Keeping test-only paths out of release builds.
- **Rules and edge cases:**
  1. Test hooks compile out of release builds; a CI gate greps for hook symbols in release artifacts (new rule).
  2. Runtime flags that enable hooks exist only in debug and internal builds (new rule).
  3. A hook found reachable in production is a release-blocking bug (new rule).
  4. Hook inventory is documented in 20-testing-hooks and audited per release (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Build configuration (`unknown`).
- **Dependencies:** 20-testing-hooks entries.
- **Acceptance:**
  - [ ] CI gate proves hooks absent in release.
- **Test plan:** This entry is the gate.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-169 Test rig determinism

- **Parent / sub-features:** DISC-168.
- **What it does:** Same test, same result, every run.
- **Rules and edge cases:**
  1. All rig randomness seeds from a recorded seed; failures replay from the seed (aligns with LSYN-110) (new rule).
  2. Wall-clock dependence is banned in sync tests; clocks are injected (aligns with LSYN-085) (new rule).
  3. Network simulation uses scripted loss and latency, not live conditions (new rule).
  4. Flaky tests are quarantined and tracked, never re-run until green by luck (new rule).
- **Data:** Seeds and scripts.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/tests/` (`unknown`).
- **Dependencies:** LSYN-085, LSYN-110, DISC-168.
- **Acceptance:**
  - [ ] Every failure replays deterministically.
- **Test plan:** Seed replay drill per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-170 Simulated network fidelity

- **Parent / sub-features:** DISC-169.
- **What it does:** How honest the network simulation must be.
- **Rules and edge cases:**
  1. The simulator models latency, loss, reordering, partition and MTU clamping (new rule).
  2. Simulator profiles are named and versioned (home wifi, congested cafe, lossy rural) (proposal set) (new rule).
  3. A profile change triggers a full-suite re-run record (new rule).
  4. Real-network spot checks compare simulator results against field telemetry (LSYN-133) (new rule).
- **Data:** Network profiles.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/tests/` network rig (`unknown`).
- **Dependencies:** LSYN-133, DISC-169.
- **Acceptance:**
  - [ ] Profiles reproduce field-observed failures.
- **Test plan:** Field-versus-simulator comparison.
- **Sources:** Profile set is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-171 Fault injection coverage map

- **Parent / sub-features:** DISC-169.
- **What it does:** Knowing which failures are tested and which are not.
- **Rules and edge cases:**
  1. Every failure-mode entry in this folder maps to at least one injection test or an explicit gap note (new rule).
  2. The map lives next to the tests and updates in the same commit as new entries (new rule).
  3. Coverage gaps list in release evidence (37-release-testing) (new rule).
  4. Injection points cover process kill, network fault, disk fault, clock fault and permission loss (new rule).
- **Data:** Coverage map.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/tests/` (`unknown`).
- **Dependencies:** DISC-169.
- **Acceptance:**
  - [ ] Every failure-mode entry has a test or a documented gap.
- **Test plan:** Coverage audit per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-172 Soak test rules

- **Parent / sub-features:** 37-release-testing.
- **What it does:** Long-running stability testing.
- **Rules and edge cases:**
  1. Soak runs last at least 24 hours (proposal) with scripted user activity (new rule).
  2. Memory, handles and disk growth are charted; unbounded growth fails the run (new rule).
  3. Soak rigs include one low-resource device per PLAT-506 class (new rule).
  4. Soak results archive with the release evidence (new rule).
- **Data:** Soak metrics.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI soak rigs (`unknown`).
- **Dependencies:** PLAT-506.
- **Acceptance:**
  - [ ] 24-hour soak shows flat resource curves.
- **Test plan:** This entry is the test plan.
- **Sources:** Duration is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-173 Regression corpus growth

- **Parent / sub-features:** DISC-169.
- **What it does:** Every field failure becomes a test.
- **Rules and edge cases:**
  1. Every confirmed sync bug adds a reproducing test before the fix merges (new rule).
  2. The corpus is organized by the entry ID of the rule that was broken (new rule).
  3. Corpus tests never get deleted; superseded ones mark as such (new rule).
  4. Support-reported failures get minimized test cases within the fix cycle (new rule).
- **Data:** Corpus tests.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/tests/` (`unknown`).
- **Dependencies:** DISC-169.
- **Acceptance:**
  - [ ] No fix merges without its regression test.
- **Test plan:** Review process audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-174 CI failure triage ownership

- **Parent / sub-features:** DISC-169.
- **What it does:** Who investigates red CI.
- **Rules and edge cases:**
  1. Red CI on the spec or sync code stops merges until triaged (new rule).
  2. Flaky-versus-real classification happens within one workday (proposal) (new rule).
  3. Quarantined flakes carry an owner and a fix date (new rule).
  4. Triage decisions record in the test docs (new rule).
- **Data:** Triage records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI configuration (`unknown`).
- **Dependencies:** DISC-169.
- **Acceptance:**
  - [ ] No permanent red or permanent quarantine.
- **Test plan:** Process audit.
- **Sources:** Timeline is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-175 Test data privacy

- **Parent / sub-features:** DISC-169.
- **What it does:** Keeping real user data out of tests.
- **Rules and edge cases:**
  1. Test fixtures use synthetic data only; real user content is banned in the repo and CI (new rule).
  2. Synthetic generators cover RTL text, emoji, huge items and adversarial names (new rule).
  3. Support-shared data minimizes and anonymizes before becoming a fixture (aligns with LSYN-146) (new rule).
  4. Fixture review is part of the test review checklist (new rule).
- **Data:** Synthetic fixtures.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/tests/` fixtures (`unknown`).
- **Dependencies:** LSYN-146, DISC-169.
- **Acceptance:**
  - [ ] No real user data in any fixture.
- **Test plan:** Fixture audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fixtures include Arabic and RTL cases.
