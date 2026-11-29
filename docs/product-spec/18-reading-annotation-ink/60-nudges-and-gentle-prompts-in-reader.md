# 18.60 Gentle prompts in the reader

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover optional prompts that help reading without pressure. Core reading is 18.4.

### NDG-001 Prompt policy
- **Parent / sub-features:** NDG-000 gentle prompts. Children NDG-002 to NDG-008.
- **What it does:** A policy limits prompts: opt in, rare, dismissible and never during focus mode.
- **Rules and edge cases:**
  1. Max 2 per day (proposal).
  2. Never in exam mode.
  3. Dismiss forever per type.
  4. Quiet hours.
  5. Table of prompts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/policy.ts` (new), tests `packages/core/tests/policy.test.ts` (new)
- **Dependencies:** FCL-004
- **Acceptance:**
  - [ ] Cap enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-002 Resume suggestion
- **Parent / sub-features:** NDG-001.
- **What it does:** After days away a card suggests resuming with the place.
- **Rules and edge cases:**
  1. Once per absence.
  2. Dismiss.
  3. No guilt wording.
  4. Both languages.
  5. Off option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/resume.ts` (new), tests `packages/core/tests/resume.test.ts` (new)
- **Dependencies:** RSM-004
- **Acceptance:**
  - [ ] Once per absence.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-003 Review due suggestion
- **Parent / sub-features:** NDG-001.
- **What it does:** When reviews are due a quiet card shows the count.
- **Rules and edge cases:**
  1. Count only.
  2. No streak.
  3. Dismiss.
  4. Opens session.
  5. Off option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/review.ts` (new), tests `packages/core/tests/review.test.ts` (new)
- **Dependencies:** RCV-003
- **Acceptance:**
  - [ ] Count shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-004 Annotation tidy suggestion
- **Parent / sub-features:** NDG-001.
- **What it does:** Suggests merging very short adjacent highlights.
- **Rules and edge cases:**
  1. Suggestion only.
  2. Preview.
  3. Undo.
  4. Off option.
  5. Rule threshold.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/tidy.ts` (new), tests `packages/core/tests/tidy.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Preview shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-005 Accessibility suggestion
- **Parent / sub-features:** NDG-001.
- **What it does:** If text is tiny or contrast low for the user's system setting, suggest a setting once.
- **Rules and edge cases:**
  1. Once.
  2. Dismiss.
  3. Applies on accept.
  4. Off option.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** WLC-005
- **Acceptance:**
  - [ ] Once only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-006 Prompt wording rules
- **Parent / sub-features:** NDG-001.
- **What it does:** Wording is neutral, short and offers a choice.
- **Rules and edge cases:**
  1. No pressure words.
  2. Two buttons max.
  3. Plain.
  4. Arabic reviewed.
  5. Lint.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/wording.ts` (new), tests `packages/core/tests/wording.test.ts` (new)
- **Dependencies:** TRM-004
- **Acceptance:**
  - [ ] Lint passes.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-007 Prompt history and reset
- **Parent / sub-features:** NDG-001.
- **What it does:** Users see which prompts were dismissed and can reset them.
- **Rules and edge cases:**
  1. List.
  2. Reset all.
  3. Per type.
  4. Local.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/reset.ts` (new), tests `packages/core/tests/reset.test.ts` (new)
- **Dependencies:** NDG-001
- **Acceptance:**
  - [ ] Reset works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-008 Prompt tests
- **Parent / sub-features:** NDG-001.
- **What it does:** Tests for caps and quiet rules.
- **Rules and edge cases:**
  1. Fake clock.
  2. Cap cases.
  3. Focus mode cases.
  4. Dismiss cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** NDG-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
