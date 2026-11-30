# 18.29 History, erase and input

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover undo and redo, gestures, snapshots, erase modes, palm rejection, long sessions and merge. Ink basics are 18.1.

### UND-001 Undo and redo for ink and annotations

- **Parent / sub-features:** UND-000 history. Children UND-002 to UND-008.
- **What it does:** One history per page covers strokes, erases, transforms and annotation edits.
- **Rules and edge cases:**
  1. Undo and redo are keyboard and button actions.
  2. History holds 200 steps per page (proposal).
  3. History is cleared on page close but survives backgrounding.
  4. A gesture groups strokes drawn in quick succession into one step (proposal 1 second).
  5. Undo of a stroke restores its pressure data.
  6. The button state is announced.
- **Data:** session state.
- **API and events:** none.
- **UI:** undo and redo buttons.
- **Repo placement:** `packages/core/src/ink/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** INK-001, LYR-002
- **Acceptance:**
  - [ ] Step limit.
  - [ ] Survives background.
  - [ ] Pressure restored.
  - [ ] State announced.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-002 Two finger undo gestures

- **Parent / sub-features:** UND-001.
- **What it does:** Two finger tap undoes and three finger tap redoes where the platform allows, with a setting.
- **Rules and edge cases:**
  1. Off by default on touch only devices where it conflicts.
  2. Gesture follows OS reserved gestures.
  3. Pencil never triggers it.
  4. A hint shows once.
  5. Setting explains the gesture.
  6. Single pointer alternative exists (SWC-007).
- **Data:** prefs.
- **API and events:** none.
- **UI:** a settings entry.
- **Repo placement:** `packages/core/src/ink/undo-gesture.ts` (new), tests `packages/core/tests/undo-gesture.test.ts` (new)
- **Dependencies:** SWC-007
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Pencil excluded.
  - [ ] Alternative exists.
  - [ ] Hint once.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-003 Version snapshots of a page

- **Parent / sub-features:** UND-001.
- **What it does:** A page keeps up to 10 snapshots the user can browse and restore.
- **Rules and edge cases:**
  1. Snapshot on close and every 30 minutes of edits (proposal).
  2. Restore makes a new snapshot first.
  3. Snapshots store stroke data, not images.
  4. Space cap per page is stated.
  5. Oldest drop first.
  6. Snapshots sync optionally.
- **Data:** `page_snapshots`, migration `074` (placeholder).
- **API and events:** event `ink.snapshot_restored`.
- **UI:** a history view.
- **Repo placement:** `packages/core/src/ink/snapshots.ts` (new), tests `packages/core/tests/snapshots.test.ts` (new)
- **Dependencies:** UND-001, INB-001
- **Acceptance:**
  - [ ] 10 per page.
  - [ ] Restore snapshots first.
  - [ ] Cap stated.
  - [ ] Oldest drop.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-004 Erase modes

- **Parent / sub-features:** UND-001.
- **What it does:** Eraser modes: whole stroke, part of a stroke, and only highlights, each visibly distinct.
- **Rules and edge cases:**
  1. Mode is shown by name and icon.
  2. Pencil eraser end follows the OS.
  3. Partial erase splits strokes.
  4. Locked objects are skipped (LYR-004).
  5. Undo restores split strokes as originals.
  6. Erase size has three steps.
- **Data:** stroke split records.
- **API and events:** none.
- **UI:** an eraser menu.
- **Repo placement:** `packages/core/src/ink/erase.ts` (new), tests `packages/core/tests/erase.test.ts` (new)
- **Dependencies:** LYR-004
- **Acceptance:**
  - [ ] Three modes.
  - [ ] Locked skipped.
  - [ ] Undo restores.
  - [ ] Three sizes.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-005 Palm rejection and input handling

- **Parent / sub-features:** UND-001.
- **What it does:** Touch is ignored while the pencil is near, with a setting to write with a finger.
- **Rules and edge cases:**
  1. Default ignores touch near pencil.
  2. A finger drawing mode exists.
  3. Detection follows platform data.
  4. Tests use recorded input traces.
  5. Failures show as stray marks undoable.
  6. Setting is per device.
- **Data:** prefs.
- **API and events:** none.
- **UI:** an input setting.
- **Repo placement:** `packages/core/src/ink/palm.ts` (new), tests `packages/core/tests/palm.test.ts` (new)
- **Dependencies:** IKT-001
- **Acceptance:**
  - [ ] Default ignores touch.
  - [ ] Finger mode works.
  - [ ] Per device.
  - [ ] Trace tests.
- **Test plan:** trace test.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified; input handling to review).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-006 Ink performance during long sessions

- **Parent / sub-features:** UND-001.
- **What it does:** A page with 50,000 points stays smooth through chunked storage and culling.
- **Rules and edge cases:**
  1. Strokes store in chunks.
  2. Only visible chunks render.
  3. Frame budget is stated in IRQ-001.
  4. Memory is capped.
  5. Save is incremental.
  6. A benchmark records results.
- **Data:** chunks.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/long-session.ts` (new), tests `packages/core/tests/long-session.test.ts` (new)
- **Dependencies:** IRQ-001
- **Acceptance:**
  - [ ] Chunking.
  - [ ] Culling.
  - [ ] Incremental save.
  - [ ] Benchmark.
- **Test plan:** benchmark.
- **Sources:** unmeasured (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-007 Ink conflict handling

- **Parent / sub-features:** UND-001.
- **What it does:** Two devices drawing on one page keep both strokes in time order.
- **Rules and edge cases:**
  1. Strokes carry device id and time.
  2. Merge sorts by time then id.
  3. Erase conflicts keep the erase if later.
  4. The page shows no flicker on merge.
  5. Test with two simulated devices.
  6. Merge never drops a stroke.
- **Data:** stroke metadata.
- **API and events:** event `ink.merged`.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/merge.ts` (new), tests `packages/core/tests/merge.test.ts` (new)
- **Dependencies:** HND-004, LYR-008
- **Acceptance:**
  - [ ] Time order merge.
  - [ ] No stroke dropped.
  - [ ] Erase rule.
  - [ ] Test exists.
- **Test plan:** two device test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### UND-008 History evidence table

- **Parent / sub-features:** UND-001.
- **What it does:** A table lists each history feature with its verification state.
- **Rules and edge cases:**
  1. States: verified, partial, open.
  2. Cites files read.
  3. Open items have next steps.
  4. Updated per batch.
  5. No state without evidence.
  6. Kept in the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/history-evidence.ts` (new), tests `packages/core/tests/history-evidence.test.ts` (new)
- **Dependencies:** UND-001
- **Acceptance:**
  - [ ] Table exists.
  - [ ] Evidence cited.
  - [ ] Next steps.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
