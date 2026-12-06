# 13.30 Help and documentation settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HLP-001, HLP-002, HLP-003, HLP-004, HLP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HLP-001 In-app help center

- **Parent / sub-features:** FRO-004.
- **What it does:** a searchable help center ships with the app: short articles per feature area, readable offline.
- **Rules and edge cases:**
  1. Articles ship as catalog content with the same translation workflow (TWF block); untranslated articles show the TWF-004 fallback mark.
  2. Search uses the SRC-001 normalization for Arabic content.
  3. Each article links its related settings screen directly.
  4. Articles version with the app; the footer shows the version they describe (ABT-001).
- **Data:** Help article catalog entries.
- **API and events:** Local content.
- **UI:** Help center; article view.
- **Repo placement:** App shell; translation catalog.
- **Dependencies:** ABT-001, FRO-004, SRC-001, TWF-004.
- **Acceptance:**
  - [ ] The center renders fully offline (manual check).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic articles are part of the translation workflow; shaping per ARB-002.

### HLP-002 Contextual help hints

- **Parent / sub-features:** HLP-001.
- **What it does:** screens show a help affordance linking the matching article; the user can turn these off.
- **Rules and edge cases:**
  1. The affordance is one consistent icon in the header; it never moves content.
  2. Off hides all affordances app-wide; the help center stays reachable from settings.
  3. The linked article matches the screen; screens without an article show the center's search.
  4. The setting syncs per account.
- **Data:** Setting value.
- **API and events:** Settings sync.
- **UI:** Help affordance; toggle.
- **Repo placement:** App shell; settings.
- **Dependencies:** HLP-001.
- **Acceptance:**
  - [ ] Off removes the affordance on a fixture screen (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon position mirrors in RTL (LAN-002).

### HLP-003 What's new after update

- **Parent / sub-features:** ABT-004.
- **What it does:** after an update, a one-time screen offers the changelog highlights; dismissing it never returns for that version.
- **Rules and edge cases:**
  1. The screen shows at most 3 highlights with a link to the full changelog (ABT-004).
  2. It never appears during an active exam week when the learner has exams within 2 days (`proposal` courtesy rule); it waits.
  3. Skipping marks the version seen; the archive stays reachable.
  4. Highlights render in the UI locale with the TWF-004 fallback mark where needed.
- **Data:** Seen-version flag per device.
- **API and events:** Local store.
- **UI:** What's new screen.
- **Repo placement:** App shell; update module.
- **Dependencies:** ABT-004, ARE-158, TWF-004.
- **Acceptance:**
  - [ ] A second launch of the same version shows nothing (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (update module verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlight strings are catalog entries.

### HLP-004 Contact and feedback channel

- **Parent / sub-features:** ABT-006.
- **What it does:** help settings list the feedback channels with the support report composer (ABT-006) as the primary path.
- **Rules and edge cases:**
  1. Channels list with plain descriptions of what each is for; no channel auto-sends anything.
  2. The composer link pre-opens with the ABT-001 block attached only after the user confirms.
  3. The section states expected response handling in plain words without SLA claims.
  4. External links open with a leaving-the-app note.
- **Data:** None.
- **API and events:** None.
- **UI:** Feedback section.
- **Repo placement:** Settings; help area.
- **Dependencies:** ABT-001, ABT-006.
- **Acceptance:**
  - [ ] Each link renders its description (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HLP-005 Shortcut and gesture help overlay

- **Parent / sub-features:** KBD-001.
- **What it does:** a quick overlay shows the shortcuts and gestures for the current screen, summoned by the help shortcut.
- **Rules and edge cases:**
  1. The overlay lists only what applies to the current screen, from the same registry as KBD-001.
  2. Custom bindings (KBD-002) reflect in the overlay immediately.
  3. The overlay is screen reader accessible as a plain list (ACC-003).
  4. Gesture entries show only on touch devices.
- **Data:** Shortcut registry (existing from KBD-001).
- **API and events:** None.
- **UI:** Help overlay.
- **Repo placement:** App shell; settings.
- **Dependencies:** ACC-003, KBD-001, KBD-002.
- **Acceptance:**
  - [ ] A rebound shortcut shows its new binding in the overlay (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Glyphs stay LTR (ARB-004); labels are catalog entries.
