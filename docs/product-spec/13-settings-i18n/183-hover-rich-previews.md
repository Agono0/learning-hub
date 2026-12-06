# 13.183 Hover rich previews (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HRB-001, HRB-002, HRB-003, HRB-004, HRB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HRB block: rich hover previews on record links and list rows, their content contract, placement, privacy behavior and performance. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HRB-001 Hover trigger and delay

- **Parent / sub-features:** Parent surface: Settings -> Library -> Previews.
- **What it does:** rich previews appear after a hover delay on pointer devices; keyboard focus offers the same preview through an explicit key.
- **Rules and edge cases:**
  1. The hover delay is 400 ms by default and adjustable in settings between 200 and 1000 ms.
  2. Previews never appear on touch devices from taps; the row's normal tap action runs instead, documented.
  3. Keyboard users open the preview with a documented key while the row has focus.
  4. Moving the pointer away or pressing Esc dismisses the preview immediately, tested.
  5. The delay setting persists per device, stated.
- **Data:** Per-device preview prefs.
- **API and events:** Local persistence.
- **UI:** Hover previews; settings slider.
- **Repo placement:** Settings -> Library -> Previews; list surfaces.
- **Dependencies:** KBD-001, STG-001.
- **Acceptance:**
  - [ ] Delay behavior (UI test).
  - [ ] Keyboard path (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings strings localize; preview direction follows RTL.

### HRB-002 Preview content contract

- **Parent / sub-features:** Parent surface: Settings -> Library -> Previews.
- **What it does:** a preview shows a fixed content set: title, type, updated date and a short snippet; the contract caps size and forbids interactive content.
- **Rules and edge cases:**
  1. The fixed set: title, record type icon, last-updated date and a snippet of about 200 characters, documented.
  2. Previews never contain buttons or links; clicking the preview does nothing, stated.
  3. Media records show a thumbnail instead of a snippet (MED rules).
  4. The snippet pulls from the record's own text; locked records follow HRB-004 instead.
  5. Preview width caps at a documented value; long titles truncate with ellipsis.
- **Data:** Reads from local index.
- **API and events:** Local persistence.
- **UI:** Preview card.
- **Repo placement:** List surfaces.
- **Dependencies:** HRB-001, MED-001, THB-001.
- **Acceptance:**
  - [ ] Contract rendering (UI test).
  - [ ] No interactivity (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Snippet truncation correct for Arabic text; dates localize.

### HRB-003 Preview placement and collision

- **Parent / sub-features:** Parent surface: Settings -> Library -> Previews.
- **What it does:** previews place beside the hovered row and flip sides near screen edges; they never cover the row they describe.
- **Rules and edge cases:**
  1. Default placement trails the pointer side of the row; near an edge the preview flips to the opposite side, tested.
  2. The preview never overlaps the source row, enforced.
  3. Near the top or bottom edge the preview shifts vertically to stay on screen.
  4. Placement rules hold under window resize while a preview is open, tested.
  5. RTL layouts mirror the placement logic, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Preview positioning.
- **Repo placement:** List surfaces.
- **Dependencies:** HRB-001, RTL-001.
- **Acceptance:**
  - [ ] Edge flip (UI test).
  - [ ] Resize behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirrored placement verified in RTL.

### HRB-004 Preview privacy for locked content

- **Parent / sub-features:** Parent surface: Settings -> Library -> Previews.
- **What it does:** locked and hidden records never leak content into previews; the preview shows nothing beyond what the surface already shows.
- **Rules and edge cases:**
  1. Locked records show no preview at all, not even a locked notice, when the locked section is in hidden mode (VLT rules).
  2. In visible mode, hovering a locked record shows only the lock state, never title or snippet, enforced.
  3. Previews of shared records show only what the share scope allows (SHS rules).
  4. Preview contents never write to logs or crash reports, enforced.
  5. The privacy rules list in the locked section help.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Preview suppression.
- **Repo placement:** List surfaces; locked section.
- **Dependencies:** LCK-001, SHS-001, VLT-001.
- **Acceptance:**
  - [ ] No-leak (unit test).
  - [ ] Hidden-mode suppression (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Lock-state text localizes.

### HRB-005 Preview performance and caching

- **Parent / sub-features:** Parent surface: Settings -> Library -> Previews.
- **What it does:** previews render from a local snippet cache so hovering stays instant; the cache is memory-only and follows data-clearing rules.
- **Rules and edge cases:**
  1. Snippet text caches in memory at list render time; hovering never triggers a database read on the hot path, documented.
  2. The cache is memory-only and clears on surface close.
  3. The cache clears with the learner's data-clearing actions (RCL rules), enforced.
  4. Preview rendering budget: under one frame on the reference device, stated as the performance contract.
  5. Cache misses render the preview without a snippet rather than delaying it, tested.
- **Data:** Memory-only cache.
- **API and events:** Local persistence.
- **UI:** Preview card.
- **Repo placement:** List surfaces.
- **Dependencies:** HRB-002, RCL-002.
- **Acceptance:**
  - [ ] Clear-on-close (unit test).
  - [ ] Miss behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior beyond text rendering.
