# 24.126 Exam workspace parent observation window depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-864+). Anchors: family sharing ARE-694, review ARE-744, and the workspace and privacy rules.

### ARE-864 Observation window scope

- **Parent / sub-features:** ARE-694.
- **What it does:** a workspace can open an observation window: a period when linked family members see live exam activity (attempt started, submitted, graded) for their learner.
- **Rules and edge cases:**
  1. The window is a workspace setting with explicit start and end; outside the window, family sharing follows its normal scope (ARE-694).
  2. Inside the window, linked family members see attempt events for their own learner only, enforced.
  3. The workspace admin opens the window; learners see a clear notice that the window is active (ARE-865).
  4. The window never exposes other learners or class data, enforced.
  5. The docs state the window supplements family sharing; it replaces nothing.
- **Data:** Window rows per workspace.
- **API and events:** Workspace routes.
- **UI:** Window settings.
- **Repo placement:** Workspace settings; family view.
- **Dependencies:** ARE-694.
- **Acceptance:**
  - [ ] Window bounds (unit tests).
  - [ ] Own-learner-only (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window labels localize; dates follow locale formats.

### ARE-865 Learner notice of observation

- **Parent / sub-features:** ARE-864.
- **What it does:** the learner always knows when an observation window is active: a notice shows on their exam surfaces during the window.
- **Rules and edge cases:**
  1. A quiet notice shows on the exam list and info screens while the window is active, tested.
  2. The notice names what family members can see (attempt events, not answers), tested.
  3. The notice never implies surveillance beyond the stated events; copy review enforces.
  4. The learner cannot dismiss the notice during the window, documented.
  5. The notice ends with the window automatically, tested.
- **Data:** None.
- **API and events:** Workspace routes.
- **UI:** Notice surfaces.
- **Repo placement:** Exam list; exam info.
- **Dependencies:** ARE-864.
- **Acceptance:**
  - [ ] Notice presence (UI tests).
  - [ ] Copy review (release process check).
- **Test plan:** UI; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice text localizes.

### ARE-866 Family view during the window

- **Parent / sub-features:** ARE-864.
- **What it does:** the family view shows a live event list for their learner during the window: started, submitted, graded, with times.
- **Rules and edge cases:**
  1. The event list shows event type, exam title and time; answer content never appears, enforced.
  2. Events arrive on normal sync timing; no real-time push channel is added, documented (SYN rules).
  3. The family view labels the window's end date on its header, tested.
  4. Graded events link the shared result per the share scope (ARE-694), tested.
  5. The list keeps the window's events viewable until the window's retention ends (ARE-868).
- **Data:** Event rows per attempt.
- **API and events:** Workspace routes; sync.
- **UI:** Family event list.
- **Repo placement:** Family view.
- **Dependencies:** ARE-694, ARE-864, SYN-001.
- **Acceptance:**
  - [ ] Event rendering (UI test).
  - [ ] No answer content (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Event labels localize; times follow locale formats.

### ARE-867 Window abuse guards

- **Parent / sub-features:** ARE-864.
- **What it does:** the feature guards against pressure dynamics: windows are time-bounded, capped in frequency and visible to the learner at all times.
- **Rules and edge cases:**
  1. A window has a documented maximum length; extending requires closing and reopening with the learner notice restarting, documented.
  2. Back-to-back windows show the learner a summary of recent window history on their notice surface, tested.
  3. The learner's own settings cannot disable the window, but the learner always sees it (ARE-865), documented.
  4. The docs state the design intent plainly: observation informs, it must not surveil.
  5. Workspace logs record window open and close events with the admin's name (the workspace log rules).
- **Data:** Window rows; log rows.
- **API and events:** Workspace routes.
- **UI:** Notice surfaces; log.
- **Repo placement:** Workspace settings; learner surfaces.
- **Dependencies:** ARE-864, ARE-865.
- **Acceptance:**
  - [ ] Maximum length (unit test).
  - [ ] History summary (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Summary text localizes.

### ARE-868 Window event retention

- **Parent / sub-features:** ARE-864.
- **What it does:** observation events keep for a bounded period after the window closes, then drop; retention states plainly in both views.
- **Rules and edge cases:**
  1. Events stay viewable to family for a documented period after the window ends, then delete.
  2. The family view footer states the retention rule, tested.
  3. Event deletion follows the workspace's data-retention rules, documented.
  4. Retention never extends by reopening a window; a new window starts a new event set, documented.
  5. Learner data export includes observation events about that learner (the learner data export rules).
- **Data:** Event rows with expiry.
- **API and events:** Workspace routes.
- **UI:** Family view footer.
- **Repo placement:** Family view; exports.
- **Dependencies:** ARE-864, ARE-866.
- **Acceptance:**
  - [ ] Retention bound (unit test).
  - [ ] Export inclusion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Footer text localizes.

### ARE-869 Window and exam integrity

- **Parent / sub-features:** ARE-864.
- **What it does:** observation never interferes with the attempt itself: no mid-attempt messages, no pausing, no remote viewing of live answers.
- **Rules and edge cases:**
  1. Family members cannot message, pause or view an in-progress attempt's answers through the window, enforced.
  2. The event list shows started and submitted only after they happen; nothing streams live, documented.
  3. Proctored exams add their own rules (ARE-540 disclosure rules); observation is not proctoring and says so.
  4. The docs state the boundary plainly: observation reports events, it never watches work.
  5. Integrity surfaces never reference observation data, enforced.
- **Data:** None.
- **API and events:** Workspace routes.
- **UI:** Family view.
- **Repo placement:** Family view; exam surfaces.
- **Dependencies:** ARE-540, ARE-864, ARE-866.
- **Acceptance:**
  - [ ] No live streaming (code review check).
  - [ ] Boundary copy (release process check).
- **Test plan:** Code review; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.
