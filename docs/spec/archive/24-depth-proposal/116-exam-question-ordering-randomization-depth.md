# 24.116 Exam question ordering randomization depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-804+). Anchors: blueprint ARE-531, taking ARE-326, integrity ARE-284, review ARE-744.

### ARE-804 Ordering policy model

- **Parent / sub-features:** ARE-531.
- **What it does:** the author chooses the question order policy per exam: fixed, shuffled per attempt, or shuffled within sections; the policy publishes on the info screen.
- **Rules and edge cases:**
  1. Choices: fixed order, full shuffle per attempt, or shuffle within sections keeping section order; default fixed.
  2. The policy shows on the exam info screen before the attempt starts, tested.
  3. The policy versions with the exam (ARE-378); attempts keep the order they started with.
  4. Question numbering in the player always reflects the delivered order, never the authored order, documented.
  5. The policy applies to delivery only; the authored order stays the canonical editing view.
- **Data:** Order policy per exam version.
- **API and events:** Exam routes.
- **UI:** Info screen; player.
- **Repo placement:** Exam editor; exam info; exam player.
- **Dependencies:** ARE-326, ARE-378, ARE-531.
- **Acceptance:**
  - [ ] Policy rendering (UI test).
  - [ ] Versioning (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbering follows locale numerals (FRM rules); policy text localizes.

### ARE-805 Seeded shuffle and reproducibility

- **Parent / sub-features:** ARE-804.
- **What it does:** shuffles derive from a per-attempt seed so the delivered order is stable across resume, review and regrade.
- **Rules and edge cases:**
  1. Each attempt draws a seed at start; the delivered order derives from the seed deterministically, tested.
  2. Resuming an interrupted attempt restores the exact delivered order (ARE-326 recovery rules), tested.
  3. Review renders questions in the delivered order of that attempt (ARE-744), enforced.
  4. The seed stores with the attempt row; it never shows to learners, documented.
  5. Regrades (ARE-466) keep the original delivered order, enforced.
- **Data:** Attempt seed row.
- **API and events:** Exam routes.
- **UI:** Player; review.
- **Repo placement:** Exam player; review.
- **Dependencies:** ARE-326, ARE-466, ARE-744, ARE-804.
- **Acceptance:**
  - [ ] Deterministic order (unit tests).
  - [ ] Resume stability (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior beyond numbering.

### ARE-806 Ordering and question dependencies

- **Parent / sub-features:** ARE-804.
- **What it does:** questions that build on each other can lock as a block; shuffle treats the block as one unit.
- **Rules and edge cases:**
  1. The author marks a consecutive run of questions as a linked block; the block moves as one unit under shuffle, tested.
  2. Blocks must be consecutive in the authored order; the editor enforces this at marking time, tested.
  3. The player presents block questions consecutively with their shared context visible per the author's choice, documented.
  4. Stimulus-and-questions sets (shared passages) require a block; the editor warns when a shared stimulus exists without one.
  5. Block definitions version with the exam (ARE-378).
- **Data:** Block definitions per exam version.
- **API and events:** Exam routes.
- **UI:** Editor block marking.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-378, ARE-804.
- **Acceptance:**
  - [ ] Block shuffle integrity (unit test).
  - [ ] Stimulus warning (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Block UI labels localize.

### ARE-807 Ordering integrity and fairness notes

- **Parent / sub-features:** ARE-804.
- **What it does:** the docs state what shuffle protects and what it does not; integrity claims stay honest.
- **Rules and edge cases:**
  1. The docs state shuffle reduces answer-sharing value between neighboring learners; it does not prevent collusion, stated plainly.
  2. Proctored exams can combine shuffle with the integrity feature set (ARE-284); shuffle alone is not proctoring, documented.
  3. Stats surfaces never compare per-question difficulty across shuffled and fixed cohorts without labeling the difference (ARE-585).
  4. The author sees a reminder that shuffle changes per-question statistics interpretation, shown when enabling it.
  5. Help lists the fairness considerations in neutral language.
- **Data:** None.
- **API and events:** None.
- **UI:** Editor notice; help.
- **Repo placement:** Exam editor; help.
- **Dependencies:** ARE-284, ARE-585, ARE-804.
- **Acceptance:**
  - [ ] Notice display (UI test).
  - [ ] Copy review (release process check).
- **Test plan:** UI; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice and help localize.

### ARE-808 Ordering in offline packs

- **Parent / sub-features:** ARE-804.
- **What it does:** offline exam packages carry the shuffle policy; the offline player applies the same seeded rules without a connection.
- **Rules and edge cases:**
  1. The package includes the order policy and block definitions (ARE-052 package rules), tested.
  2. The offline player draws the seed locally at attempt start; the seed syncs back with the attempt (SYN rules), tested.
  3. Offline and online attempts of the same exam produce statistically equivalent orders, documented.
  4. Package metadata lists the order policy so the learner sees it before downloading, tested.
  5. Nothing about shuffle requires a connection mid-attempt, enforced.
- **Data:** Package metadata; seed rows.
- **API and events:** Exam routes; sync.
- **UI:** Offline player.
- **Repo placement:** Offline packs; exam player.
- **Dependencies:** ARE-052, ARE-804, ARE-805, SYN-001.
- **Acceptance:**
  - [ ] Offline seed behavior (integration test).
  - [ ] Metadata display (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Metadata labels localize.

### ARE-809 Ordering display in review and exports

- **Parent / sub-features:** ARE-805.
- **What it does:** review and result exports show questions in delivered order with their delivered numbering; the authored order appears only in editing contexts.
- **Rules and edge cases:**
  1. Review lists questions in the attempt's delivered order (ARE-744), tested.
  2. Result exports keep the delivered numbering so teacher and learner references match, tested.
  3. Editing and blueprint views always show the authored order, documented.
  4. Where a teacher stats surface references question numbers, it uses authored numbers with a label, never delivered numbers that differ per learner (ARE-585).
  5. Print views of a learner's review follow the delivered order (ARE-744 print rules).
- **Data:** Derived from attempt seed.
- **API and events:** Exam routes.
- **UI:** Review; exports; stats.
- **Repo placement:** Review; teacher board; exports.
- **Dependencies:** ARE-585, ARE-744, ARE-804, ARE-805.
- **Acceptance:**
  - [ ] Delivered-order review (UI test).
  - [ ] Authored labels in stats (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbering follows locale numerals in all views.
