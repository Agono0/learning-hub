# 17.31 Mobile quick capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the keyboard bar, icon actions, reach, share drafts, floating capture, confirmation and templates. Core capture is 17.1 to 17.16.

### QKA-001 Quick add from the keyboard bar

- **Parent / sub-features:** QKA-000 mobile capture speed. Children QKA-002 to QKA-008.
- **What it does:** A bar above the mobile keyboard adds tag, photo, voice and checklist in one tap.
- **Rules and edge cases:**
  1. Bar appears only in the composer.
  2. Four actions, fixed order.
  3. Each has a name for readers.
  4. Bar respects the safe area.
  5. Hardware keyboards hide it.
  6. Hidden when it covers content.
- **Data:** none.
- **API and events:** none.
- **UI:** a keyboard bar.
- **Repo placement:** `packages/core/src/capture/quick-bar.ts` (new), tests `packages/core/tests/quick-bar.test.ts` (new)
- **Dependencies:** HMS-003, DFT-005
- **Acceptance:**
  - [ ] Four actions.
  - [ ] Named.
  - [ ] Hides with hardware keyboard.
  - [ ] Safe area.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** bar order mirrors for RTL.

### QKA-002 Home screen quick actions

- **Parent / sub-features:** QKA-001.
- **What it does:** Long press on the app icon offers new note, scan and voice where supported.
- **Rules and edge cases:**
  1. Up to 4 actions.
  2. Each opens capture directly.
  3. Locked state follows LKS-001.
  4. Names are short.
  5. Not available on all platforms; list stated.
  6. Works offline.
- **Data:** none.
- **API and events:** none.
- **UI:** icon actions.
- **Repo placement:** `packages/core/src/capture/icon-actions.ts` (new), tests `packages/core/tests/icon-actions.test.ts` (new)
- **Dependencies:** SYS-002
- **Acceptance:**
  - [ ] Four actions.
  - [ ] Lock respected.
  - [ ] Platform list.
  - [ ] Offline.
- **Test plan:** manual.
- **Sources:** platform support (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-003 Single hand reachability

- **Parent / sub-features:** QKA-001.
- **What it does:** Main actions sit within thumb reach on large phones, with a setting to move them.
- **Rules and edge cases:**
  1. Bottom placement for primary actions.
  2. Setting for top or bottom.
  3. Tests on 6.7 inch layout.
  4. Floating button never covers content (move or hide).
  5. Left handed option.
  6. Persisted per device.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a layout setting.
- **Repo placement:** `packages/core/src/capture/reach.ts` (new), tests `packages/core/tests/reach.test.ts` (new)
- **Dependencies:** TBF-001, PEN-001
- **Acceptance:**
  - [ ] Bottom default.
  - [ ] Setting.
  - [ ] Left handed.
  - [ ] No covering.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-004 Drafts from other apps via share

- **Parent / sub-features:** QKA-001.
- **What it does:** Shared text goes to a draft with the source app name when provided.
- **Rules and edge cases:**
  1. Source app name is text from the share.
  2. Draft until saved.
  3. Edit before saving.
  4. Cancel discards the draft.
  5. Large text is truncated with notice.
  6. No automatic filing.
- **Data:** draft.
- **API and events:** none.
- **UI:** a draft sheet.
- **Repo placement:** `packages/core/src/capture/share-draft.ts` (new), tests `packages/core/tests/share-draft.test.ts` (new)
- **Dependencies:** SYS-001, DFT-001
- **Acceptance:**
  - [ ] Source named.
  - [ ] Edit.
  - [ ] Cancel discards.
  - [ ] Truncation notice.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-005 Capture while another app is open

- **Parent / sub-features:** QKA-001.
- **What it does:** A floating capture panel on tablets and desktop opens over another app where the OS allows.
- **Rules and edge cases:**
  1. Panel size is small.
  2. Closes with a tap outside or Escape.
  3. No content read from the other app.
  4. Clipboard only on tap.
  5. Support list stated.
  6. Off by default.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a floating panel.
- **Repo placement:** `packages/core/src/capture/floating.ts` (new), tests `packages/core/tests/floating.test.ts` (new)
- **Dependencies:** WNM-005
- **Acceptance:**
  - [ ] Small panel.
  - [ ] No other app content.
  - [ ] Support stated.
  - [ ] Off default.
- **Test plan:** manual.
- **Sources:** platform overlay rules (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-006 Undo send and capture confirmation

- **Parent / sub-features:** QKA-001.
- **What it does:** Saving shows a confirmation with undo for 10 seconds.
- **Rules and edge cases:**
  1. Toast with undo.
  2. Keyboard path to undo.
  3. Undo removes the capture and its files.
  4. Announced politely once.
  5. No sound by default.
  6. Queue shows pending for offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a toast.
- **Repo placement:** `packages/core/src/capture/confirm.ts` (new), tests `packages/core/tests/confirm.test.ts` (new)
- **Dependencies:** HFB-005, VCT-005
- **Acceptance:**
  - [ ] Toast.
  - [ ] Keyboard undo.
  - [ ] Announced once.
  - [ ] Offline pending.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-007 Templates in quick add

- **Parent / sub-features:** QKA-001.
- **What it does:** Quick add can start from a template with a long press.
- **Rules and edge cases:**
  1. Three templates shown.
  2. Long press picks.
  3. Template choice remembered.
  4. No overwrite of text.
  5. Keyboard path exists.
  6. Built in templates are read only.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a template menu.
- **Repo placement:** `packages/core/src/capture/quick-template.ts` (new), tests `packages/core/tests/quick-template.test.ts` (new)
- **Dependencies:** CXS-008
- **Acceptance:**
  - [ ] Three shown.
  - [ ] Remembered.
  - [ ] No overwrite.
  - [ ] Keyboard path.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-008 Quick capture evidence

- **Parent / sub-features:** QKA-001.
- **What it does:** A table lists quick capture features by platform with state.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Platform columns.
  3. Default untested.
  4. Updated per batch.
  5. No state without a run.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/quick-evidence.ts` (new), tests `packages/core/tests/quick-evidence.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Platforms.
  - [ ] Default untested.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
