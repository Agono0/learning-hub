# 16.54 Haptics and sound feedback

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover haptic and sound cues and their settings. Core accessibility is 16.1.

### HGT-001 Haptic cue set
- **Parent / sub-features:** HGT-000 haptics. Children HGT-002 to HGT-008.
- **What it does:** A short list of haptic cues for success, error, selection and long press.
- **Rules and edge cases:**
  1. Four cues.
  2. Never the only signal.
  3. Off setting.
  4. Strength follows system.
  5. Names in the spec table.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/cues.ts` (new), tests `packages/core/tests/cues.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Four cues defined.
  - [ ] Off works.
- **Test plan:** Manual on devices.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-002 Sound cue set
- **Parent / sub-features:** HGT-001.
- **What it does:** Optional sounds for capture and timer end.
- **Rules and edge cases:**
  1. Off by default.
  2. Volume follows system.
  3. Short under 1 second.
  4. No sound in silent mode.
  5. Own sounds only, no paid assets.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/sounds.ts` (new), tests `packages/core/tests/sounds.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] Silent mode respected.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-003 Haptics on ink and pen
- **Parent / sub-features:** HGT-001.
- **What it does:** Pen tools give light feedback on tool change and snapping.
- **Rules and edge cases:**
  1. Only on supported devices.
  2. Setting.
  3. Not per stroke.
  4. Battery note.
  5. Tested on one tablet.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] No per stroke haptic.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-004 Haptics with screen readers
- **Parent / sub-features:** HGT-001.
- **What it does:** Cues avoid clashing with screen reader speech.
- **Rules and edge cases:**
  1. Success cue short.
  2. Errors paired with speech.
  3. Setting reduce with reader.
  4. No loops.
  5. Tested with VoiceOver and TalkBack.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/sr.ts` (new), tests `packages/core/tests/sr.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] No clash in test.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-005 Timer and reminder alerts
- **Parent / sub-features:** HGT-001.
- **What it does:** Alerts offer vibration, sound or banner choices with quiet hours.
- **Rules and edge cases:**
  1. Choice per type.
  2. Quiet hours.
  3. Escalation off by default.
  4. Test button.
  5. Persisted.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/alerts.ts` (new), tests `packages/core/tests/alerts.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Quiet hours respected.
  - [ ] Test button works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-006 Deaf and hard of hearing equivalents
- **Parent / sub-features:** HGT-001.
- **What it does:** Every sound has a visual or text twin.
- **Rules and edge cases:**
  1. Flash or banner.
  2. Caption text for audio notes link.
  3. Setting for LED flash where available.
  4. No audio only info.
  5. Audit list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/hoh.ts` (new), tests `packages/core/tests/hoh.test.ts` (new)
- **Dependencies:** HGT-002
- **Acceptance:**
  - [ ] Every sound has twin.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-007 Settings page for feedback
- **Parent / sub-features:** HGT-001.
- **What it does:** One page sets haptics, sounds and alerts.
- **Rules and edge cases:**
  1. Grouped.
  2. Test buttons.
  3. Reset.
  4. Searchable.
  5. Keyboard reachable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/settings.ts` (new), tests `packages/core/tests/settings.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] Reset works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HGT-008 Feedback tests
- **Parent / sub-features:** HGT-001.
- **What it does:** Tests ensure cues are not the only signal and settings are honored.
- **Rules and edge cases:**
  1. Mock engine.
  2. Check text twin exists.
  3. Setting off means silent.
  4. CI.
  5. Device checklist.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/haptics/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] Off means no calls.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
