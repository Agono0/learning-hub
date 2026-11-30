# 16.41 Keyboards, IME and text input

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover keyboard avoidance, composition, layouts, emoji, paste, drag and drop, spellcheck and an input test matrix. Core input is 16.7.

### KYB-001 Soft keyboard avoidance

- **Parent / sub-features:** KYB-000 keyboards. Children KYB-002 to KYB-008.
- **What it does:** When the on screen keyboard opens, the focused field and its action stay visible.
- **Rules and edge cases:**
  1. The page scrolls the field above the keyboard with a margin of 16 px.
  2. Fixed bars move above the keyboard or hide.
  3. Closing the keyboard restores the scroll position.
  4. Split keyboards on tablets are handled.
  5. Floating keyboards do not push content.
  6. A test opens the keyboard on ten forms.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/input/keyboard-avoid.ts` (new), tests `packages/core/tests/keyboard-avoid.test.ts` (new)
- **Dependencies:** VCT-007, TBF-001
- **Acceptance:**
  - [ ] Field visible.
  - [ ] Fixed bars handled.
  - [ ] Position restored.
  - [ ] Ten forms tested.
- **Test plan:** device test (unverified until run).
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KYB-002 Input method editors and composition

- **Parent / sub-features:** KYB-001.
- **What it does:** Text fields work with composition input for Arabic, Chinese, Japanese and predictive text.
- **Rules and edge cases:**
  1. Never act on key events during composition.
  2. Shortcuts ignore composing state.
  3. Search triggers after composition ends or after a pause.
  4. Autocorrect is not disabled by default.
  5. Selection and cursor stay stable.
  6. Tests use composition event traces.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/input/ime.ts` (new), tests `packages/core/tests/ime.test.ts` (new)
- **Dependencies:** VCT-002
- **Acceptance:**
  - [ ] Composition respected.
  - [ ] Shortcuts ignore composing.
  - [ ] Search timing.
  - [ ] Trace tests.
- **Test plan:** trace test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic IME and diacritic entry tested.

### KYB-003 Keyboard layout and language switching

- **Parent / sub-features:** KYB-001.
- **What it does:** The app does not fight the user's layout, and shows the active input language where it matters.
- **Rules and edge cases:**
  1. No forced layout.
  2. Direction follows typed text per paragraph.
  3. Shortcuts use key codes for letters and labels for the layout.
  4. Shortcut labels adapt to the layout.
  5. Language chip in the composer is optional.
  6. Tests with Arabic and US layouts.
- **Data:** none.
- **API and events:** none.
- **UI:** a language chip.
- **Repo placement:** `packages/core/src/input/layout.ts` (new), tests `packages/core/tests/layout.test.ts` (new)
- **Dependencies:** PSG-001
- **Acceptance:**
  - [ ] No forced layout.
  - [ ] Direction per paragraph.
  - [ ] Labels adapt.
  - [ ] Two layouts tested.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Ctrl shortcuts work on the Arabic layout via physical keys.

### KYB-004 Emoji and special characters

- **Parent / sub-features:** KYB-001.
- **What it does:** Emoji and symbols store and render correctly, and do not break search or limits.
- **Rules and edge cases:**
  1. Stored as UTF-8.
  2. Counts use grapheme clusters.
  3. Search treats emoji as text.
  4. Fonts fall back.
  5. Export keeps them.
  6. A test with ZWJ sequences.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/input/emoji.ts` (new), tests `packages/core/tests/emoji.test.ts` (new)
- **Dependencies:** DFT-007
- **Acceptance:**
  - [ ] UTF-8.
  - [ ] Grapheme counts.
  - [ ] Export keeps.
  - [ ] ZWJ test.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KYB-005 Copy and paste fidelity

- **Parent / sub-features:** KYB-001.
- **What it does:** Copy and paste keep structure inside the app and clean formatting from outside.
- **Rules and edge cases:**
  1. In app copy keeps links and structure.
  2. From outside strips styles to the supported set.
  3. Plain paste command exists.
  4. Large pastes warn at 100,000 characters.
  5. Pasting images adds attachments.
  6. Paste never executes content.
- **Data:** none.
- **API and events:** none.
- **UI:** a paste menu.
- **Repo placement:** `packages/core/src/input/paste.ts` (new), tests `packages/core/tests/paste.test.ts` (new)
- **Dependencies:** DFT-003
- **Acceptance:**
  - [ ] In app structure.
  - [ ] Outside cleaned.
  - [ ] Plain paste.
  - [ ] Large warns.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KYB-006 Drag and drop between apps

- **Parent / sub-features:** KYB-001.
- **What it does:** Text, links and files can be dragged in from other apps and out to them where the OS allows.
- **Rules and edge cases:**
  1. Drop zones highlight.
  2. Accepted types follow the ingest list.
  3. Drops show a confirm for files.
  4. Drag out gives text or a file copy.
  5. No drag sends data without the user's gesture.
  6. Keyboard alternative is copy and paste.
- **Data:** none.
- **API and events:** none.
- **UI:** drop zones.
- **Repo placement:** `packages/core/src/input/dnd.ts` (new), tests `packages/core/tests/dnd.test.ts` (new)
- **Dependencies:** SWC-005, WNM-004
- **Acceptance:**
  - [ ] Highlights.
  - [ ] Accepted list.
  - [ ] Confirm files.
  - [ ] Alternative.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KYB-007 Spellcheck and autocorrect

- **Parent / sub-features:** KYB-001.
- **What it does:** Spellcheck follows the OS and can be turned off per field type, for example codes and URLs.
- **Rules and edge cases:**
  1. Off for URL and code fields.
  2. Language follows text.
  3. User dictionary stays with the OS.
  4. No text is sent to our servers.
  5. Setting in the editor menu.
  6. Arabic spellcheck depends on OS support and is stated.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a spellcheck toggle.
- **Repo placement:** `packages/core/src/input/spellcheck.ts` (new), tests `packages/core/tests/spellcheck.test.ts` (new)
- **Dependencies:** KYB-002
- **Acceptance:**
  - [ ] Off for code.
  - [ ] No server send.
  - [ ] Per field setting.
  - [ ] Arabic note.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic spellcheck availability varies by OS (unverified).

### KYB-008 Input testing matrix

- **Parent / sub-features:** KYB-001.
- **What it does:** A matrix of keyboards, layouts and IMEs with the flows tested.
- **Rules and edge cases:**
  1. Rows: Arabic, English, Chinese, Japanese.
  2. Columns: iOS, Android, Windows, macOS, web.
  3. Flows: composer, search, notes.
  4. Default untested.
  5. Dated results.
  6. Only real runs recorded.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/input/matrix.ts` (new), tests `packages/core/tests/matrix.test.ts` (new)
- **Dependencies:** AXR-003
- **Acceptance:**
  - [ ] Matrix.
  - [ ] Flows.
  - [ ] Default untested.
  - [ ] Dated.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
