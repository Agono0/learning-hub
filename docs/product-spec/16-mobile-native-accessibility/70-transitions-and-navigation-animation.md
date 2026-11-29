# 16.70 Transitions and navigation animation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover screen transitions and motion rules with a reduced motion path. Core accessibility is 16.1.

### TRN-001 Transition catalog
- **Parent / sub-features:** TRN-000 transitions. Children TRN-002 to TRN-008.
- **What it does:** A catalog lists each transition, duration and reduced motion version.
- **Rules and edge cases:**
  1. Durations under 300 ms (proposal).
  2. Reduced version is a fade or none.
  3. Table in spec.
  4. No parallax.
  5. Review per release.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/catalog.ts` (new), tests `packages/core/tests/catalog.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Each has reduced version.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-002 Screen change focus rules
- **Parent / sub-features:** TRN-001.
- **What it does:** After a transition focus lands on the new screen heading.
- **Rules and edge cases:**
  1. Heading focus.
  2. Announce title.
  3. Back restores trigger focus.
  4. Test.
  5. No focus loss.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** TRF-002
- **Acceptance:**
  - [ ] Heading focused.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-003 Page turn animation
- **Parent / sub-features:** TRN-001.
- **What it does:** Page turns animate with a setting and instant when reduced.
- **Rules and edge cases:**
  1. Slide, fade, none.
  2. Default fade.
  3. Setting.
  4. Reduced forces none.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/page.ts` (new), tests `packages/core/tests/page.test.ts` (new)
- **Dependencies:** PTN-001
- **Acceptance:**
  - [ ] Reduced forces none.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-004 Modal and sheet motion
- **Parent / sub-features:** TRN-001.
- **What it does:** Sheets slide short distances and respect reduced motion.
- **Rules and edge cases:**
  1. Distance cap.
  2. Fade alt.
  3. Gesture dismiss with alternative.
  4. Scrim.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/sheets.ts` (new), tests `packages/core/tests/sheets.test.ts` (new)
- **Dependencies:** TRF-006
- **Acceptance:**
  - [ ] Fade alt works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-005 Loading and progress motion
- **Parent / sub-features:** TRN-001.
- **What it does:** Spinners have text and stop under reduced motion with a static form.
- **Rules and edge cases:**
  1. Static indicator.
  2. Text.
  3. No infinite flash.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/loading.ts` (new), tests `packages/core/tests/loading.test.ts` (new)
- **Dependencies:** HLD-004
- **Acceptance:**
  - [ ] Static form exists.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-006 List reorder and drag motion
- **Parent / sub-features:** TRN-001.
- **What it does:** Reorder shows position without heavy animation.
- **Rules and edge cases:**
  1. Placeholder gap.
  2. Reduced instant.
  3. Keyboard reorder.
  4. Announce.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/reorder.ts` (new), tests `packages/core/tests/reorder.test.ts` (new)
- **Dependencies:** GSM-002
- **Acceptance:**
  - [ ] Instant when reduced.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-007 Haptic and motion pairing
- **Parent / sub-features:** TRN-001.
- **What it does:** Motion cues pair with haptics only when enabled.
- **Rules and edge cases:**
  1. Setting.
  2. No motion only info.
  3. Test.
  4. Docs.
  5. Review.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/pairing.ts` (new), tests `packages/core/tests/pairing.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] No motion only info.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-008 Motion tests
- **Parent / sub-features:** TRN-001.
- **What it does:** Tests run with the reduced motion flag on and off.
- **Rules and edge cases:**
  1. Flag matrix.
  2. Duration checks.
  3. Focus checks.
  4. Snapshots.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TRN-001
- **Acceptance:**
  - [ ] Matrix passes.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
