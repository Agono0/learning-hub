# 16.24 Haptics, sound and feedback rules

**Status:** reachable - `apps/web/src/platform/haptic-patterns.ts` exists and the import graph reaches it; `apps/web/tests/haptic-patterns.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover haptics, sound, calm progress feedback, errors, loading and notification feedback. Core accessibility is 16.1.

### HFB-001 Haptic feedback map

- **Parent / sub-features:** HFB-000 haptics. Children HFB-002 to HFB-008.
- **What it does:** A table maps events to haptic patterns on devices that have them, and every haptic has a visual or text twin.
- **Rules and edge cases:**
  1. Events: success, warning, error, selection, drag snap.
  2. Patterns use the platform's standard feedback types.
  3. Haptics never carry unique information.
  4. A master toggle and an intensity option exist.
  5. Devices without haptics skip silently.
  6. The map lives in one file.
- **Data:** `prefs.haptics`.
- **API and events:** none.
- **UI:** a haptics setting.
- **Repo placement:** the map is `apps/web/src/platform/haptic-patterns.ts` (built) beside its existing runtime owner `apps/web/src/platform/haptics.ts`, tests `apps/web/tests/haptic-patterns.test.ts` (built)
- **Dependencies:** VCT-004
- **Acceptance:**
  - [x] Table of five events.
  - [ ] Twins exist (the component's job; nothing checks it).
  - [x] Master toggle (already shipped; the intensity option is built in the map but not yet stored).
  - [x] Silent skip (both paths fall back to the web API and then to nothing).
- **Test plan:** manual on device (unverified until run).
- **Sources:** platform haptic APIs (unverified, not fetched).
- **Baseline:** `[~]` built into the existing owner rather than a new file, because `apps/web/src/platform/haptics.ts` already carries every call site: the map itself lives in `apps/web/src/platform/haptic-patterns.ts` with `apps/web/tests/haptic-patterns.test.ts` (13 cases, verified by running). The five events the spec names are there, each with the platform's own feedback style or a vibration pattern; `resolveHapticIntensity` reads a stored light, medium or heavy choice and falls back to medium, and medium is exactly the behaviour the app shipped before, so nothing moves for a reader who never opens the setting. A device without haptics skips silently because both paths already fall back to the Vibration API and then to nothing. `hapticSelection`, `hapticDragSnap` and `hapticSuccess` are the new event helpers. Still open: no stored column holds the intensity yet, so `setHapticIntensity` has no boot caller and the setting has no switch in the settings screen; the visual or text twin of each haptic is the component's job and nothing checks it; and the feel on a real device is unverified until someone runs it there.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-002 Pencil and ink feedback

- **Parent / sub-features:** HFB-001.
- **What it does:** Ink gives optional subtle feedback for tool changes and erase, and none during writing.
- **Rules and edge cases:**
  1. No haptic during a stroke.
  2. Tool change gives a light tap.
  3. Erase boundaries give a light tap when enabled.
  4. All off by default.
  5. Pencil squeeze and double tap map to tool actions through the OS settings.
  6. Actions can be remapped in app only where the platform allows.
- **Data:** prefs.
- **API and events:** none.
- **UI:** ink settings.
- **Repo placement:** `packages/core/src/feedback/pencil.ts` (new), tests `packages/core/tests/pencil.test.ts` (new)
- **Dependencies:** IKT-001
- **Acceptance:**
  - [ ] No haptic during strokes.
  - [ ] Off by default.
  - [ ] Tool change feedback works.
  - [ ] Remap limits stated.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-003 Sound design rules

- **Parent / sub-features:** HFB-001.
- **What it does:** Sounds are short, optional and quiet by default, and never play in exams or at night mode.
- **Rules and edge cases:**
  1. Default volume is 30 percent of system (proposal).
  2. No sound during quiet hours.
  3. No sound in exam mode.
  4. Every sound is under 1 second except alarms.
  5. Sounds are bundled files with open licences (check unverified).
  6. A mute switch is in the toolbar.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a sound section.
- **Repo placement:** `packages/core/src/feedback/sound.ts` (new), tests `packages/core/tests/sound.test.ts` (new)
- **Dependencies:** VCT-004, NFH-001
- **Acceptance:**
  - [ ] Quiet by default.
  - [ ] None in exam or quiet hours.
  - [ ] Mute in the toolbar.
  - [ ] Licences listed.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-004 Celebration and progress feedback rules

- **Parent / sub-features:** HFB-001.
- **What it does:** Progress feedback is calm: a short text and subtle mark, with no confetti by default.
- **Rules and edge cases:**
  1. Animations are under 400 ms.
  2. Reduced motion shows text only.
  3. No streak loss messages.
  4. No comparison with others.
  5. Completion feedback is skippable.
  6. Copy follows tone rules from LANES.md.
- **Data:** none.
- **API and events:** none.
- **UI:** a completion note.
- **Repo placement:** `packages/core/src/feedback/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** MAG-006
- **Acceptance:**
  - [ ] Under 400 ms.
  - [ ] Reduced motion text only.
  - [ ] No streak loss text.
  - [ ] No comparison.
