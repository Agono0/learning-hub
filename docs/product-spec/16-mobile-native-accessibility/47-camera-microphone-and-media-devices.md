# 16.47 Camera, microphone and media devices

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover device permissions, denied states, camera aids, screen capture, audio levels, routes and metadata. Core native work is 16.3.

### CAM-001 Camera and microphone device handling

- **Parent / sub-features:** CAM-000 media devices. Children CAM-002 to CAM-008.
- **What it does:** Camera and microphone choices, permissions and interruptions are handled the same way on every surface.
- **Rules and edge cases:**
  1. Permission is asked at first use with a reason line.
  2. A device picker appears when more than one exists.
  3. The chosen device is remembered per surface.
  4. A phone call or another app taking the device pauses capture and says so.
  5. Resume restores state.
  6. Indicators show when the camera or microphone is on.
- **Data:** prefs.
- **API and events:** event `media.interrupted`.
- **UI:** a device picker and indicator.
- **Repo placement:** `packages/core/src/media/devices.ts` (new), tests `packages/core/tests/devices.test.ts` (new)
- **Dependencies:** CLN-007, LEC-001
- **Acceptance:**
  - [ ] Reason line.
  - [ ] Device picker.
  - [ ] Interruption pauses.
  - [ ] Indicator.
- **Test plan:** manual on devices (unverified until run).
- **Sources:** platform media APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-002 Denied and revoked permissions

- **Parent / sub-features:** CAM-001.
- **What it does:** A denied or revoked permission shows a clear state and a way to continue without it.
- **Rules and edge cases:**
  1. Distinguish denied once from denied permanently.
  2. Link to system settings.
  3. Alternatives offered: type, import a file.
  4. No repeated prompting.
  5. State survives restart.
  6. Tested by toggling in settings.
- **Data:** none.
- **API and events:** none.
- **UI:** a state card.
- **Repo placement:** `packages/core/src/media/denied.ts` (new), tests `packages/core/tests/denied.test.ts` (new)
- **Dependencies:** CAM-001
- **Acceptance:**
  - [ ] States distinct.
  - [ ] Alternatives.
  - [ ] No repeat prompts.
  - [ ] Toggle test.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-003 Camera quality and exposure aids

- **Parent / sub-features:** CAM-001.
- **What it does:** Capture aids help readable photos: focus tap, torch, steady hint and glare warning.
- **Rules and edge cases:**
  1. Focus on tap.
  2. Torch toggle.
  3. Steady hint in text.
  4. Glare warning when the frame has large saturated regions (rule stated).
  5. Resolution cap by setting.
  6. Aids can be turned off.
- **Data:** prefs.
- **API and events:** none.
- **UI:** camera overlays.
- **Repo placement:** `packages/core/src/media/camera-aids.ts` (new), tests `packages/core/tests/camera-aids.test.ts` (new)
- **Dependencies:** SCA-001
- **Acceptance:**
  - [ ] Focus.
  - [ ] Torch.
  - [ ] Glare rule.
  - [ ] Off option.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-004 Screen and window capture

- **Parent / sub-features:** CAM-001.
- **What it does:** Where the platform allows, a screenshot or region can be captured into the inbox.
- **Rules and edge cases:**
  1. User triggered only.
  2. Region select.
  3. The OS prompt is not bypassed.
  4. Saved as image with source note.
  5. Sensitive windows are the user's responsibility; a note says so.
  6. Not offered in exam mode.
- **Data:** attachment.
- **API and events:** event `capture.screen`.
- **UI:** a region tool.
- **Repo placement:** `packages/core/src/media/screen.ts` (new), tests `packages/core/tests/screen.test.ts` (new)
- **Dependencies:** WNM-005, WRK-007
- **Acceptance:**
  - [ ] User triggered.
  - [ ] Region select.
  - [ ] OS prompt kept.
  - [ ] Exam off.
- **Test plan:** manual.
- **Sources:** platform screen capture rules (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-005 Audio level and noise hints

- **Parent / sub-features:** CAM-001.
- **What it does:** The recorder shows a level meter and a text hint when input is too quiet or clipped.
- **Rules and edge cases:**
  1. Meter has a text value.
  2. Hints are text.
  3. No audio processing is applied silently.
  4. Gain is not changed by the app.
  5. Hints can be dismissed.
  6. Works in the long recorder.
- **Data:** none.
- **API and events:** none.
- **UI:** a meter.
- **Repo placement:** `packages/core/src/media/levels.ts` (new), tests `packages/core/tests/levels.test.ts` (new)
- **Dependencies:** LEC-001
- **Acceptance:**
  - [ ] Meter.
  - [ ] Text hints.
  - [ ] No silent processing.
  - [ ] Dismiss.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-006 Headset and Bluetooth handling

- **Parent / sub-features:** CAM-001.
- **What it does:** Route changes (headset plug, Bluetooth) are handled without losing a recording.
- **Rules and edge cases:**
  1. Recording continues on route change when possible.
  2. A notice shows the new input.
  3. Playback pauses on unplug.
  4. Test with wired and Bluetooth devices.
  5. Failure saves what exists.
  6. State is announced.
- **Data:** none.
- **API and events:** none.
- **UI:** a notice.
- **Repo placement:** `packages/core/src/media/routes.ts` (new), tests `packages/core/tests/routes.test.ts` (new)
- **Dependencies:** LEC-001
- **Acceptance:**
  - [ ] Continues.
  - [ ] Notice.
  - [ ] Pause on unplug.
  - [ ] Failure saves.
- **Test plan:** manual.
- **Sources:** unverified until run.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-007 Media files and metadata hygiene

- **Parent / sub-features:** CAM-001.
- **What it does:** Photos and audio strip location and device metadata on share, and keep it locally only if the user chooses.
- **Rules and edge cases:**
  1. Strip on share by default.
  2. Keep option per capture.
  3. Show what metadata exists.
  4. Local copy unchanged.
  5. Export has the same choice.
  6. Test with a geotagged fixture.
- **Data:** none.
- **API and events:** none.
- **UI:** a metadata notice.
- **Repo placement:** `packages/core/src/media/metadata.ts` (new), tests `packages/core/tests/metadata.test.ts` (new)
- **Dependencies:** DFT-006, CLN-001
- **Acceptance:**
  - [ ] Strip on share.
  - [ ] Show metadata.
  - [ ] Keep option.
  - [ ] Fixture test.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CAM-008 Media handling test cases

- **Parent / sub-features:** CAM-001.
- **What it does:** A list of media cases: interruptions, permissions, routes, low storage.
- **Rules and edge cases:**
  1. Each case has steps and expected results.
  2. Run per release on one phone and one tablet.
  3. Failures recorded.
  4. Dated results.
  5. Only real runs recorded.
  6. Linked from the release checklist.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/media/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HLT-001
- **Acceptance:**
  - [ ] Cases listed.
  - [ ] Per release.
  - [ ] Failures.
  - [ ] Dated.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
