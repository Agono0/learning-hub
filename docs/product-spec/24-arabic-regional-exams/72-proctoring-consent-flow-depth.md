# 24.72 Proctoring consent flow depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Anchors: proctoring ARE-347, integrity ARE-113, legal LGL block, privacy depth ARE-238.

### ARE-540 Pre-exam proctoring disclosure

- **Parent / sub-features:** ARE-347.
- **What it does:** before any proctored exam, a disclosure screen lists exactly what is collected (per signal), when, and who sees it.
- **Rules and edge cases:**
  1. Each signal (where the feature uses any: screen state, app focus) lists with its plain-word description.
  2. The screen states what is never collected, itemized (no camera, no microphone, no other-app content).
  3. The disclosure shows before scheduling, not at exam start, stated.
  4. Learners copy or export the disclosure text.
  5. The disclosure versions; re-consent happens only on material change, logged (LGL-002).
- **Data:** Disclosure versions; consent records.
- **API and events:** Exam routes.
- **UI:** Disclosure screen.
- **Repo placement:** Exam library; exam player.
- **Dependencies:** ARE-347, LGL-002.
- **Acceptance:**
  - [ ] Never-collected list present (UI test).
  - [ ] Re-consent on material change only (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-541 Decline paths

- **Parent / sub-features:** ARE-540.
- **What it does:** declining proctoring shows the stated consequence per exam (alternative session, paper option, or cannot-take) without pressure framing.
- **Rules and edge cases:**
  1. The consequence text comes from the exam's own config, stated by the teacher.
  2. Where no alternative exists, the screen says so plainly without persuasion copy.
  3. Declining never marks the learner anywhere visible to others.
  4. The decision records (LGL-002) and can change before the window closes.
  5. Copy review confirms neutral wording.
- **Data:** Decision rows.
- **API and events:** Exam routes.
- **UI:** Decline flow.
- **Repo placement:** Exam library.
- **Dependencies:** ARE-540, LGL-002.
- **Acceptance:**
  - [ ] Neutral wording (copy review).
  - [ ] Decision reversible pre-window (handler test).
- **Test plan:** Copy review; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-542 Runtime signal transparency

- **Parent / sub-features:** ARE-540.
- **What it does:** during a proctored exam, an indicator shows which signals are active; tapping it lists them live.
- **Rules and edge cases:**
  1. The indicator persists in the exam chrome, non-obstructive.
  2. The live list matches the disclosure exactly; drift fails tests.
  3. Signal events visible to the learner after the exam match what the teacher sees (ARE-473).
  4. The indicator never shows other learners' states.
  5. The display follows reduced-motion and contrast rules (ACC block).
- **Data:** Signal state per attempt.
- **API and events:** Exam routes.
- **UI:** Proctoring indicator.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-001, ARE-473, ARE-540.
- **Acceptance:**
  - [ ] List matches disclosure (unit test).
  - [ ] Post-exam parity (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-543 Post-exam data view

- **Parent / sub-features:** ARE-540.
- **What it does:** after the exam, the learner sees their full proctoring record: events, flags and their plain-word meanings.
- **Rules and edge cases:**
  1. The record lists every event the teacher side sees, with timestamps.
  2. Flags show their rule names and the standard these-are-signals-not-verdicts copy (ARE-473).
  3. The record exports with the attempt bundle (ARE-468).
  4. Retention follows ARE-472 and states on the record.
  5. The view links the dispute flow directly.
- **Data:** Proctoring event rows.
- **API and events:** Exam routes.
- **UI:** Proctoring record.
- **Repo placement:** Results.
- **Dependencies:** ARE-468, ARE-472, ARE-473, ARE-540.
- **Acceptance:**
  - [ ] Record complete vs teacher view (unit test).
  - [ ] Export inclusion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-544 Workspace proctoring policy page

- **Parent / sub-features:** ARE-540.
- **What it does:** each workspace publishes its proctoring policy: which exams use it, what signals, retention, and the appeal route.
- **Rules and edge cases:**
  1. The page renders to members before they join proctored exams.
  2. The policy states signal lists per exam type, matching actual config; drift fails tests.
  3. Changes to policy notify members (ARE-429 lifecycle).
  4. The page exists in both locales.
  5. The page states the app's role honestly: it provides signals; decisions are the workspace's.
- **Data:** Policy text per workspace.
- **API and events:** Workspace routes.
- **UI:** Policy page.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-429, ARE-473, ARE-540.
- **Acceptance:**
  - [ ] Config match (unit test).
  - [ ] Change notification (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-545 No-covert-collection guarantee

- **Parent / sub-features:** ARE-540.
- **What it does:** the app collects no proctoring signals outside disclosed proctored exams; the guarantee is test-covered and documented.
- **Rules and edge cases:**
  1. A test asserts signal hooks are inert outside proctored attempts.
  2. The guarantee states in the policy page and the app privacy notes (PRV lane boundary noted).
  3. Update changes to signal behavior require disclosure version bumps (ARE-540).
  4. Diagnostics (DVO-002) never contain proctoring signal content, only config facts.
  5. The guarantee names its verification method (the test) in the docs.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Docs; policy page.
- **Repo placement:** Docs; workspaces.
- **Dependencies:** ARE-540, ARE-544, DVO-002.
- **Acceptance:**
  - [ ] Inert-outside test passes (CI test).
  - [ ] Guarantee text present (copy check).
- **Test plan:** CI; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
