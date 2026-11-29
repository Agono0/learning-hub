# 25. Platform specific: widget failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per widget failure mode. Widget basics live in 16-widgets-and-quick-actions; these entries cover staleness, privacy, refresh budgets and broken timelines.

### PLAT-594 Widget stale data

- **Parent / sub-features:** 16-widgets-and-quick-actions.
- **What it does:** Widgets showing old information.
- **Rules and edge cases:**
  1. Widgets show a last-updated time when content is older than 1 hour (proposal) (new rule).
  2. Stale widgets never show content wrong enough to mislead; date-bound content hides when stale (new rule).
  3. Refresh resumes automatically when the OS budget allows (unverified per platform) (new rule).
  4. A tap on stale content opens the app, which refreshes (new rule).
- **Data:** Widget snapshot state.
- **API and events:** Widget refresh events.
- **UI:** Last-updated label.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** 16-widgets-and-quick-actions entries.
- **Acceptance:**
  - [ ] Stale widgets always indicate their age.
- **Test plan:** Forced staleness scenarios.
- **Sources:** Threshold is a proposal; budgets unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Labels localized.

### PLAT-595 Widget privacy on locked devices

- **Parent / sub-features:** PLAT-594.
- **What it does:** Widget content on lock screens.
- **Rules and edge cases:**
  1. Lock-screen-visible widgets follow the notification privacy setting (PLAT-520) for content visibility (new rule).
  2. Hidden mode shows counts or nothing, never content (new rule).
  3. Widget content updates pause while the app lock is engaged (aligns with 17-app-lock-and-protection) (new rule).
  4. Removing the app lock resumes widget refresh (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Widget presentation modes.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** PLAT-520, PLAT-594.
- **Acceptance:**
  - [ ] Locked devices never show vault content in widgets.
- **Test plan:** Lock-state widget inspection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Placeholder strings localized.

### PLAT-596 Widget refresh budget exhaustion

- **Parent / sub-features:** PLAT-594.
- **What it does:** OS widget refresh budgets running out.
- **Rules and edge cases:**
  1. Widget refreshes prioritize the most visible widget kinds within the OS budget (unverified per platform) (new rule).
  2. Budget exhaustion degrades to the stale-data behavior (PLAT-594), never blank widgets (new rule).
  3. App opens grant a refresh opportunity the app always uses (new rule).
  4. Budget behavior is documented per platform in help (new rule).
- **Data:** Refresh scheduling state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** PLAT-594.
- **Acceptance:**
  - [ ] Budget exhaustion degrades to labeled staleness.
- **Test plan:** Budget exhaustion simulation.
- **Sources:** Budgets unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Help docs translated.

### PLAT-597 Widget tap deep link failures

- **Parent / sub-features:** PLAT-594, 51-deep-link-edge.
- **What it does:** Widget taps that cannot complete.
- **Rules and edge cases:**
  1. Widget taps use the deep-link pipeline; failure modes follow 51-deep-link-edge (new rule).
  2. A widget pointing at deleted content lands on the not-found fallback (PLAT-539) (new rule).
  3. Taps while locked queue per PLAT-540 (new rule).
  4. Widget URLs version with the app; old widgets on new app versions resolve or fall back gracefully (new rule).
- **Data:** None.
- **API and events:** Deep link events.
- **UI:** Fallback views.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** PLAT-539, PLAT-540, PLAT-594.
- **Acceptance:**
  - [ ] Every widget tap lands somewhere sensible.
- **Test plan:** Stale widget target matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fallback copy localized.

### PLAT-598 Widget removal and re-add

- **Parent / sub-features:** PLAT-594.
- **What it does:** Users removing and re-adding widgets.
- **Rules and edge cases:**
  1. Removing a widget stops its refreshes within one cycle (new rule).
  2. Re-adding starts fresh with current data, never a stale restored snapshot (new rule).
  3. Widget configuration persists per widget instance ID where the platform supports it (unverified) (new rule).
  4. App uninstall cleans all widget state (new rule).
- **Data:** Widget configuration.
- **API and events:** Widget lifecycle events.
- **UI:** None.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** PLAT-594.
- **Acceptance:**
  - [ ] Re-added widgets start current.
- **Test plan:** Remove-re-add cycle tests.
- **Sources:** Instance persistence unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-599 Widget sizes and layouts

- **Parent / sub-features:** PLAT-594.
- **What it does:** All supported widget sizes rendering correctly.
- **Rules and edge cases:**
  1. Every supported size has a designed layout; no size ships as a scaled version of another (new rule).
  2. The smallest size degrades to the single most important element (new rule).
  3. Size availability follows platform conventions (iOS families, Android resizable) (new rule).
  4. RTL locales mirror widget layouts (aligns with PLAT-522) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Widget layouts.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** PLAT-522, PLAT-594.
- **Acceptance:**
  - [ ] Every size passes visual review in both directions.
- **Test plan:** Size matrix screenshots.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL widget layouts verified.

### PLAT-600 Widget timeline errors

- **Parent / sub-features:** PLAT-596.
- **What it does:** Timeline generation failing.
- **Rules and edge cases:**
  1. Timeline generation failure falls back to the last good snapshot with the stale label (new rule).
  2. Repeated failures (3 in a row, proposal) pause the widget's refresh until the next app open (new rule).
  3. Failures log with widget kind only (new rule).
  4. A widget that can never render (corrupt config) shows a configure prompt instead of an error loop (new rule).
- **Data:** Failure counters.
- **API and events:** None.
- **UI:** Configure prompt.
- **Repo placement:** Platform widget layers (`unknown`).
- **Dependencies:** PLAT-594, PLAT-596.
- **Acceptance:**
  - [ ] Timeline failures never show error widgets.
- **Test plan:** Timeline fault injection.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-601 Quick action failures

- **Parent / sub-features:** 16-widgets-and-quick-actions.
- **What it does:** Home-screen quick actions that cannot complete.
- **Rules and edge cases:**
  1. Quick actions for unavailable features hide instead of erroring (new rule).
  2. Quick actions on a locked app route through unlock (aligns with PLAT-540) (new rule).
  3. Quick action state (like pinned items) syncs per LSYN-136 marking (new rule).
  4. Dynamic quick actions rebuild on every launch to avoid staleness (new rule).
- **Data:** Quick action state.
- **API and events:** None.
- **UI:** Quick action menus.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-540, LSYN-136.
- **Acceptance:**
  - [ ] Quick actions never lead to dead ends.
- **Test plan:** Quick action matrix per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Action labels localized.
