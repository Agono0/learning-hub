# 13.184 Jump-back banner display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JBX-001, JBX-002, JBX-003, JBX-004, JBX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JBX block: the jump-back banner that offers a return path after deep jumps (search results, links, cross-workspace navigation), its scope, timing and accessibility. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JBX-001 Jump-back offer trigger

- **Parent / sub-features:** Parent surface: Settings -> Navigation -> Jump back.
- **What it does:** after a navigation jump that loses the learner's place (search result open, link follow, cross-workspace jump), a banner offers to return.
- **Rules and edge cases:**
  1. The banner appears only when the jump crossed a surface boundary, defined in the navigation contract (NVG rules).
  2. Ordinary in-list scrolling and tab switches never trigger it, tested.
  3. The offer appears once per jump; dismissing it does not re-offer for that jump.
  4. The feature toggles in settings; default on.
  5. The trigger rules list in help with examples.
- **Data:** Per-device feature flag.
- **API and events:** Local persistence.
- **UI:** Jump-back banner.
- **Repo placement:** Global navigation surfaces.
- **Dependencies:** NVG-001, STG-001.
- **Acceptance:**
  - [ ] Boundary-only triggering (UI test).
  - [ ] Once-per-jump (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings localize; RTL slide direction correct.

### JBX-002 Banner content and timing

- **Parent / sub-features:** Parent surface: Settings -> Navigation -> Jump back.
- **What it does:** the banner names the place it returns to and auto-dismisses; only one jump-back banner shows at a time.
- **Rules and edge cases:**
  1. The banner names the origin surface (for example the search results query or the source record), localized.
  2. Auto-dismiss after a documented duration; acting on the banner or navigating again dismisses it sooner.
  3. A new jump replaces any showing banner with the new offer, tested.
  4. The banner never covers the primary action bar; placement rules document.
  5. The banner respects reduced-motion settings for its entrance (ACC rules).
- **Data:** None.
- **API and events:** None.
- **UI:** Banner surface.
- **Repo placement:** Global navigation surfaces.
- **Dependencies:** ACC-001, JBX-001.
- **Acceptance:**
  - [ ] Replacement behavior (UI test).
  - [ ] Placement (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Origin names localize; truncation correct for Arabic.

### JBX-003 Restoration scope

- **Parent / sub-features:** Parent surface: Settings -> Navigation -> Jump back.
- **What it does:** accepting the banner restores the origin surface with its scroll position and selection, not just the surface itself.
- **Rules and edge cases:**
  1. Restoration returns scroll position, the focused row and any active filter or query, tested.
  2. If the origin surface no longer exists (deleted record), the banner says so and offers the nearest parent surface instead.
  3. Restoration never replays edits; it restores view state only, documented.
  4. The restoration state holds in memory only for the current session.
  5. Cross-workspace jumps restore the origin workspace exactly as left (WSP rules).
- **Data:** Session-only view state.
- **API and events:** Workspace routes.
- **UI:** Banner action.
- **Repo placement:** Global navigation surfaces.
- **Dependencies:** JBX-001, NVG-001, WSP-001.
- **Acceptance:**
  - [ ] Scroll and selection restore (UI test).
  - [ ] Deleted-origin fallback (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fallback text localizes.

### JBX-004 Single-step scope and history privacy

- **Parent / sub-features:** Parent surface: Settings -> Navigation -> Jump back.
- **What it does:** jump back is a single step; the app keeps no persistent jump history list, and session state clears with app data rules.
- **Rules and edge cases:**
  1. The banner offers one step back only; chained returns require repeated jumps, documented.
  2. No persistent jump history is stored or shown anywhere, enforced.
  3. Session view state clears on app restart and on data-clearing actions (RCL rules).
  4. The docs state jump back is a convenience, not a navigation history feature.
  5. Back gestures and the system back behavior remain unchanged (NVG rules).
- **Data:** Session-only state.
- **API and events:** None.
- **UI:** Banner surface.
- **Repo placement:** Global navigation surfaces.
- **Dependencies:** JBX-001, NVG-001, RCL-002.
- **Acceptance:**
  - [ ] No persistent history (code review check).
  - [ ] Session clearing (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help strings localize.

### JBX-005 Keyboard and assistive behavior

- **Parent / sub-features:** Parent surface: Settings -> Navigation -> Jump back.
- **What it does:** the banner is reachable and operable by keyboard and announces to assistive tech without stealing focus.
- **Rules and edge cases:**
  1. The banner announces politely when it appears; focus stays where it is, tested.
  2. A documented key activates the offer while the banner shows.
  3. After restoration, focus lands on the restored row and announces the return, tested.
  4. The banner is reachable in the tab order while visible without trapping focus.
  5. The behaviors list in the accessibility section of help (ACC rules).
- **Data:** None.
- **API and events:** None.
- **UI:** Banner surface.
- **Repo placement:** Global navigation surfaces.
- **Dependencies:** ACC-002, JBX-001, KBD-001.
- **Acceptance:**
  - [ ] Announce behavior (manual scripted pass).
  - [ ] Focus restore (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; RTL focus order correct.
