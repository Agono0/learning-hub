# 25. Platform-specific: keyboard and input

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per input surface with the platform rules that differ.

### PLAT-170 Desktop keyboard shortcuts

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Global and in-app shortcuts on Windows, macOS and Linux.
- **Rules and edge cases:**
  1. macOS uses Command as the primary modifier; Windows and Linux use Control; every shortcut table lists both forms (new rule).
  2. No global hotkey is registered by default; a quick-capture hotkey is opt-in per device and shows a conflict error if the OS already owns the combo (new rule).
  3. In-app shortcuts never override text editing: with a text field focused, only editing shortcuts apply (new rule).
  4. Every shortcut has a menu or command-palette equivalent; no feature is shortcut-only.
  5. Shortcuts are remappable per device; conflicts between two app shortcuts are rejected with both actions named (new rule).
- **Data:** Shortcut remaps in settings (`new`, user_settings JSON).
- **API and events:** None.
- **UI:** Shortcuts settings page.
- **Repo placement:** `apps/web/src/platform/` (existing, extend), native menu in `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-040, PLAT-060.
- **Acceptance:**
  - [ ] Every shortcut has a non-keyboard path.
  - [ ] Remap conflicts are rejected with both actions named.
- **Test plan:** Shortcut conflict tests; text-field focus tests.
- **Sources:** Platform HIG conventions; rules are ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Shortcut help localized.

### PLAT-171 Web keyboard and focus behavior

- **Parent / sub-features:** PLAT-080.
- **What it does:** Keyboard behavior inside the web app across browsers.
- **Rules and edge cases:**
  1. Focus order follows reading order including RTL mirroring; tab never lands on hidden or disabled controls (new rule).
  2. Browser-reserved shortcuts are never hijacked; the app shortcut set excludes the reserved list per browser (unverified: maintain the reserved list per browser during implementation).
  3. Focus is trapped inside open modals and restored to the invoker on close (new rule).
  4. A visible focus ring is always present; no stylesheet may remove it without a replacement (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Focus styles, modal behavior.
- **Repo placement:** `apps/web` (existing).
- **Dependencies:** PLAT-080; accessibility rules in lane 11 (cross-reference only, that lane owns contrast and screen readers).
- **Acceptance:**
  - [ ] Modals trap and restore focus.
  - [ ] No reserved browser shortcut is hijacked.
- **Test plan:** Keyboard walkthrough per browser.
- **Sources:** Our design; reserved-shortcut list to be verified per browser.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Focus order mirrors in RTL.

### PLAT-172 Mobile input: IME, autofill and dictation

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** On-screen keyboard behavior on Android and iOS.
- **Rules and edge cases:**
  1. Fields declare their input type so the right keyboard opens: digits for pairing codes (DISC-040), email for sign-in, text with suggestions for titles (new rule).
  2. Autofill hints are set on sign-in fields; password fields use the platform password manager handoff (new rule).
  3. Dictation works in every long-text field; nothing disables the microphone key (new rule).
  4. The keyboard never covers the focused field: the layout resizes or scrolls on both platforms (new rule).
  5. Arabic IME input composes correctly in every text field, including search; composition is never committed early (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Input fields.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** DISC-040.
- **Acceptance:**
  - [ ] Keyboard never covers the focused field.
  - [ ] Arabic composition is never committed early.
- **Test plan:** IME walkthroughs in English and Arabic.
- **Sources:** Platform IME conventions; rules are ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of this entry.

### PLAT-173 Clipboard behavior per platform

- **Parent / sub-features:** PLAT-040, PLAT-080.
- **What it does:** Copy and paste rules across platforms.
- **Rules and edge cases:**
  1. Copy of a code or link writes plain text only; no rich text unless the target field accepts it (new rule).
  2. Web clipboard writes use the async clipboard API and degrade to a selection prompt when denied, never a silent failure (new rule).
  3. Sensitive copies (recovery codes, pairing codes) are marked sensitive on Android so they stay out of clipboard previews (platform API; treat exact API name as unverified) (new rule).
  4. Paste sanitizes markup into plain text in every plain-text field (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Copy buttons, paste handling.
- **Repo placement:** `apps/web/src/platform/` (existing, extend).
- **Dependencies:** PLAT-080, DISC-040.
- **Acceptance:**
  - [ ] Denied clipboard shows the fallback prompt.
  - [ ] Markup paste into plain fields is sanitized.
- **Test plan:** Clipboard tests per platform.
- **Sources:** Clipboard API conventions; sensitive-flag API unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-174 Drag and drop per platform

- **Parent / sub-features:** PLAT-040, PLAT-080.
- **What it does:** File drag-in and content drag rules.
- **Rules and edge cases:**
  1. Desktop accepts files dragged onto the window and creates attachments; web accepts drops on designated zones only, with a visible drop affordance (new rule).
  2. A drop of an unsupported type shows a named error listing accepted types (new rule).
  3. Drops larger than the attachment limit are rejected with the limit named before upload starts (new rule).
  4. Dragging content out of the app exports standard formats: text as plain text, files as files (new rule).
- **Data:** None new.
- **API and events:** None.
- **UI:** Drop zones, drag previews.
- **Repo placement:** `apps/web` (existing), `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-080.
- **Acceptance:**
  - [ ] Oversized drop rejected before upload with the limit named.
  - [ ] Unsupported type error lists accepted types.
- **Test plan:** Drop tests per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Drop affordance mirrors in RTL.