- **Test plan:** review.
- **Sources:** LANES.md rules (read).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-005 Error feedback rules

- **Parent / sub-features:** HFB-001.
- **What it does:** Errors say what happened, what is safe and what to do, in a fixed order.
- **Rules and edge cases:**
  1. Order: what happened, what is safe, next step.
  2. No blame wording.
  3. Codes sit behind a details link.
  4. Retry is offered when it can help.
  5. Errors that lose data are never hidden.
  6. A copy library holds the strings.
- **Data:** strings file.
- **API and events:** none.
- **UI:** error components.
- **Repo placement:** `packages/core/src/feedback/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** VCT-007
- **Acceptance:**
  - [ ] Fixed order used.
  - [ ] No blame.
  - [ ] Codes behind details.
  - [ ] Library exists.
- **Test plan:** copy review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-006 Loading and skeleton states

- **Parent / sub-features:** HFB-001.
- **What it does:** Loading shows structure fast, announces to screen readers once, and times out with a message.
- **Rules and edge cases:**
  1. Skeleton shows within 100 ms.
  2. Announce once at start and once at end.
  3. Timeout at 15 seconds shows retry (proposal).
  4. Offline shows cached data with a mark.
  5. Spinners have text.
  6. No layout shift on load.
- **Data:** none.
- **API and events:** none.
- **UI:** skeletons.
- **Repo placement:** `packages/core/src/feedback/loading.ts` (new), tests `packages/core/tests/loading.test.ts` (new)
- **Dependencies:** VCT-005
- **Acceptance:**
  - [ ] Skeleton at 100 ms.
  - [ ] Single announce.
  - [ ] Timeout message.
  - [ ] No layout shift.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-007 Notification sound and vibration

- **Parent / sub-features:** HFB-001.
- **What it does:** Reminder sounds and vibration follow the notification center categories and quiet hours.
- **Rules and edge cases:**
  1. Each category has sound and vibration toggles.
  2. Quiet hours silence both.
  3. Critical categories can bypass only when the user allows.
  4. A test notification exists per category.
  5. Settings sync.
  6. Defaults are silent for low priority.
- **Data:** category prefs.
- **API and events:** none.
- **UI:** a category list.
- **Repo placement:** `packages/core/src/feedback/notify.ts` (new), tests `packages/core/tests/notify.test.ts` (new)
- **Dependencies:** NFH-001, HFB-003
- **Acceptance:**
  - [ ] Toggles per category.
  - [ ] Quiet hours respected.
  - [ ] Test notification works.
  - [ ] Low priority silent.
- **Test plan:** manual.
- **Sources:** `packages/core/src/notification-center/index.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HFB-008 Feedback review checklist

- **Parent / sub-features:** HFB-001.
- **What it does:** A checklist per release confirms haptics, sounds and messages follow the rules and are optional.
- **Rules and edge cases:**
  1. Ten checks cover sound, haptic, motion and copy.
  2. Results are stored with the release record.
  3. Failures block the release label.
  4. Only checks that were run are recorded.
  5. Owners are named.
  6. Checklist is in `docs/a11y/`.
- **Data:** files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/feedback/checklist.ts` (new), tests `packages/core/tests/checklist.test.ts` (new)
- **Dependencies:** MAG-008
- **Acceptance:**
  - [ ] Ten checks.
  - [ ] Stored per release.
  - [ ] Failures block.
  - [ ] Honest records.
- **Test plan:** dry run.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
