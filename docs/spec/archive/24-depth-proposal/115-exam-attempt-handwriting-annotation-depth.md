# 24.115 Exam attempt handwriting annotation depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-798+). Anchors: taking ARE-326, integrity ARE-284, review ARE-744, offline ARE-052.

### ARE-798 Scratch annotation scope

- **Parent / sub-features:** ARE-326.
- **What it does:** during an attempt the learner can handwrite scratch notes on a per-question scratch layer; scratch is the learner's private work space, never graded.
- **Rules and edge cases:**
  1. Each question offers a scratch layer the learner draws on with finger or stylus; the layer belongs to that question only, tested.
  2. Scratch never grades and never shows to teachers; the docs state this plainly.
  3. The scratch toggle shows on devices with touch input; on others the feature stays hidden, documented.
  4. Scratch persists with the in-progress attempt locally so an interrupted attempt restores it (ARE-326 recovery rules).
  5. Scratch clears when the attempt submits, stated before first use.
- **Data:** Scratch strokes per in-progress attempt (local).
- **API and events:** Local persistence.
- **UI:** Scratch layer.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-326.
- **Acceptance:**
  - [ ] Per-question isolation (UI test).
  - [ ] Restore after interruption (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Drawing is direction-neutral; hints localize.

### ARE-799 Scratch tools and honesty

- **Parent / sub-features:** Parent: ARE-798.
- **What it does:** the scratch tool set is deliberately small: pen, eraser, clear; no shapes, text or image import, so scratch stays scratch.
- **Rules and edge cases:**
  1. Tools: one pen width, one eraser, clear-all with confirm; the set documents in help.
  2. No color choices; scratch renders in one neutral tone, stated.
  3. Undo covers the last strokes with a documented depth, tested.
  4. Clear-all asks once per question layer, not globally, tested.
  5. The tool set never grows silently; additions require a spec change, documented.
- **Data:** Stroke rows (local).
- **API and events:** Local persistence.
- **UI:** Scratch toolbar.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-798.
- **Acceptance:**
  - [ ] Tool set (UI test).
  - [ ] Undo depth (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tool labels localize; toolbar placement RTL-correct.

### ARE-800 Scratch and exam integrity

- **Parent / sub-features:** Parent: ARE-798.
- **What it does:** scratch content stays on the device and outside the integrity record; proctored exams state whether scratch is allowed at all.
- **Rules and edge cases:**
  1. The exam's integrity settings include a scratch-allowed flag; proctored exams default it off (ARE-284 rules), tested.
  2. When disallowed, the scratch toggle does not render, tested.
  3. Scratch never uploads and never enters the attempt's integrity evidence, enforced.
  4. The info screen states the scratch availability before the attempt starts.
  5. Scratch is excluded from screen-recording evidence rules where proctoring records the screen; the docs state this interaction honestly.
- **Data:** Integrity flag per exam.
- **API and events:** Exam routes.
- **UI:** Player; info screen.
- **Repo placement:** Exam player; exam info.
- **Dependencies:** ARE-284, ARE-798.
- **Acceptance:**
  - [ ] Flag enforcement (unit test).
  - [ ] No-upload (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Info line localizes.

### ARE-801 Scratch after submission

- **Parent / sub-features:** Parent: ARE-798.
- **What it does:** scratch disappears at submit; review shows answers only, and the learner hears the clear-at-submit rule before their first scratch use.
- **Rules and edge cases:**
  1. Submitting clears all scratch layers for the attempt, enforced.
  2. A first-use hint states the clear-at-submit rule with a do-not-show-again choice, tested.
  3. Review (ARE-744) never displays scratch, enforced.
  4. An attempt restored from interruption keeps scratch until submit (ARE-798), documented.
  5. Unsubmitted abandoned attempts clear scratch with the attempt cleanup rules, documented.
- **Data:** None after submit.
- **API and events:** Local persistence.
- **UI:** First-use hint.
- **Repo placement:** Exam player; review.
- **Dependencies:** ARE-744, ARE-798.
- **Acceptance:**
  - [ ] Clear on submit (unit test).
  - [ ] Hint behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint text localizes.

### ARE-802 Scratch in offline exams

- **Parent / sub-features:** Parent: ARE-798.
- **What it does:** scratch works fully offline inside offline exam packs; nothing about scratch requires a connection.
- **Rules and edge cases:**
  1. Scratch strokes store locally inside the offline attempt package (ARE-052 rules), tested.
  2. Syncing the completed attempt never transmits scratch, enforced (ARE-800).
  3. Offline package size excludes scratch from the estimate shown before download, documented.
  4. Device storage pressure may trim scratch older than the active question with a notice; the rule documents.
  5. The behaviors list in the offline exams help article.
- **Data:** Local strokes inside offline package.
- **API and events:** Local persistence.
- **UI:** Scratch layer.
- **Repo placement:** Exam player (offline).
- **Dependencies:** ARE-052, ARE-798, ARE-800.
- **Acceptance:**
  - [ ] Offline round-trip (integration test).
  - [ ] No transmission (code review check).
- **Test plan:** Integration; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notices localize.

### ARE-803 Scratch accessibility alternatives

- **Parent / sub-features:** Parent: ARE-798.
- **What it does:** learners who cannot draw get a text scratch pad per question with the same privacy and lifecycle rules as drawn scratch.
- **Rules and edge cases:**
  1. Each question's scratch layer offers a text pad alternative; the choice is per question and switchable, tested.
  2. The text pad follows the same rules: private, ungraded, cleared at submit (ARE-798, ARE-801).
  3. The text pad supports the full Arabic input rules (FRM rules), tested.
  4. The scratch surface announces its state changes to assistive tech (ACC rules).
  5. Help lists the alternatives in the accessibility section.
- **Data:** Text scratch rows (local).
- **API and events:** Local persistence.
- **UI:** Text scratch pad.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-798, ARE-801, FRM-004.
- **Acceptance:**
  - [ ] Parity of rules (unit tests).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** Unit; manual.
- **Sources:** Our design; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text pad handles Arabic input; announcements localize.
