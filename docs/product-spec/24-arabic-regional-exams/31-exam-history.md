# 24.31 Exam history and reflection (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-282+). Anchors: attempt storage (existing concept), statistics entries ARE-142..149, calendar settings (CAL block).

### ARE-282 Exam timeline view

- **Parent / sub-features:** ARE-203.
- **What it does:** one timeline per learner shows every exam event: created, attempts, grades, disputes, milestones, in order.
- **Rules and edge cases:**
  1. Events render newest first with infinite grouping by month (FMT-004 headers).
  2. Each event links its screen (ARE-205).
  3. The timeline filters per profile and per event type.
  4. Deleted exams leave their history until the learner clears it (BAK-006 rules).
- **Data:** Event rows across exam tables.
- **API and events:** Timeline route.
- **UI:** Timeline screen.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-203, ARE-205, BAK-006, FMT-004.
- **Acceptance:**
  - [ ] A fixture history renders in correct order (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Month headers per CAL-024 locale.

### ARE-283 Attempt heatmap

- **Parent / sub-features:** ARE-282.
- **What it does:** a calendar heatmap shows exam activity (simulations, drills, reviews) per day over the last year.
- **Rules and edge cases:**
  1. Cell intensity maps to activity count with the scale labeled; counts show on tap.
  2. Exam dates mark distinctly on the map.
  3. The heatmap has a table twin (ACC-003) listing days and counts.
  4. Day cells use the user's zone (CAL-024) and week start (CAL-001).
- **Data:** Activity rows (existing concepts).
- **API and events:** Stats route.
- **UI:** Heatmap with table twin.
- **Repo placement:** Stats area; exams area.
- **Dependencies:** ACC-003, CAL-001, CAL-024, ARE-282.
- **Acceptance:**
  - [ ] Cell counts match fixture activity (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Calendar rendering per CAL block.

### ARE-284 Exam journal

- **Parent / sub-features:** ARE-282.
- **What it does:** the learner attaches private notes to exams and attempts: how it went, what to change, in free text.
- **Rules and edge cases:**
  1. Notes attach to a profile, an exam, or an attempt; each shows where it is attached.
  2. Notes are private, never shared with teachers or peers (ARE-261 rule).
  3. Notes sync per SYN-001 and export with ARE-242.
  4. Search (SRC-001) covers note text with the user's normalization setting.
- **Data:** Note rows. New migration, number assigned at implementation.
- **API and events:** Exam routes.
- **UI:** Journal editor; note markers.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-242, ARE-261, ARE-282, SRC-001, SYN-001.
- **Acceptance:**
  - [ ] Notes never appear in share responses (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes render bidi-safe (ARB-003).

### ARE-285 Milestone markers

- **Parent / sub-features:** ARE-282.
- **What it does:** the learner pins milestones on the timeline (first simulation, target score reached) and the app suggests a few automatic ones.
- **Rules and edge cases:**
  1. Automatic suggestions (first attempt, best score) are offered, never auto-pinned.
  2. Pinned milestones show on the timeline and the exam header (ARE-209).
  3. Milestones are deletable without touching the underlying events.
  4. Milestone copy follows NTF-056 tone rules.
- **Data:** Milestone rows.
- **API and events:** Timeline route.
- **UI:** Milestone pinning; suggestions.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-209, ARE-282, NTF-056.
- **Acceptance:**
  - [ ] Deleting a milestone leaves its event intact (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-286 Year review for exams

- **Parent / sub-features:** ARE-282.
- **What it does:** a year-in-review section summarizes exam work: exams taken, attempts, best improvements, all exportable as one PDF.
- **Rules and edge cases:**
  1. Every figure shows its source counts; estimates carry the ARE-137 label.
  2. The review generates on demand for any chosen year, not only year-end.
  3. The PDF follows ARE-155 print layout.
  4. The section links the full timeline for drill-down.
- **Data:** Computed from existing rows.
- **API and events:** Stats route; export route.
- **UI:** Year review screen; PDF.
- **Repo placement:** Stats area; exams area.
- **Dependencies:** ARE-137, ARE-149, ARE-155, ARE-282.
- **Acceptance:**
  - [ ] A fixture year computes matching figures (unit test).
- **Test plan:** Unit; visual (PDF).
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** PDF renders RTL (LAN-002).

### ARE-287 Archive search

- **Parent / sub-features:** ARE-082.
- **What it does:** archived exams search by name, subject, year and outcome, so old data stays findable without unarchiving.
- **Rules and edge cases:**
  1. Search uses SRC-001 normalization for Arabic names.
  2. Results open the archived exam read-only with an unarchive action (ARE-082).
  3. Filters combine: subject plus year plus outcome.
  4. The archived view states its read-only nature.
- **Data:** Exam rows (existing).
- **API and events:** Exams list route.
- **UI:** Archive search screen.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-082, ARE-153, SRC-001.
- **Acceptance:**
  - [ ] Diacritics-free query finds diacritized archived names (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Normalization is the Arabic-specific behavior.
