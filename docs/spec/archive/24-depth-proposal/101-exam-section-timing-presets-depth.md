# 24.101 Exam section timing presets depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-714+). Anchors: sections ARE-450, timing ARE-451, accommodations ARE-452, navigation ARE-594.

### ARE-714 Section timing preset model

- **Parent / sub-features:** ARE-450.
- **What it does:** teachers apply timing presets per section (untimed, soft target, hard limit) with named preset sets reusable across exams.
- **Rules and edge cases:**
  1. Preset types are fixed: untimed, soft target (elapsed shown, no enforcement), hard limit (auto-submit at expiry); each documents its behavior.
  2. Named preset sets save per workspace and apply per section; presets carry values, not hidden rules, documented.
  3. Soft targets render the elapsed-versus-target indicator without consequence framing.
  4. Hard limits state their consequence on the pre-start screen and the section gate (ARE-595).
  5. Presets version with the exam; attempts record the applied values.
- **Data:** Preset rows per workspace.
- **API and events:** Exam routes.
- **UI:** Preset editor.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-450, ARE-451, ARE-595.
- **Acceptance:**
  - [ ] Type behavior enforcement (unit tests).
  - [ ] Version recording (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preset names author in the workspace locale.

### ARE-715 Timing warnings and thresholds

- **Parent / sub-features:** ARE-714.
- **What it does:** timed sections issue warnings at configured thresholds (for example, half, 10 minutes, 2 minutes); thresholds are per exam with documented defaults.
- **Rules and edge cases:**
  1. Thresholds are per exam, authored as absolute remaining times; defaults list in the editor.
  2. Warnings render as quiet banners; exam-mode haptics follow HTS-003 context rules.
  3. Warnings never pause the timer and never repeat at the same threshold.
  4. The warning schedule states on the pre-start screen.
  5. Warning delivery logs in the attempt event stream (ARE-570).
- **Data:** Threshold rows per exam.
- **API and events:** Exam routes.
- **UI:** Warning banners.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-570, ARE-714, HTS-003.
- **Acceptance:**
  - [ ] No-repeat rule (unit test).
  - [ ] Logging (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Warning copy ships in both locales.

### ARE-716 Accommodated timing interaction

- **Parent / sub-features:** ARE-714.
- **What it does:** accommodations multiply section times per the approval (ARE-452/656); the interaction with presets is defined and shown.
- **Rules and edge cases:**
  1. Multipliers apply to soft targets and hard limits identically; untimed stays untimed.
  2. The attempt's effective times compute at start and record with the attempt.
  3. The learner sees their effective times on the pre-start screen with the accommodation reference (ARE-656).
  4. Warning thresholds scale proportionally, documented.
  5. The computation is deterministic and unit-tested with fixture multipliers.
- **Data:** Effective time rows per attempt.
- **API and events:** Exam routes.
- **UI:** Pre-start timing display.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-452, ARE-656, ARE-714, ARE-715.
- **Acceptance:**
  - [ ] Multiplier application (unit test).
  - [ ] Threshold scaling (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-717 Timer display formats

- **Parent / sub-features:** ARE-714.
- **What it does:** the in-attempt timer offers display formats (remaining, elapsed, both, hidden) per learner preference within exam policy.
- **Rules and edge cases:**
  1. The exam can mandate a format (for example, no hidden mode in hard-limit sections); mandates state pre-start.
  2. Hidden mode keeps warnings (ARE-715) active; hiding the clock never hides consequences, stated.
  3. The learner's format choice persists per device within policy bounds.
  4. The timer renders per TWF rules (12/24-hour does not apply to durations; durations render hours:minutes:seconds), documented.
  5. Screen-reader announcements of the timer follow a documented cadence (on demand plus at warnings), per ACC-002.
- **Data:** Per-device format choice.
- **API and events:** Exam routes.
- **UI:** Timer display.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-715, TWF-001.
- **Acceptance:**
  - [ ] Policy bounds (unit test).
  - [ ] Warning persistence in hidden mode (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Duration numerals follow SET-013.

### ARE-718 Pause and break rules

- **Parent / sub-features:** ARE-714.
- **What it does:** where an exam allows pauses (practice mode, accommodated breaks), the pause model states its rules: pause limits, timer behavior, and what logs.
- **Rules and edge cases:**
  1. Pause availability is per exam, stated pre-start; graded live exams default to no pause.
  2. During pause the questions hide (pause screen), never merely blur, enforced.
  3. Break accommodations (ARE-656) grant documented pause minutes; consumption shows on the pause screen.
  4. Pause events log in the attempt stream (ARE-570).
  5. The pause screen renders in both locales with the remaining break budget.
- **Data:** Pause event rows.
- **API and events:** Exam routes.
- **UI:** Pause screens.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-570, ARE-656, ARE-714.
- **Acceptance:**
  - [ ] Content hiding (UI test).
  - [ ] Budget accounting (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-719 Timing data in attempt review

- **Parent / sub-features:** ARE-714.
- **What it does:** attempt review renders timing data per section: used time, limits, warnings fired, pauses taken, all from the attempt log.
- **Rules and edge cases:**
  1. The review derives from the log (ARE-570), never from recomputation.
  2. Teachers see timing data per learner in the attempt detail; learners see their own.
  3. Timing data exports with the attempt bundle (ARE-468).
  4. The review states that timing data is factual record, not a conduct judgment, plainly.
  5. The display follows the timezone audit contract (ARE-611).
- **Data:** Derived displays from log rows.
- **API and events:** Exam routes.
- **UI:** Timing review surfaces.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-468, ARE-570, ARE-611, ARE-714.
- **Acceptance:**
  - [ ] Log-derived accuracy (unit test).
  - [ ] Neutral framing (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
