# 16.21 Voice control and screen reader support

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover voice control, dictation, announcements and structure for assistive tech. Core accessibility is 16.1.

### VCT-001 Visible labels match spoken names
- **Parent / sub-features:** VCT-000 voice control. Children VCT-002 to VCT-008.
- **What it does:** Every control has a visible label that matches its accessible name, so speaking the label works.
- **Rules and edge cases:**
  1. The accessible name contains the visible text.
  2. Icon only controls get a spoken name and a visible tooltip.
  3. Duplicate labels on one screen get a position suffix in the name only when needed.
  4. Numbered overlays from the OS must work on every screen.
  5. A lint rule compares label and name.
  6. Dynamic labels update the name in the same render.
- **Data:** none.
- **API and events:** none.
- **UI:** labels.
- **Repo placement:** `packages/core/src/a11y/label-in-name.ts` (new), tests `packages/core/tests/label-in-name.test.ts` (new)
- **Dependencies:** ['A11-001']
- **Acceptance:**
  - [ ] Name contains label on all controls.
  - [ ] Lint exists.
  - [ ] Icon controls have tooltips.
  - [ ] Dynamic labels sync.
- **Test plan:** lint and manual with OS voice control (unverified until run).
- **Sources:** WCAG 2.5.3 (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VCT-002 Dictation into every text field
- **Parent / sub-features:** VCT-001.
- **What it does:** Text fields accept OS dictation and the app does not block paste, composition or auto text events.
- **Rules and edge cases:**
  1. Fields use standard inputs, not canvas text.
  2. Composition events are handled so Arabic and Latin dictation both work.
  3. Auto capitalization and correction are not forced off.
  4. Notes and prompts accept dictation.
  5. Rich editors expose a plain input mode.
  6. A test types by composition events.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/dictation.ts` (new), tests `packages/core/tests/dictation.test.ts` (new)
- **Dependencies:** ['A11-001']
- **Acceptance:**
  - [ ] Dictation works in notes and prompts.
  - [ ] Composition events are handled.
  - [ ] Plain mode exists.
  - [ ] Test passes.
- **Test plan:** composition test, manual dictation.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic dictation inserts text with correct direction and cursor.

### VCT-003 In app voice commands
- **Parent / sub-features:** VCT-001.
- **What it does:** An optional on device command set handles open, next, previous, mark and save, using the OS recognizer only.
- **Rules and edge cases:**
  1. No audio leaves the device by our code.
  2. The command list is short, shown in settings and fixed.
  3. Commands need an activation key or button, not always on listening.
  4. Each command confirms with text and optional sound.
  5. Failure says what was heard only if the OS returned it.
  6. The feature is off by default.
- **Data:** `prefs.voice_commands`.
- **API and events:** event `voice.command` local only.
- **UI:** a mic button with state.
- **Repo placement:** `packages/core/src/voice/commands.ts` (new), tests `packages/core/tests/commands.test.ts` (new)
- **Dependencies:** ['VCT-001', 'PRF-002']
- **Acceptance:**
  - [ ] Off by default.
  - [ ] No audio leaves the device by our code.
  - [ ] Activation required.
  - [ ] Failure feedback is plain.
- **Test plan:** mock recognizer test, manual.
- **Sources:** platform speech APIs (unverified, not fetched); capture voice is 17.7.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VCT-004 Speech and sound alternatives
- **Parent / sub-features:** VCT-001.
- **What it does:** Any information given by sound is also given in text and vibration, and sounds can be turned off.
- **Rules and edge cases:**
  1. Every sound has a text or visual twin.
  2. Sound has a master toggle and a volume.
  3. Alarm like sounds are never the only cue.
  4. Captions exist for audio notes where recognition exists.
  5. Haptic alternatives follow 16.16.
  6. The list of sounds is in the spec table.
- **Data:** `prefs.sounds`.
- **API and events:** none.
- **UI:** a sounds section.
- **Repo placement:** `packages/core/src/a11y/sounds.ts` (new), tests `packages/core/tests/sounds.test.ts` (new)
- **Dependencies:** ['A11-006']
- **Acceptance:**
  - [ ] Every sound has a twin.
  - [ ] Master toggle works.
  - [ ] Captions exist where available.
  - [ ] Table complete.
- **Test plan:** audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VCT-005 Screen reader announcements for dynamic changes
- **Parent / sub-features:** VCT-001.
- **What it does:** Toasts, progress and sync status reach screen readers politely without stealing focus.
- **Rules and edge cases:**
  1. Status messages use polite live regions.
  2. Errors use assertive regions only when blocking.
  3. Progress announces at 25 percent steps (proposal).
  4. A toast stays at least 6 seconds or until dismissed when it holds an action.
  5. Identical messages are not repeated within 5 seconds.
  6. A test collects announcements per flow.
- **Data:** none.
- **API and events:** none.
- **UI:** live regions.
- **Repo placement:** `packages/core/src/a11y/announce.ts` (new), tests `packages/core/tests/announce.test.ts` (new)
- **Dependencies:** ['A11-003']
- **Acceptance:**
  - [ ] Polite and assertive used correctly.
  - [ ] Progress steps limited.
  - [ ] Toasts with actions persist.
  - [ ] Dedupe works.
- **Test plan:** test with a live region collector.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VCT-006 Headings, landmarks and reading order
- **Parent / sub-features:** VCT-001.
- **What it does:** Pages use one h1, ordered headings and landmarks so screen reader users can jump.
- **Rules and edge cases:**
  1. One h1 per route.
  2. No skipped heading levels.
  3. Landmarks are main, nav, aside and banner.
  4. DOM order matches visual order.
  5. Custom cards expose a heading for their title.
  6. A lint step checks levels.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/structure.ts` (new), tests `packages/core/tests/structure.test.ts` (new)
- **Dependencies:** ['A11-001']
- **Acceptance:**
  - [ ] One h1 per route.
  - [ ] No skipped levels.
  - [ ] Landmarks exist.
  - [ ] Order matches.
- **Test plan:** axe style check (the tool choice is open; unverified).
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VCT-007 Forms and errors
- **Parent / sub-features:** VCT-001.
- **What it does:** Forms label every field, group related fields and explain errors in text next to the field.
- **Rules and edge cases:**
  1. Labels are programmatic.
  2. Error text names the field and the fix.
  3. Focus moves to the first error on submit.
  4. Required is stated in words.
  5. Autocomplete tokens are set for known fields.
  6. Errors never clear a field.
- **Data:** none.
- **API and events:** none.
- **UI:** inline errors.
- **Repo placement:** `packages/core/src/a11y/forms.ts` (new), tests `packages/core/tests/forms.test.ts` (new)
- **Dependencies:** ['A11-001']
- **Acceptance:**
  - [ ] All fields labeled.
  - [ ] Focus moves to first error.
  - [ ] Required stated.
  - [ ] No field is cleared.
- **Test plan:** form test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VCT-008 Math and charts for screen readers
- **Parent / sub-features:** VCT-001.
- **What it does:** Formulas and charts have text alternatives: spoken math and a data table behind each chart.
- **Rules and edge cases:**
  1. Formulas carry an accessible label with spoken form.
  2. Charts offer a table view.
  3. Colors alone never carry meaning.
  4. Long descriptions are reachable by a link.
  5. Handwritten math (TLR) shows recognized text as the alternative.
  6. Missing alternatives are listed in a report, not hidden.
- **Data:** none.
- **API and events:** none.
- **UI:** a table view toggle.
- **Repo placement:** `packages/core/src/a11y/math-charts.ts` (new), tests `packages/core/tests/math-charts.test.ts` (new)
- **Dependencies:** ['TLR-001']
- **Acceptance:**
  - [ ] Formulas have spoken text.
  - [ ] Charts have a table view.
  - [ ] Missing alternatives are reported.
  - [ ] Color is never alone.
- **Test plan:** audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic math uses the same spoken text with direction marks.
