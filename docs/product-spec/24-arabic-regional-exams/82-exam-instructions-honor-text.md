# 24.82 Exam instructions and honor text depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-600+). Anchors: lifecycle ARE-017, pre-start ARE-248, legal LGL block, bilingual ARE-480.

### ARE-600 Instruction set model

- **Parent / sub-features:** ARE-248.
- **What it does:** each exam carries an instruction set: general instructions, per-section notes and materials lists, versioned with the exam.
- **Rules and edge cases:**
  1. Instructions version with the exam content (ARE-378); attempts record the version shown.
  2. The pre-start screen renders the full set; sections repeat their notes at section start.
  3. Materials lists state what the learner may use (calculator, scratch paper) per exam.
  4. Instruction text is author content; language tags apply (ARE-480).
  5. The set exports with the exam package (ARE-522).
- **Data:** Instruction blocks per exam version.
- **API and events:** Exam routes.
- **UI:** Instruction screens.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-248, ARE-378, ARE-480, ARE-522.
- **Acceptance:**
  - [ ] Version recorded with attempt (unit test).
  - [ ] Section repeat (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Instructions localize per ARE-485.

### ARE-601 Acknowledgment tracking

- **Parent / sub-features:** ARE-600.
- **What it does:** where an exam requires instruction acknowledgment, the learner confirms before starting; the confirmation records with timestamp.
- **Rules and edge cases:**
  1. The acknowledgment is per attempt, not per exam; retakes re-confirm.
  2. The confirm states what the learner acknowledges (read and understood), in plain words.
  3. The record includes the instruction version.
  4. Skipping is impossible where required; the start button enables only after.
  5. The record includes in the attempt bundle (ARE-468).
- **Data:** Acknowledgment rows.
- **API and events:** Exam routes.
- **UI:** Acknowledge flow.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-468, ARE-600.
- **Acceptance:**
  - [ ] Start gated (handler test).
  - [ ] Bundle inclusion (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-602 Honor text handling

- **Parent / sub-features:** ARE-600.
- **What it does:** workspaces can attach honor text (integrity pledges); the app displays it as workspace content with an honesty note about what pledges do.
- **Rules and edge cases:**
  1. The honor text renders before the attempt where the workspace enables it.
  2. The app states plainly that the pledge is a social commitment; it neither detects nor prevents anything.
  3. The text is workspace-authored; the app provides no template wording claiming legal force.
  4. Pledge acknowledgment records like ARE-601 where required.
  5. The text exists in the workspace's chosen locale or locales.
- **Data:** Honor text rows per workspace.
- **API and events:** Workspace routes; exam routes.
- **UI:** Honor text screen.
- **Repo placement:** Exam player; workspaces.
- **Dependencies:** ARE-544, ARE-600, ARE-601.
- **Acceptance:**
  - [ ] Honesty note present (copy check).
  - [ ] Recording where required (handler test).
- **Test plan:** Copy check; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Workspace authors supply Arabic text.

### ARE-603 Instruction readability standards

- **Parent / sub-features:** ARE-600.
- **What it does:** instruction sets meet readability standards: short sentences, defined terms, and reading-level review in the editor.
- **Rules and edge cases:**
  1. The editor flags long sentences and undefined jargon as suggestions, never blocks.
  2. The standards document in the authoring help (HLP block).
  3. Bilingual exams (ARE-481) review both versions; the checklist tracks per-language review.
  4. Reading-time estimate shows on the pre-start screen, computed from word count, labeled estimate.
  5. The standards apply to workspace-authored honor text equally.
- **Data:** Readability flags.
- **API and events:** Exam routes.
- **UI:** Editor suggestions.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-481, ARE-485, ARE-600, ARE-602, HLP-003.
- **Acceptance:**
  - [ ] Suggestion rendering (UI test).
  - [ ] Estimate labeled (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic readability heuristics marked `proposal`.

### ARE-604 Instruction access during attempts

- **Parent / sub-features:** ARE-600.
- **What it does:** where the exam allows, instructions re-open during the attempt from the player menu; the access rule states pre-start.
- **Rules and edge cases:**
  1. Re-opening never pauses timers unless the exam's pause rules say so (ARE-451).
  2. The in-attempt view marks which instructions changed since acknowledgment (never mid-attempt; version locked).
  3. Materials lists show as a quick reference card.
  4. The access rule records with the attempt.
  5. The menu entry exists in both locales.
- **Data:** Access rule flag per exam.
- **API and events:** Exam routes.
- **UI:** In-attempt instructions.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-451, ARE-600, ARE-601.
- **Acceptance:**
  - [ ] Timer interaction per rules (unit test).
  - [ ] Version locked (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-605 Instruction change communication

- **Parent / sub-features:** ARE-600.
- **What it does:** instruction changes between windows notify enrolled learners with a summary of what changed.
- **Rules and edge cases:**
  1. The change summary lists edited sections, written by the teacher.
  2. Notifications follow ARE-426 rules and the learner's NCH settings.
  3. The next attempt's acknowledgment shows the change summary before confirm.
  4. Changes log in the audit trail (ARE-170).
  5. The summary exists in the exam's languages.
- **Data:** Change summary rows.
- **API and events:** Exam routes; notifications.
- **UI:** Change notices.
- **Repo placement:** Exam library; notifications.
- **Dependencies:** ARE-170, ARE-426, ARE-600, ARE-601, NCH-001.
- **Acceptance:**
  - [ ] Summary shown pre-confirm (UI test).
  - [ ] Trail logging (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
