# 24.106 Exam attempt review session mode depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-744+). Anchors: review ARE-174, explanations ARE-696, decks ARE-700, scheduling (fsrs.ts).

### ARE-744 Review session mode model

- **Parent / sub-features:** ARE-174.
- **What it does:** after results release, the learner can run a review session: a guided pass through their attempt with explanations, paced like a study session.
- **Rules and edge cases:**
  1. Review sessions offer modes: full pass, mistakes-only, flagged-only; the choice states before starting.
  2. The mode is a study aid; it never changes grades or records, stated.
  3. Sessions render questions with the learner's answer, the key, and the explanation (ARE-696) in one view.
  4. Sessions work offline with the cached attempt data (OFF rules).
  5. Session progress saves locally; resuming is per device.
- **Data:** Local session state.
- **API and events:** Exam routes.
- **UI:** Review session player.
- **Repo placement:** Results.
- **Dependencies:** ARE-174, ARE-696, OFF-001.
- **Acceptance:**
  - [ ] Mode filtering (unit test).
  - [ ] No grade mutation (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Session surfaces render RTL.

### ARE-745 Review-to-deck conversion

- **Parent / sub-features:** ARE-744.
- **What it does:** during a review session, the learner marks questions for their study deck; marked questions convert to cards with the explanation as back content.
- **Rules and edge cases:**
  1. Conversion creates cards in the learner's chosen deck with source references (ARE-700 pattern), marked as from-review.
  2. The card carries the exam title and date in its source note, not in its content, documented.
  3. Conversion respects the workspace's content policy (ARE-544): restricted exams block conversion with an explanation.
  4. Created cards schedule normally per FSRS.
  5. The learner reviews converted cards before they enter the study queue, one confirmation screen.
- **Data:** Card rows with source refs.
- **API and events:** Exam routes; library routes.
- **UI:** Conversion flow.
- **Repo placement:** Results; library.
- **Dependencies:** ARE-544, ARE-700, ARE-744, RDR-005.
- **Acceptance:**
  - [ ] Policy enforcement (handler test).
  - [ ] Confirmation screen (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design; fsrs.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cards keep language tags per ARE-480.

### ARE-746 Self-grading reflection prompts

- **Parent / sub-features:** ARE-744.
- **What it does:** review sessions can prompt brief reflections per mistake (knew it, misread, did not know); reflections are private study data.
- **Rules and edge cases:**
  1. Prompts are optional per session, defaulting on for mistakes-only mode.
  2. Reflections store locally, private to the learner, never shared with teachers or workspaces, stated.
  3. Reflection categories are fixed (four documented options) with a skip action.
  4. Reflection summaries show on the learner's own stats surfaces only.
  5. The docs state reflections feed nothing but the learner's own views.
- **Data:** Local reflection rows.
- **API and events:** Local persistence.
- **UI:** Reflection prompts.
- **Repo placement:** Results; stats.
- **Dependencies:** ARE-744, OVL-005.
- **Acceptance:**
  - [ ] Privacy (code review check).
  - [ ] Fixed categories (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Category labels localize.

### ARE-747 Timed review sprints

- **Parent / sub-features:** ARE-744.
- **What it does:** the learner can run review sprints: re-answer mistakes against a soft timer, with new answers scored for practice only.
- **Rules and edge cases:**
  1. Sprint scores are practice data, clearly separated from exam grades, stated on the sprint screen.
  2. Sprint results never report to workspaces or teachers, enforced.
  3. The soft timer follows ARE-714 soft-target behavior (indicator, no enforcement).
  4. Sprint history lists on the learner's own surface with per-sprint accuracy.
  5. Sprints follow the learner's haptic and sound settings (HTS, SND blocks).
- **Data:** Local sprint rows.
- **API and events:** Local persistence.
- **UI:** Sprint player.
- **Repo placement:** Results; stats.
- **Dependencies:** ARE-714, ARE-744, HTS-003.
- **Acceptance:**
  - [ ] Practice-only separation (code review check).
  - [ ] No reporting (code review check).
- **Test plan:** Code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sprint surfaces render RTL.

### ARE-748 Review session sharing boundaries

- **Parent / sub-features:** ARE-744.
- **What it does:** review sessions are private; sharing screenshots or content follows the workspace's content policy and the app's share rules, stated.
- **Rules and edge cases:**
  1. The session surface carries no share action; sharing happens through the platform outside the app's control, and the docs say so.
  2. Where the workspace restricts content (ARE-544), the session surface states the policy and asks the learner to respect it, plainly.
  3. Group study use routes through group sessions (ARE-632) with their own rules.
  4. The boundary states in help without accusation framing.
  5. The docs note academic integrity rules are the institution's to set.
- **Data:** None.
- **API and events:** None.
- **UI:** Boundary copy.
- **Repo placement:** Results; help.
- **Dependencies:** ARE-544, ARE-632, ARE-744.
- **Acceptance:**
  - [ ] No share action (code review check).
  - [ ] Copy tone (copy check).
- **Test plan:** Code review; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-749 Review session analytics for the learner

- **Parent / sub-features:** ARE-744.
- **What it does:** the learner's stats surface shows review-session engagement: sessions run, questions reviewed, conversion counts, all local.
- **Rules and edge cases:**
  1. The surface renders counts and dates from local session rows (MTR rules apply).
  2. No review data feeds workspace analytics (ARE-585), enforced.
  3. The surface links the review sessions from each exam's result view.
  4. Data clears with the learner's history clears (RCL-002).
  5. The display states it is self-observation, not a measure anyone else sees.
- **Data:** Local session aggregates.
- **API and events:** Local persistence.
- **UI:** Stats surface.
- **Repo placement:** Stats; results.
- **Dependencies:** ARE-585, ARE-744, MTR-001, RCL-002.
- **Acceptance:**
  - [ ] Local-only (code review check).
  - [ ] Clear cascade (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
