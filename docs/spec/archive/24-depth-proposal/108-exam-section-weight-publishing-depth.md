# 24.108 Exam section weight publishing depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-756+). Anchors: blueprint ARE-531, stats ARE-585, info ARE-419, versioning ARE-378.

### ARE-756 Section weight model

- **Parent / sub-features:** ARE-531.
- **What it does:** exam sections carry weights as percentages of the total score; the model validates sums and documents how weights interact with question points.
- **Rules and edge cases:**
  1. Weights express as percentages with one decimal place; the editor requires the section weights to sum to 100 before publish.
  2. A section's score contribution is its weight; question points inside a section normalize to the section share, documented with an example.
  3. Weightless sections are allowed and contribute their raw question points; the model states how mixed exams compute.
  4. The model stores weights on the exam version (ARE-378); changing weights creates a new version.
  5. The editor summary renders each section with its weight and normalized point share.
- **Data:** Section weights per exam version.
- **API and events:** Exam routes.
- **UI:** Blueprint weight editor.
- **Repo placement:** Exam editor; exam info.
- **Dependencies:** ARE-378, ARE-531.
- **Acceptance:**
  - [ ] Sum validation (unit tests).
  - [ ] Normalization math (unit tests with fixtures).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Percent formatting follows locale rules.

### ARE-757 Learner-facing weight disclosure

- **Parent / sub-features:** ARE-756.
- **What it does:** the author chooses whether learners see section weights before the exam; the disclosure choice publishes on the exam info screen.
- **Rules and edge cases:**
  1. Choices: show weights, show section names only, or hide section breakdown; default show weights.
  2. The info screen states the disclosure in the learner's locale; weight lines render in reading order.
  3. Hiding weights never hides the total duration or question counts, stated.
  4. The disclosure choice versions with the exam (ARE-378).
  5. The docs note that some regional systems publish weights in official guides [unverified]; authors decide for their exams.
- **Data:** Disclosure flag per exam version.
- **API and events:** Exam routes.
- **UI:** Info screen.
- **Repo placement:** Exam info; exam editor.
- **Dependencies:** ARE-378, ARE-756.
- **Acceptance:**
  - [ ] Disclosure rendering (UI test).
  - [ ] Versioning (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; regional publishing conventions marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Disclosure strings localize; RTL order correct.

### ARE-758 Weight changes after first attempt

- **Parent / sub-features:** ARE-756.
- **What it does:** once any attempt exists, weight changes create a new exam version; in-flight and completed attempts keep the weights they ran under.
- **Rules and edge cases:**
  1. The editor blocks silent weight edits after the first attempt starts; the change flow creates a new version explicitly.
  2. Completed attempts always display the weights of their own version in results and review (ARE-744).
  3. The version changelog lists weight changes with the author's note.
  4. Stats surfaces label which version each attempt ran under (ARE-585).
  5. Regrades (ARE-466) never retroactively apply new weights, enforced.
- **Data:** Versioned weights; changelog rows.
- **API and events:** Exam routes.
- **UI:** Editor versioning flow.
- **Repo placement:** Exam editor; results; review.
- **Dependencies:** ARE-378, ARE-466, ARE-585, ARE-744.
- **Acceptance:**
  - [ ] No retroactive reweight (unit test).
  - [ ] Blocked silent edit (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Changelog strings localize.

### ARE-759 Score computation transparency

- **Parent / sub-features:** ARE-756.
- **What it does:** the learner's result shows how each section contributed to the total: section score, weight and weighted contribution, with the formula in help.
- **Rules and edge cases:**
  1. The result view lists each section with its raw score, weight and contribution; the total equals the sum of contributions.
  2. Rounding rules document: contributions round at the final total only, never per section.
  3. The help article states the formula in plain language with one worked example per locale.
  4. Where the exam hides weights (ARE-757), the result shows section scores without weight lines, enforced.
  5. Exports of results carry the same breakdown as the on-screen view.
- **Data:** Computed from existing attempt rows.
- **API and events:** Exam routes.
- **UI:** Result view; export.
- **Repo placement:** Results; review.
- **Dependencies:** ARE-744, ARE-756, ARE-757.
- **Acceptance:**
  - [ ] Rounding behavior (unit tests).
  - [ ] Hidden-weight rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Formula example localized; numerals follow locale choice (FRM rules).

### ARE-760 Regional weighting presets (proposal)

- **Parent / sub-features:** ARE-756.
- **What it does:** an optional preset list offers weight profiles styled after regional exam systems; every preset is a proposal the author edits freely.
- **Rules and edge cases:**
  1. Presets ship as named proposals (for example a profile styled after a national secondary certificate), each marked proposal and [unverified] in the UI.
  2. Applying a preset only fills the weight fields; the author reviews and edits before publish, enforced by the flow.
  3. Preset contents live in a data file with a stated review date; no preset claims official status.
  4. The preset list is per-workspace and can be hidden in workspace settings.
  5. Regional education details in preset descriptions cite sources or carry [unverified], never asserted.
- **Data:** Preset catalog file.
- **API and events:** Exam routes.
- **UI:** Preset picker.
- **Repo placement:** Exam editor; workspace settings.
- **Dependencies:** ARE-020, ARE-756.
- **Acceptance:**
  - [ ] Proposal marking (UI test).
  - [ ] Edit-before-publish flow (UI test).
- **Test plan:** UI.
- **Sources:** Our design; regional facts [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preset names and descriptions localize.

### ARE-761 Weight-aware teacher stats

- **Parent / sub-features:** ARE-585.
- **What it does:** teacher stats show per-section score distributions using the exam's weights, helping teachers see which sections drove the total.
- **Rules and edge cases:**
  1. The stats surface lists sections with class mean, spread and weight; per-learner rows stay on the learner's own result.
  2. Stats label the exam version they describe (ARE-758).
  3. Small classes show counts honestly: under five attempts, the surface says so instead of implying significance.
  4. Exports contain the same numbers as the screen; no extra fields.
  5. Stats compute on demand from attempt rows; no new aggregate tables, documented.
- **Data:** Computed from existing attempt rows.
- **API and events:** Exam routes.
- **UI:** Teacher stats surface.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-585, ARE-756, ARE-758.
- **Acceptance:**
  - [ ] Aggregation math (unit tests).
  - [ ] Small-class labeling (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Stats labels localize; charts render RTL-correct.
