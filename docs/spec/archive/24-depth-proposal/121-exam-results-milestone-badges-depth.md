# 24.121 Exam results milestone badges depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-834+). Anchors: results ARE-592, stats ARE-585, motivation ARE-326, family sharing ARE-694.

### ARE-834 Milestone badge scope

- **Parent / sub-features:** ARE-592.
- **What it does:** the app marks personal milestones on the learner's own results: first exam passed, personal best improvements, streaks of completed exams; badges are private by default.
- **Rules and edge cases:**
  1. The badge set: first pass in a workspace, personal best on a retake, completion streaks at documented counts; the set lists in help.
  2. Badges derive only from the learner's own rows; no comparisons to other learners, enforced.
  3. Badges show on the learner's own results and stats surfaces, never on teacher or family views by default.
  4. The learner can hide badges entirely in settings, tested.
  5. The set never grows silently; additions require a spec change, documented.
- **Data:** Badge rows per learner (local-leaning).
- **API and events:** Exam routes.
- **UI:** Badge display.
- **Repo placement:** Results; stats; settings.
- **Dependencies:** ARE-585, ARE-592.
- **Acceptance:**
  - [ ] Own-data-only (unit test).
  - [ ] Hide setting (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Badge names localize; icons direction-neutral.

### ARE-835 Badge award honesty

- **Parent / sub-features:** ARE-834.
- **What it does:** badges mark verifiable facts from the learner's rows; the app never invents achievements or inflates counts.
- **Rules and edge cases:**
  1. Every badge traces to specific rows (for example: the first passing result in this workspace, dated), viewable on tap, tested.
  2. Regrades that change a result re-evaluate affected badges honestly; a badge can withdraw with a neutral note, documented.
  3. Streaks count completed exams, never scores, so any completion counts equally, stated.
  4. Badges never claim regional or institutional recognition; they are app-internal marks, stated in help.
  5. Copy review checks badge names for pressure-free wording.
- **Data:** Badge rows with source references.
- **API and events:** Exam routes.
- **UI:** Badge detail.
- **Repo placement:** Results; stats.
- **Dependencies:** ARE-466, ARE-834.
- **Acceptance:**
  - [ ] Traceability (unit test).
  - [ ] Withdrawal behavior (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Badge detail text localizes.

### ARE-836 Badge notifications

- **Parent / sub-features:** ARE-834.
- **What it does:** earning a badge shows a quiet in-app moment, not a push notification by default; the learner controls this.
- **Rules and edge cases:**
  1. New badges surface on next opening the results area with a small celebration card, tested.
  2. Push notifications for badges are off by default and enable in notification settings (NTF rules), tested.
  3. The celebration card shows once per badge, documented.
  4. No badge content posts anywhere outside the app automatically, enforced.
  5. The card's motion respects reduced-motion settings (ACC rules).
- **Data:** Badge rows; notification prefs.
- **API and events:** Exam routes.
- **UI:** Celebration card.
- **Repo placement:** Results; notification settings.
- **Dependencies:** ACC-001, ARE-834, NTF-001.
- **Acceptance:**
  - [ ] Default-off push (unit test).
  - [ ] Show-once (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card text localizes; motion follows locale-independent rules.

### ARE-837 Badges in family sharing

- **Parent / sub-features:** ARE-834.
- **What it does:** the learner chooses whether badges show in family shares; the default share excludes them.
- **Rules and edge cases:**
  1. The family-share scope has a badges toggle, default off (ARE-694 rules), tested.
  2. When included, the family view shows badge names and dates only, never the underlying stats beyond the share scope.
  3. Badge inclusion applies to future renders; snapshot shares never update, enforced.
  4. The learner's hide-badges setting (ARE-834) overrides share inclusion, tested.
  5. The docs state the default and the override order.
- **Data:** Share scope rows.
- **API and events:** Exam routes.
- **UI:** Share scope settings.
- **Repo placement:** Family sharing; settings.
- **Dependencies:** ARE-694, ARE-834.
- **Acceptance:**
  - [ ] Default exclusion (unit test).
  - [ ] Override order (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Toggle labels localize.

### ARE-838 Badge storage and data rules

- **Parent / sub-features:** ARE-834.
- **What it does:** badges are derived data: they recompute from result rows, store minimally, and clear with the learner's data rules.
- **Rules and edge cases:**
  1. Badge rows store the badge id, source reference and award time; everything else derives, documented.
  2. Clearing exam history clears badges with it (RCL rules), enforced.
  3. Badges sync with the learner's data where sync is on (SYN rules); conflicts resolve by earliest award time, documented.
  4. Learner data export includes badge rows with their source references (the learner data export rules).
  5. Storage use is negligible and excluded from storage displays, stated.
- **Data:** Badge rows.
- **API and events:** Exam routes; sync.
- **UI:** None.
- **Repo placement:** Data layer.
- **Dependencies:** ARE-834, RCL-002, SYN-001, and the learner data export rules.
- **Acceptance:**
  - [ ] Clear cascade (unit test).
  - [ ] Sync behavior (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### ARE-839 No competitive framing

- **Parent / sub-features:** ARE-834.
- **What it does:** badges never frame learning as competition: no leaderboards, no comparisons, no rarity tiers.
- **Rules and edge cases:**
  1. No surface ranks learners against each other through badges, enforced.
  2. Badge names avoid superlatives and ranking words; copy review enforces the list.
  3. Streak badges celebrate consistency without implying loss framing when a streak ends, stated in the copy rules.
  4. Teachers see no badge data about learners; badges are the learner's own, enforced (ARE-834).
  5. The docs state the motivation philosophy in one short help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Badge surfaces.
- **Repo placement:** Results; help.
- **Dependencies:** ARE-834, ARE-835.
- **Acceptance:**
  - [ ] No leaderboards (code review check).
  - [ ] Copy review (release process check).
- **Test plan:** Code review; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help article ships in both locales.
