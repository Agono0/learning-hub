# 13.219 Contents sidebar default state (detailed entries)

Header: repo checked at commit 933b7de. Template: `../00-entry-template.md`. Entry ids: GPY-001+.

This file details the GPY block: whether the table of contents sidebar starts open or closed on documents. Every entry follows the entry template.

### GPY-001 Sidebar default

- **Parent / sub-features:** Settings -> Reading -> Contents
- **What it does:** the sidebar starts open, closed or auto.
- **Rules and edge cases:**
  1. Auto opens it on wide screens and closes it on narrow ones, tested.
  2. The default is auto, tested.
  3. The state applies at document open only, tested.
  4. Manual toggling is never overridden mid-session, tested.
  5. The setting persists per device, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Sidebar default behavior (unit tests).
  - [ ] Sidebar default display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sidebar sits on the reading-start side.

### GPY-002 Sidebar width

- **Parent / sub-features:** Settings -> Reading -> Contents
- **What it does:** the width is narrow, medium or wide within fixed limits.
- **Rules and edge cases:**
  1. Limits keep the reading area above a minimum width, tested.
  2. The default is medium, tested.
  3. Resizing by drag stores the nearest choice, tested.
  4. Long headings truncate with a tooltip, tested.
  5. The setting persists per device, tested.
- **Data:** Per-device width.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker and drag handle.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** GPY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Sidebar width behavior (unit tests).
  - [ ] Sidebar width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handle mirrors in RTL.

### GPY-003 Heading depth

- **Parent / sub-features:** Settings -> Reading -> Contents
- **What it does:** the sidebar shows heading levels one to two, one to three or all.
- **Rules and edge cases:**
  1. The default is one to three, tested.
  2. Deeper levels collapse under their parent, tested.
  3. The current section stays highlighted, tested.
  4. The depth choice never changes the document, tested.
  5. It persists per device, tested.
- **Data:** Per-device depth.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** GPY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Heading depth behavior (unit tests).
  - [ ] Heading depth display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indentation grows toward the reading end.

### GPY-004 Sidebar follows reading

- **Parent / sub-features:** Settings -> Reading -> Contents
- **What it does:** the highlighted section follows the learner's scroll.
- **Rules and edge cases:**
  1. Follow is on by default, tested.
  2. It can be switched off, tested.
  3. Following scrolls the list only when the item leaves view, tested.
  4. It never moves the document, tested.
  5. Reduced motion removes list animation, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** GPY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Sidebar follows reading behavior (unit tests).
  - [ ] Sidebar follows reading display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GPY-005 Sidebar keyboard use

- **Parent / sub-features:** Settings -> Reading -> Contents
- **What it does:** the sidebar is reachable and operable by keyboard.
- **Rules and edge cases:**
  1. A shortcut moves focus to the sidebar, tested.
  2. Arrow keys move through items and Enter jumps, tested.
  3. Escape returns focus to the document, tested.
  4. Focus order is stated and tested, tested.
  5. Shortcuts appear in the shortcut list, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Focus ring.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** GPY-001, the Settings reading options.
- **Acceptance:**
  - [ ] Sidebar keyboard use behavior (unit tests).
  - [ ] Sidebar keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction for expand and collapse.
