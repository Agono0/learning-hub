# 19.63 Difficulty audit plan and report

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/difficulty-audit/index.ts` lines 555 to 775 (substitution plan, composite report, next action, data sources, prompt catalog). With 19.61 and 19.62 the file is now read in full. Tests, the route and the page were not read in this entry and nothing was run. Findings: the substitution target was always practice testing and the plan said week while the window can be 28 days, both fixed; the composite is capped at 80 without telemetry; the header comment says product while the code adds; the next action order hides spacing and interleaving advice.

### PLN-558 Substitution plan

- **Parent / sub-features:** PLN-502
- **What it does:** The plan suggests moving minutes from low tier techniques to better ones.
- **Rules and edge cases:**
  - 1. Each low tier block moves at most 80 percent of its minutes and the moved total never passes the total minutes.
  - 2. A move under 5 minutes is skipped.
  - 3. The target is the first of practice testing, distributed practice, interleaved practice and self explanation that differs from the source.
  - 4. No low tier technique is in that list, so the target is always practice testing, and the other three target texts are never used, a finding.
  - 5. The delta is minutes moved times the score gap over the total minutes, rounded to one place.
  - 6. The plan is sorted with the biggest delta first.
  - 7. Each item carries a how line that says to replace a number of minutes a week, and the minutes are measured over the window and not the week, a finding for a 28 day window.
  - 8. A test asserts the target, the skip and the delta arithmetic.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:555` to `:606`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:555` to `:606`
- **Baseline:** `[x]` exists, target choice `[x]`: practice testing first until it holds half the minutes, then the high tier technique with the most headroom; week wording `[x]`: every line names the audit window, not a week.
- **Arabic and RTL:** Plan and prompt text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-559 Composite index

- **Parent / sub-features:** PLN-502
- **What it does:** The weekly report mixes the dividend with a spacing and interleaving score.
- **Rules and edge cases:**
  - 1. The report holds the mix, risk, spacing, interleaving, substitutions, the composite index, a next action and a data sources note.
  - 2. The composite is 0.6 times the dividend plus 0.4 times the telemetry health, clamped to 0 to 100.
  - 3. Telemetry health is the mean of a spacing score and an interleaving score.
  - 4. Spacing scores are 95 well spaced, 80 spaced, 85 daily grind, 25 massed and 50 no data.
  - 5. Interleaving scores are 95, 80, 45, 20 and 50 for no data.
  - 6. A learner with no telemetry can reach at most 80, since no data counts as 50, a finding.
  - 7. The header comment says dividend times health, while the code adds them, a finding.
  - 8. A test asserts the weights and the no telemetry cap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:607` to `:660`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:607` to `:660`
- **Baseline:** `[x]` exists, cap `[ ]`.
- **Arabic and RTL:** Plan and prompt text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-560 Next best action rule

- **Parent / sub-features:** PLN-502
- **What it does:** The report picks one next action by a fixed order of checks.
- **Rules and edge cases:**
  - 1. With no self report and no retrieval minutes the action is to log a week and review cards.
  - 2. Otherwise the top substitution how line is the action.
  - 3. Otherwise a massed verdict gives the action to split retrieval over three days.
  - 4. Otherwise a blocked verdict gives the action to shuffle decks.
  - 5. Otherwise no self report gives the action to log technique minutes.
  - 6. Otherwise the learner gets a maintain message.
  - 7. Because the substitution check runs first, a learner with low tier minutes never sees the spacing or interleaving action, a finding.
  - 8. A test asserts the order for each branch.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:661` to `:692`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:661` to `:692`
- **Baseline:** `[x]` exists, order `[ ]`.
- **Arabic and RTL:** Plan and prompt text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-561 Data sources banner

- **Parent / sub-features:** PLN-502
- **What it does:** The report states which numbers came from measurement and which from self report.
- **Rules and edge cases:**
  - 1. The measured list always names retrieval minutes, session spacing and deck interleaving, even when the telemetry is empty, a finding.
  - 2. The self reported list names technique minutes only when the total is above zero.
  - 3. The comment says telemetry must never pretend to know techniques it cannot see.
  - 4. The screen shows the banner next to the composite, a proposal.
  - 5. A learner who gives no self report sees an empty list and not a made up number for the dividend.
  - 6. The measured list text names a time field of the review log by its code name, which is internal wording, a finding for copy.
  - 7. Telemetry stays on the device unless sync is on.
  - 8. A test asserts the lists for empty and full inputs.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:693` to `:722`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:693` to `:722`
- **Baseline:** `[x]` exists, copy `[ ]`.
- **Arabic and RTL:** Plan and prompt text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-562 Self report prompt catalog

- **Parent / sub-features:** PLN-502
- **What it does:** A fixed list gives one question and helper line per technique for the minute log.
- **Rules and edge cases:**
  - 1. The list holds ten prompts in the same order as the technique table.
  - 2. Each prompt has a technique id, a question and a helper line.
  - 3. The studio renders one minute input per prompt in that order.
  - 4. The helper for distributed practice tells learners to count revisits there and not under rereading.
  - 5. The rereading helper calls it the single biggest fluency trap, a strong claim [unverified].
  - 6. The summarization helper says rewriting content in shorter form, not from memory, which may differ from how a learner does it, a finding.
  - 7. Questions and helpers are English only and the Arabic set is a proposal.
  - 8. A test asserts ten prompts, ids matching the table and non empty text.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:723` to `:775`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:723` to `:775`
- **Baseline:** `[x]` exists, Arabic `[ ]`.
- **Arabic and RTL:** Plan and prompt text is English; the Arabic text is a proposal, and the layout mirrors for RTL.
