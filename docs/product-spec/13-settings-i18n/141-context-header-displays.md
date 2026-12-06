# 13.141 Context header displays (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CTX-001, CTX-002, CTX-003, CTX-004, CTX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CTX block: the context header strip on detail surfaces (deck, note, exam, workspace) that shows where the learner is and what context actions apply. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CTX-001 Breadcrumb depth and labels

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Context header.
- **What it does:** the learner chooses how many breadcrumb levels the context header shows and whether labels truncate or wrap.
- **Rules and edge cases:**
  1. Depth choices are two, three or full path; default is three.
  2. Truncation keeps the first and last segments; the middle collapses to an ellipsis control that expands inline.
  3. Labels use the record's own name; unnamed records show their type and short id, documented.
  4. The choice is per device and takes effect immediately.
  5. The header never shows data beyond the current record's ancestry, stated.
- **Data:** Per-device display flags.
- **API and events:** Reads navigation state only.
- **UI:** Depth and truncation choosers.
- **Repo placement:** Settings -> Appearance -> Context header; detail surfaces.
- **Dependencies:** NVG-001, TBL-001.
- **Acceptance:**
  - [ ] Ellipsis expansion (UI test).
  - [ ] Unnamed-record labeling (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breadcrumb order flips per ARE-033; ellipsis placement follows locale rules.

### CTX-002 Context action strip

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Context header.
- **What it does:** the context header can carry a strip of the most relevant actions for the current record; the learner chooses its visibility and size.
- **Rules and edge cases:**
  1. Visibility toggles per surface group (study, manage, settings).
  2. Actions come from a documented priority list per record type; at most three render, the rest overflow to a menu.
  3. The strip renders text-plus-icon or icon-only per the learner's size choice.
  4. The strip never duplicates the primary action button on the same surface, documented.
  5. The choice persists per device.
- **Data:** Per-device strip flags.
- **API and events:** Reads record context.
- **UI:** Strip choosers.
- **Repo placement:** Settings -> Appearance -> Context header; detail surfaces.
- **Dependencies:** CTX-001, ICN-001, KBD-004.
- **Acceptance:**
  - [ ] Overflow behavior (UI test).
  - [ ] No duplicate primary action (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strip direction flips per ARE-033.

### CTX-003 Sync and save status in header

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Context header.
- **What it does:** the context header can show the record's save and sync state (saved locally, synced, pending); the learner chooses its prominence.
- **Rules and edge cases:**
  1. Prominence choices are: dot indicator only, short text, or hidden; default is dot.
  2. Hidden never suppresses error states; sync errors always surface per ERR rules in the sync lane surface.
  3. States read from the local save journal (JRN block), never guessed from network state.
  4. The indicator's meaning documents in help with the three states listed.
  5. The choice persists per device.
- **Data:** Per-device prominence flag.
- **API and events:** Reads save journal state.
- **UI:** Status prominence chooser.
- **Repo placement:** Settings -> Appearance -> Context header.
- **Dependencies:** CTX-001, JRN-001, SYN-002.
- **Acceptance:**
  - [ ] Error override (unit test).
  - [ ] Journal-sourced states (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State labels localize.

### CTX-004 Record freshness marker

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Context header.
- **What it does:** the header can show how fresh the displayed record is on surfaces that cache (shared decks, workspace views); the learner chooses visibility.
- **Rules and edge cases:**
  1. The marker renders relative time (using the FMT formatter) of last successful refresh.
  2. Stale thresholds are per surface type, documented; beyond threshold the marker adds a refresh action.
  3. The marker never auto-refreshes; refresh is always user-initiated on these surfaces.
  4. The choice is per device, defaulting to visible on shared surfaces only.
  5. The docs state cached views are labeled as cached wherever they appear.
- **Data:** Per-device visibility flag.
- **API and events:** Reads cache metadata.
- **UI:** Freshness chooser.
- **Repo placement:** Settings -> Appearance -> Context header; shared surfaces.
- **Dependencies:** CTX-001, FMT-003, SHS-001.
- **Acceptance:**
  - [ ] Stale threshold and refresh action (UI test).
  - [ ] No auto-refresh (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Relative times localize per FMT rules.

### CTX-005 Header collapse on scroll

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Context header.
- **What it does:** the learner chooses whether the context header collapses to a slim bar on scroll, per platform.
- **Rules and edge cases:**
  1. Choices are always-expanded, collapse-on-scroll, or auto (platform convention); default auto.
  2. Collapsed state keeps the record title and one primary action, documented.
  3. Expand happens on scroll-to-top or tap, with motion respecting ACC-003.
  4. The choice persists per device per platform.
  5. Print and export never render the header chrome.
- **Data:** Per-device collapse flags.
- **API and events:** None beyond local state.
- **UI:** Collapse chooser.
- **Repo placement:** Settings -> Appearance -> Context header.
- **Dependencies:** ACC-003, CTX-001, TBL-001.
- **Acceptance:**
  - [ ] Collapsed content rules (UI test).
  - [ ] Motion honoring (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
