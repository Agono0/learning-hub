# 25. Platform specific: keyboard and input edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per input failure mode. The keyboard map lives in 12-keyboard-and-input; gesture rules in 34-gestures-and-input-modalities. These entries cover IMEs, layouts, hardware keys and clipboard edge cases.

### PLAT-554 IME composition loss on interruption

- **Parent / sub-features:** 12-keyboard-and-input.
- **What it does:** CJK and Arabic IME state when the app is interrupted.
- **Rules and edge cases:**
  1. Composition state survives app backgrounding; returning mid-composition continues where it stopped (unverified per platform IME) (new rule).
  2. A crash mid-composition loses at most the in-flight composition, never committed text (aligns with PLAT-536 recovery buffer) (new rule).
  3. IME switching mid-composition commits or cancels per platform convention, never corrupts (new rule).
  4. Test matrix includes Japanese, Chinese, Korean and Arabic IMEs (new rule).
- **Data:** Composition state.
- **API and events:** None.
- **UI:** Editor.
- **Repo placement:** Shared editor (`unknown`).
- **Dependencies:** 12-keyboard-and-input entries, PLAT-536.
- **Acceptance:**
  - [ ] Committed text never lost to interruptions.
- **Test plan:** IME interruption matrix.
- **Sources:** IME behavior unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic IME included.

### PLAT-555 Keyboard layout switches

- **Parent / sub-features:** PLAT-554.
- **What it does:** Changing layouts while typing.
- **Rules and edge cases:**
  1. Shortcuts bind to key positions or characters per the 12-keyboard-and-input map; layout switches follow its rules (new rule).
  2. RTL layout switches move cursor behavior per bidi rules (PLAT-526) (new rule).
  3. Layout change mid-shortcut-chord cancels the chord safely (new rule).
  4. The app never overrides the OS layout switcher (new rule).
- **Data:** None.
- **API and events:** Layout change events.
- **UI:** None.
- **Repo placement:** Shared input layer (`unknown`).
- **Dependencies:** PLAT-526, PLAT-554.
- **Acceptance:**
  - [ ] Layout switches never stick keys or wrong-type.
- **Test plan:** Layout toggle while typing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic layout switching verified.

### PLAT-556 Hardware keyboards on mobile

- **Parent / sub-features:** PLAT-554.
- **What it does:** External keyboards on iOS and Android.
- **Rules and edge cases:**
  1. Core desktop shortcuts work on hardware keyboards per the 12-keyboard-and-input map (new rule).
  2. The on-screen keyboard hides when a hardware keyboard is present, per platform convention (new rule).
  3. Keyboard discovery and removal mid-session adapts without restart (new rule).
  4. The keyboard shortcut help overlay lists hardware shortcuts on mobile too (new rule).
- **Data:** None.
- **API and events:** Keyboard attach events.
- **UI:** Shortcut overlay.
- **Repo placement:** `apps/native/` input layers (`unknown`).
- **Dependencies:** PLAT-554.
- **Acceptance:**
  - [ ] Desktop shortcuts work on attached keyboards.
- **Test plan:** Hardware keyboard attach and detach.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Overlay localized.

### PLAT-557 Shortcut conflicts with the OS

- **Parent / sub-features:** 12-keyboard-and-input.
- **What it does:** App shortcuts colliding with system shortcuts.
- **Rules and edge cases:**
  1. OS-reserved shortcuts are never rebound; the map in 12-keyboard-and-input marks them forbidden (new rule).
  2. Collisions found after an OS update re-map to a fallback and note it in release notes (new rule).
  3. User custom shortcuts warn when colliding with known OS shortcuts (new rule).
  4. Accessibility shortcuts (screen readers, switch control) always win over app shortcuts (aligns with PLAT-493) (new rule).
- **Data:** Shortcut bindings.
- **API and events:** None.
- **UI:** Shortcut settings warnings.
- **Repo placement:** Shared input layer (`unknown`).
- **Dependencies:** PLAT-493, PLAT-554.
- **Acceptance:**
  - [ ] No app shortcut shadows an OS or accessibility shortcut.
- **Test plan:** Shortcut audit per OS version.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning strings localized.

### PLAT-558 Dead keys and compose sequences

- **Parent / sub-features:** PLAT-554.
- **What it does:** Accented input via dead keys.
- **Rules and edge cases:**
  1. Dead-key sequences complete or cancel per platform convention; a crash mid-sequence loses only the pending accent (new rule).
  2. Search treats precomposed and decomposed forms as equal (aligns with PLAT-528 normalization) (new rule).
  3. The editor normalizes committed text to NFC on save (proposal) (new rule).
  4. Dead-key behavior is tested on German, French and Arabic keyboard layouts (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Editor.
- **Repo placement:** Shared editor (`unknown`).
- **Dependencies:** PLAT-528, PLAT-554.
- **Acceptance:**
  - [ ] Accented input and search agree on normalization.
- **Test plan:** Dead-key layout matrix.
- **Sources:** NFC choice is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic diacritics covered.

### PLAT-559 Clipboard edge cases

- **Parent / sub-features:** PLAT-554.
- **What it does:** Copy, cut and paste across formats and limits.
- **Rules and edge cases:**
  1. Large clipboard payloads truncate with a notice rather than failing (proposal limit 10 MB) (new rule).
  2. Rich content pastes with format fidelity per the editor rules; plain-text paste always available (new rule).
  3. Sensitive clipboard content (one-time codes, secrets) follows platform clipboard privacy conventions (unverified per platform) (new rule).
  4. Clipboard access on web requires the permission flow; denial falls back to manual paste (new rule).
- **Data:** None.
- **API and events:** Clipboard permission.
- **UI:** Paste notices.
- **Repo placement:** Shared editor (`unknown`).
- **Dependencies:** PLAT-554.
- **Acceptance:**
  - [ ] Every paste path has a working fallback.
- **Test plan:** Clipboard matrix per platform.
- **Sources:** Limits are proposals; privacy conventions unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-560 Switch control and alternative input

- **Parent / sub-features:** PLAT-493.
- **What it does:** Non-keyboard navigation devices.
- **Rules and edge cases:**
  1. Switch control, voice control and head tracking operate all core flows via the same focus system as keyboards (new rule).
  2. Timing-based interactions have no hard timeouts that these devices cannot meet (new rule).
  3. The accessibility audit (PLAT-495) includes one alternative-input pass (new rule).
  4. Platform-specific quirks are documented in help, not worked around silently (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-493, PLAT-495.
- **Acceptance:**
  - [ ] Core flows pass with switch control.
- **Test plan:** Alternative-input audit pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Help docs translated.

### PLAT-561 Emoji and symbol input

- **Parent / sub-features:** PLAT-554.
- **What it does:** Emoji pickers and symbol input.
- **Rules and edge cases:**
  1. Platform emoji pickers work in every text field; no field filters them out (new rule).
  2. Emoji render with platform fonts; cross-platform sync keeps the codepoints, letting each device render its own (new rule).
  3. Emoji in search match by codepoint and by keyword where the platform provides keywords (unverified) (new rule).
  4. ZWJ sequences and skin-tone modifiers count as single graphemes in cursor movement (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Text fields.
- **Repo placement:** Shared editor (`unknown`).
- **Dependencies:** PLAT-554.
- **Acceptance:**
  - [ ] Cursor movement treats emoji as single units.
- **Test plan:** Emoji corpus editing.
- **Sources:** Keyword search unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Emoji plus Arabic mixing verified.
