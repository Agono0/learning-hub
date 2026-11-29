# 13.47 Home and dashboard settings (detailed entries)

Header: repo checked at commit 49e9165. Template: `../00-entry-template.md`. Anchors: weekly report (verified `weekly.ts`), insights module (verified `insights.ts`), streaks (verified `streaks.ts`).

### DSH-001 Home section order

- **Parent / sub-features:** SET-001.
- **What it does:** the learner reorders home sections: due queue, streak, weekly summary, exams, quick actions.
- **Rules and edge cases:**
  1. Order persists per account and syncs.
  2. At least one section stays visible; hiding all is refused with a plain message.
  3. New sections added by updates append at the end, never silently on top.
  4. Reset to default order is one action.
- **Data:** Order list in settings store.
- **API and events:** Settings routes.
- **UI:** Reorder list.
- **Repo placement:** Settings; home.
- **Dependencies:** SET-001.
- **Acceptance:**
  - [ ] A hidden-all attempt is refused (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Section names are catalog entries.

### DSH-002 Streak card visibility

- **Parent / sub-features:** DSH-001.
- **What it does:** the streak card on home can be hidden without affecting streak tracking itself.
- **Rules and edge cases:**
  1. Hiding the card never pauses or resets the streak (verified streak logic keeps running).
  2. The setting states that tracking continues.
  3. Streak notifications (NTF block) are a separate toggle, linked from here.
  4. The card reappears in its saved position when re-enabled.
- **Data:** Visibility flag in settings store.
- **API and events:** Settings routes.
- **UI:** Toggle.
- **Repo placement:** Settings; home.
- **Dependencies:** DSH-001, NTF-001.
- **Acceptance:**
  - [ ] Streak value unchanged across hide cycles (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (streaks verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DSH-003 Weekly summary card range

- **Parent / sub-features:** DSH-001.
- **What it does:** the home weekly summary follows the learner's week-start setting (CAL block), not a fixed Monday.
- **Rules and edge cases:**
  1. The card's range label shows the actual dates covered.
  2. Changing week start updates the card on next render, no restart.
  3. The card matches the full weekly report's window exactly (verified `weekly.ts` 7 day window extended per CAL).
  4. Timezone changes (TWF block) recompute the window immediately.
- **Data:** Computed from settings and report module.
- **API and events:** Weekly module.
- **UI:** Summary card.
- **Repo placement:** Home.
- **Dependencies:** CAL-001, DSH-001, TWF-001.
- **Acceptance:**
  - [ ] Card window equals report window in tests (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (weekly verified).
- **Baseline:** [~] report exists; [ ] card setting.
- **Arabic and RTL:** Range labels localize with digits and dates.

### DSH-004 Empty-home guidance

- **Parent / sub-features:** DSH-001.
- **What it does:** a new or quiet account shows a single guidance card on home instead of empty sections.
- **Rules and edge cases:**
  1. The card offers the two most likely next actions (add cards, import) and dismisses permanently.
  2. Real sections replace the card as soon as they have content.
  3. The card never returns after dismissal, even across devices.
  4. Copy stays factual; no fake urgency.
- **Data:** Dismissal flag in settings store.
- **API and events:** Settings routes.
- **UI:** Guidance card.
- **Repo placement:** Home.
- **Dependencies:** DSH-001.
- **Acceptance:**
  - [ ] Dismissal syncs and persists (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card copy translates through TWF.

### DSH-005 Home performance budget

- **Parent / sub-features:** DSH-001.
- **What it does:** home renders within a budget: first meaningful content under 1.5 seconds on a mid-range device with 10k cards (`proposal`).
- **Rules and edge cases:**
  1. Sections render progressively; the due queue renders first.
  2. Heavy cards (images, audio) lazy-load below the fold.
  3. The budget is a test assertion, not a marketing claim; regressions fail CI.
  4. The setting-free behavior applies to everyone; no toggle.
- **Data:** None.
- **API and events:** Local rendering.
- **UI:** Home page.
- **Repo placement:** Home.
- **Dependencies:** DSH-001.
- **Acceptance:**
  - [ ] Performance test meets the budget on the reference fixture (CI test).
- **Test plan:** Performance CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL rendering meets the same budget.
