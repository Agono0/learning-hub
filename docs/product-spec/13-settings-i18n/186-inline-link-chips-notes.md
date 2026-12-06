# 13.186 Inline link chips in notes (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KLN-001, KLN-002, KLN-003, KLN-004, KLN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KLN block: how links inside note text render as inline chips, how they resolve, and how they behave across editing, reading and sync. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KLN-001 Chip rendering contract

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Link display.
- **What it does:** links to records inside the app render as inline chips showing the target's title and type icon, inline with the text flow.
- **Rules and edge cases:**
  1. A chip shows the target title (truncated at a documented length) and the record-type icon; no URL text shows for internal links.
  2. External links render as plain underlined text, never as chips, so internal and external links are visually distinct, documented.
  3. Chips flow with text in both LTR and RTL paragraphs without breaking line layout, tested.
  4. Chip titles update when the target renames, on next render, stated.
  5. The display choice (chips versus plain text) is a setting; default chips.
- **Data:** Per-device display flag.
- **API and events:** Local persistence.
- **UI:** Inline chips.
- **Repo placement:** Note editor; note reading view.
- **Dependencies:** EDT-001, RTL-001, STG-001.
- **Acceptance:**
  - [ ] Chip rendering (UI test).
  - [ ] RTL flow (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chips truncate Arabic titles correctly; RTL flow verified.

### KLN-002 Chip resolution and broken links

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Link display.
- **What it does:** chips resolve against the local library; a chip whose target is missing shows a distinct broken state without losing the note's text.
- **Rules and edge cases:**
  1. Resolution is by stable record id; renaming or moving the target never breaks a chip, documented.
  2. A missing target (deleted or not yet synced) renders the chip in a broken state with its last known title.
  3. Broken chips keep the note fully editable; the underlying link markup is never altered automatically, enforced.
  4. Tapping a broken chip explains the state and offers to remove the link markup, tested.
  5. Sync delivery of the target restores the chip automatically (SYN rules), tested.
- **Data:** Link markup in note text.
- **API and events:** Local persistence; sync.
- **UI:** Chip states.
- **Repo placement:** Note editor; note reading view.
- **Dependencies:** KLN-001, SYN-001.
- **Acceptance:**
  - [ ] Broken-state rendering (UI test).
  - [ ] Sync restore (integration test).
- **Test plan:** UI; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Broken-state text localizes.

### KLN-003 Chip interaction

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Link display.
- **What it does:** tapping a chip opens the target; editing surfaces treat the chip as one unit so partial edits cannot corrupt the link.
- **Rules and edge cases:**
  1. Single tap in reading view opens the target; in the editor, tap selects the chip and a second action opens it, documented.
  2. Chips delete as one unit; backspace at a chip boundary selects it first, tested.
  3. A selected chip offers actions: open, copy link, remove link (keeping the title as plain text), documented.
  4. Chips never nest inside each other; pasting a chip into a chip label converts to plain text, enforced.
  5. Keyboard interaction follows the editor's object-navigation contract (KBD rules).
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Chip actions.
- **Repo placement:** Note editor; note reading view.
- **Dependencies:** EDT-001, KBD-001, KLN-001.
- **Acceptance:**
  - [ ] Atomic delete (UI test).
  - [ ] Action set (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Actions menu localizes; RTL placement correct.

### KLN-004 Chips in exports and print

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Link display.
- **What it does:** exports and print render chips as readable text with the target title; link behavior survives only in formats that support it.
- **Rules and edge cases:**
  1. Markdown exports render chips as standard links with the title as link text, documented.
  2. Print and PDF render the title with a subtle marker; no raw ids or URLs print, tested.
  3. Plain-text exports render the title only, stated.
  4. Exported links to records the recipient cannot access degrade to plain title text, per the sharing rules (SHS).
  5. The export behaviors list in help per format.
- **Data:** None.
- **API and events:** Export routes.
- **UI:** Export previews.
- **Repo placement:** Export flows; print.
- **Dependencies:** KLN-001, SHS-001, and the print surface rules.
- **Acceptance:**
  - [ ] Per-format rendering (unit tests).
  - [ ] Print marker (manual print pass).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Exported text keeps Arabic shaping; markers direction-neutral.

### KLN-005 Chip performance in long notes

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Link display.
- **What it does:** notes with many chips stay responsive: chip rendering is incremental and resolution is batched.
- **Rules and edge cases:**
  1. Chip titles resolve in one batched query per note render, not per chip, documented as the performance contract.
  2. Off-screen chips render lazily as the note scrolls, tested.
  3. The budget: a note with 200 chips scrolls at full frame rate on the reference device, stated.
  4. Title updates re-render only the affected chips, documented.
  5. No chip data caches beyond the surface session (RCL rules).
- **Data:** Render-time cache only.
- **API and events:** Local persistence.
- **UI:** Editor rendering.
- **Repo placement:** Note editor; note reading view.
- **Dependencies:** KLN-001, RCL-002.
- **Acceptance:**
  - [ ] Batched resolution (code review check).
  - [ ] Scroll performance (manual benchmark).
- **Test plan:** Code review; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior beyond text rendering.
