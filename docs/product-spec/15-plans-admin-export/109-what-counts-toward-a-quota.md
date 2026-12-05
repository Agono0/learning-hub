# 15.109 What counts toward a quota

**Status:** reachable - `packages/core/src/usage/start-line.ts` exists and the import graph reaches it; `packages/core/tests/quota-start-line.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `0efface9` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the question behind every usage dispute, sketched as PLN-021 in `01-plan-limits-admin-export.md`: when the meter ticks, and specifically whether failed work costs the workspace. The sketch stays where it is and keeps its id; this file states the counting edges in full. The meter contract is `03-usage-metering.md` (USE-001's family); automation failure handling is `../14-forms-sites-automations/05-automation-engine.md` (AUE-005); API quota visibility is API-022's family; the limit table is `02-entitlements-and-plan-limits.md` (ENT-001's family).

- USE-001 rule 2 already requires each meter's counting rule as prose and a function checked against each other; this file fixes the answers for the edges where a person would feel cheated, so the prose is written once and the function matches it.

### QCT-001 A unit of work counts when it started, never when it was merely asked for

- **Parent / sub-features:** PLN-021's family. Children QCT-001.1 (the start line), QCT-001.2 (per-meter table).
- **What it does:** Each action-shaped meter counts a unit at the moment the work actually begins, and the per-meter table below is the stated answer shown anywhere the limit is explained, because "you were charged for work that never ran" is the one quota complaint no explanation survives.
- **Rules and edge cases:**
  - 1. An automation run counts when its first action starts; a run refused before starting - quota already reached, rule disabled, trigger rejected - never counts, and the run history shows the refusal with no meter movement, tying to AUE-005's failure visibility.
  - 2. A run that starts and fails in the middle counts once; a dead-letter replay (AUE-005) is the same run continuing and never counts a second time.
  - 3. An export job counts when rendering starts, not at request time; a job that fails leaves no partial charge, matching XAR-003's no-partial-link rule in spirit: no partial work, no partial count.
  - 4. A write refused by the limit itself (ENT-001's pre-write refusal) never counts, because refusing a write and then charging for it would be billing for the wall.
  - 5. The per-meter table lives with the meter definitions (USE-001 rule 2), and each meter's help text states its start line in one sentence.
- **Data:** none new; the start line is part of each meter's counting rule.
- **API and events:** none new; the usage endpoint (API-022's family) reflects the same counts.
- **UI:** the per-meter help line naming the start line.
- **Repo placement:** the meter definitions in core (`new` counting-rule clauses), tests (`new`).
- **Dependencies:** USE-001's family; AUE-005; XAR-003's family; ENT-001's family.
- **Acceptance:**
  - [ ] A refused run moves no meter and shows the refusal.
  - [ ] A replayed dead-letter run counts once across its whole life.
  - [ ] Every meter's help text names its start line.
- **Test plan:** a refused-run meter test; a mid-failure run test; a replay test; a help-text presence test per meter.
- **Sources:** our design; PLN-021's sketch; USE-001's counting-rule contract and AUE-005's run states read in the tree.
- **Baseline:** `[ ]` the start-line clauses and help lines are new; the meters they govern are `[~]` spec'd in 03.
  - Decided reading of rule 3 (lane lead): an export is charged once at render start and a failure after that does not refund, because the charge is for the render attempt. A job that fails before render start never charges. "No partial charge" means no fractional charge, not a refund. Modelled in `packages/core/src/usage/start-line.ts` with a test.
- **Arabic and RTL:** The start-line help text is translated like every other limit string; numbers use the reader's locale digits where the platform does.

### QCT-002 Requests the platform refused still count when the refusal was the protection, and say so

- **Parent / sub-features:** QCT-001. Children: none.
- **What it does:** A request refused by the rate limit itself counts toward the window it hit, while a request refused for a bad credential or a malformed body never counts, and both rules are stated in the API's quota documentation, because the first is the anti-abuse floor and the second would let a mistyped key eat the workspace's allowance.
- **Rules and edge cases:**
  - 1. A rate-limited call counts toward the window, and the refusal's retry hint says the window, per API-020's family; this is the stated protection against parallel clients draining and then pleading.
  - 2. A call refused for authentication (bad or revoked key) never counts, because a leaked key being probed must not spend the owner's quota before the owner wakes up.
  - 3. A call refused for a malformed body or an unknown route never counts, because a client bug is not usage.
  - 4. These three rules appear together in the quota documentation and in the key's usage screen, since a rule a caller cannot find is a rule that surprises.
- **Data:** none new; the meter's counting rule names the refusal classes.
- **API and events:** none new.
- **UI:** the key usage screen's stated counting lines.
- **Repo placement:** the API meter's counting rule (`new` clause), docs page, tests (`new`).
- **Dependencies:** API-020's, API-022's families; USE-001's family.
- **Acceptance:**
  - [ ] A rate-limit refusal counts; an auth refusal and a malformed call do not.
  - [ ] The three rules are stated where the key's usage is shown.
- **Test plan:** one test per refusal class; a documentation presence test.
- **Sources:** our design; PLN-021's sketch naming rejected API calls as a case that must be stated; API-020's retry-hint contract read in the tree.
- **Baseline:** `[ ]` the refusal-class clauses are new; the rate limiter they describe is `[~]` spec'd in 07's family.
- **Arabic and RTL:** The counting lines are translated; status codes and window identifiers stay ASCII.
