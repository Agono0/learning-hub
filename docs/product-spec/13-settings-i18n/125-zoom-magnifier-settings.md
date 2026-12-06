# 13.125 Zoom and magnifier settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZOM-001, ZOM-002, ZOM-003, ZOM-004, ZOM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZOM-001 Content zoom levels

- **Parent / sub-features:** ACC-003.
- **What it does:** content zoom (distinct from text scaling, FNT-003) scales whole surfaces including media, per surface class.
- **Rules and edge cases:**
  1. The range (50 to 200 percent) states with its interaction with text scaling shown live.
  2. Zoom applies per surface class (study, browser, notes) with independent values.
  3. Zoomed layouts reflow, never pan-clip, tested.
  4. The setting persists per device per class.
  5. Exam surfaces follow the exam's accessibility rules (ARE-242) which always permit zoom, stated.
- **Data:** Zoom prefs per class on device.
- **API and events:** Layout system.
- **UI:** Zoom controls.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** ARE-242, FNT-003, ZOM-002.
- **Acceptance:**
  - [ ] Reflow not clip (UI test).
  - [ ] Per-class independence (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content reflows correctly when zoomed.

### ZOM-002 Pinch and gesture zoom

- **Parent / sub-features:** ZOM-001.
- **What it does:** pinch zoom works on media and document views; the gesture's enablement per surface class lists in settings.
- **Rules and edge cases:**
  1. Media viewers (MED-003) always allow pinch; document views follow the class toggle.
  2. Double-tap zoom targets the tapped region, tested.
  3. Gesture zoom state resets on content change unless pinned, stated.
  4. The settings explain zoom gestures never interfere with study gestures (EGN-004 conflicts resolve by surface).
  5. Both locales document the gestures.
- **Data:** Gesture zoom prefs.
- **API and events:** Layout system; media.
- **UI:** Gesture settings.
- **Repo placement:** Settings; accessibility; media.
- **Dependencies:** EGN-004, MED-003, ZOM-001.
- **Acceptance:**
  - [ ] Reset behavior (UI test).
  - [ ] No gesture conflicts (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ZOM-003 Magnifier for fine content

- **Parent / sub-features:** ZOM-001.
- **What it does:** a magnifier lens helps with dense diacritics and fine print in images, toggled per surface from the view menu.
- **Rules and edge cases:**
  1. The lens offers 2x and 3x, stated.
  2. The lens never alters content; it is display-only, stated.
  3. Lens position follows pointer or touch with edge handling documented.
  4. The lens renders correctly over RTL text.
  5. The feature lists in the accessibility help (HLP block) with a demo in the demo space (SML-003).
- **Data:** Lens state per surface.
- **API and events:** Layout system.
- **UI:** Magnifier lens.
- **Repo placement:** Study; media; notes.
- **Dependencies:** ACC-003, SML-003, ZOM-001.
- **Acceptance:**
  - [ ] Display-only (unit test).
  - [ ] RTL rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tested over vocalized Arabic text.

### ZOM-004 Zoom persistence honesty

- **Parent / sub-features:** ZOM-001.
- **What it does:** zoom levels persist per surface class; content that cannot zoom (fixed-layout exam media) states its limit.
- **Rules and edge cases:**
  1. Non-zoomable content shows a notice naming the reason class.
  2. Persistent zoom reapplies on return to the class, stated.
  3. The settings screen lists which classes currently have non-default zoom.
  4. Reset per class exists beside the global reset.
  5. Sync does not carry zoom values; they are per device, stated.
- **Data:** Zoom prefs on device.
- **API and events:** Layout system.
- **UI:** Zoom settings list.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** ZOM-001, ZOM-002.
- **Acceptance:**
  - [ ] Reapply on return (UI test).
  - [ ] Notice on fixed content (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ZOM-005 Zoom and screenshots

- **Parent / sub-features:** ZOM-001.
- **What it does:** in-app captures (share sheets, ARE-488 previews) render at 100 percent regardless of the learner's zoom, stated.
- **Rules and edge cases:**
  1. The share preview shows the capture at actual output scale.
  2. The docs note OS-level screenshots capture the zoomed view instead.
  3. Print package generation (ARE-522) is unaffected by display zoom, stated.
  4. The rule exists so shared content looks consistent; the docs say so.
  5. No zoom state ever embeds in exported files.
- **Data:** None.
- **API and events:** Export paths.
- **UI:** Share previews.
- **Repo placement:** Sharing; settings.
- **Dependencies:** ARE-488, ARE-522, ZOM-001.
- **Acceptance:**
  - [ ] Capture at 100 percent (unit test).
  - [ ] No zoom in exports (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
