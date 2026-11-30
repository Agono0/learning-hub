# 24.36 Practice mode depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-314+). Anchors: exam-prep plan (verified `plan.ts`, PREP_DEFAULTS, maxCards 4000, maxHorizonDays 366), exam-sim page (verified interfaces), weakness module (verified `weakness.ts`).

### ARE-314 Practice-from-exam generation

- **Parent / sub-features:** ARE-226.
- **What it does:** any exam generates a practice deck of cards from its questions, capped by the prep plan limits (verified maxCards 4000).
- **Rules and edge cases:**
  1. Generated cards link their source question; editing the question flags its cards as stale with a one-tap refresh.
  2. The learner picks which sections become cards; nothing generates silently.
  3. Generation respects the account daily new-card limit (DEK-001) when cards enter the queue.
  4. Essay questions become prompt cards with the rubric on the back (ARE-177), marked as self-graded.
  5. Generation runs offline for local exams.
- **Data:** Card rows with source links.
- **API and events:** Prep plan module; card routes.
- **UI:** Generate flow; stale flags.
- **Repo placement:** Exams area; decks.
- **Dependencies:** ARE-177, ARE-226, DEK-001.
- **Acceptance:**
  - [ ] Editing a question flags its cards (unit test).
  - [ ] Generated counts never exceed the plan cap (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (plan verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Self-graded prompts render bidi-safe.

### ARE-315 Mistake replay sessions

- **Parent / sub-features:** ARE-282.
- **What it does:** a replay session re-runs only the questions the learner missed, drawn from attempt history (ARE-282).
- **Rules and edge cases:**
  1. The session draws from all published attempts, newest misses first.
  2. A question answered correctly in replay leaves the replay pool but stays in history.
  3. Replay results never alter official attempt scores; they record as practice rows.
  4. The session summary compares against the original miss with time-to-correct.
  5. Replay works offline from synced attempt data.
- **Data:** Practice rows linked to attempt rows.
- **API and events:** Attempt routes; stats.
- **UI:** Replay session; summary.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-217, ARE-282.
- **Acceptance:**
  - [ ] Official scores unchanged after replays (unit test).
  - [ ] A correct replay exits the pool (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-316 Targeted weak-topic practice

- **Parent / sub-features:** ARE-310.
- **What it does:** the learner starts a practice session scoped to topics the weakness radar flags, mixing exam misses and review lapses.
- **Rules and edge cases:**
  1. The session states its source mix (exam misses, review lapses) before starting.
  2. Topic selection uses the radar's topics (verified weaknessRadar), not a separate tagging system.
  3. Session size caps at 30 items (`proposal`) with the cap shown.
  4. Results feed back into the same weakness model (ARE-310 rules).
  5. The session is available from the radar directly.
- **Data:** Session rows with topic scope.
- **API and events:** Weakness module; session routes.
- **UI:** Scoped session setup.
- **Repo placement:** Stats area; exams.
- **Dependencies:** ARE-310, INS-001.
- **Acceptance:**
  - [ ] Session items all match the selected topics (unit test).
  - [ ] Radar reflects session outcomes after sync (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (weakness verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Topic names are catalog or user data.

### ARE-317 Untimed versus timed practice toggle

- **Parent / sub-features:** ARE-155.
- **What it does:** practice sessions switch between untimed and exam-timed pacing, with the choice shown throughout.
- **Rules and edge cases:**
  1. Timed practice uses the exam's per-section timing rules (ARE-155) scaled to the session size.
  2. Switching mid-session is refused with the reason shown; end and restart instead.
  3. Untimed sessions record no timing pressure data; the summary says so.
  4. The toggle defaults to the learner's last choice per exam.
  5. Timing display follows the same accessibility rules as the real exam (ARE-320 block).
- **Data:** Session mode flag.
- **API and events:** Session routes.
- **UI:** Mode toggle; timer.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-155, ARE-314.
- **Acceptance:**
  - [ ] Mid-session switch is refused (handler test).
  - [ ] Timer scaling matches section ratios on fixtures (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (exam-sim interfaces verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-318 Practice answer explanations

- **Parent / sub-features:** ARE-314.
- **What it does:** where a question carries an explanation, practice shows it after answering; exams never show explanations during attempts.
- **Rules and edge cases:**
  1. Explanations are plain text with the same sanitization as card content (verified validateCardContent).
  2. The after-answer screen separates your answer, correct answer, explanation, in that order.
  3. Questions without explanations show a plain no-explanation state, never generated filler.
  4. Explanation length caps at 2000 characters (`proposal`) with overflow behind an expander.
  5. Teachers write explanations per question in the exam editor.
- **Data:** Explanation column on questions.
- **API and events:** Exam routes.
- **UI:** Post-answer screen.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-314, ARE-317.
- **Acceptance:**
  - [ ] Markup never renders from explanations (unit test).
  - [ ] Attempt mode never reveals explanations (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Explanations render bidi-safe.

### ARE-319 Practice streak and rest balance

- **Parent / sub-features:** ARE-315.
- **What it does:** practice sessions count toward the study streak (verified streaks.ts) but the UI never pushes back-to-back sessions.
- **Rules and edge cases:**
  1. After a practice summary, the next-action row offers review queue or stop, not an immediate replay prompt.
  2. The fatigue signals (verified `session-fatigue/`) apply to practice sessions identically.
  3. Practice minutes show separately from review minutes in stats (INS block).
  4. The learner can exclude practice from streaks in settings; the streak screen states the choice.
  5. No celebratory copy appears on failed practice; summaries stay factual.
- **Data:** Session rows typed as practice.
- **API and events:** Streak module; stats.
- **UI:** Summary actions; streak setting.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-315, FCS-001, INS-001.
- **Acceptance:**
  - [ ] Excluded practice adds no streak days (unit test).
  - [ ] Fatigue prompt triggers in practice (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (streaks, session-fatigue verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
