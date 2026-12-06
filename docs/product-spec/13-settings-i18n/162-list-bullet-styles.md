# 13.162 List and bullet style preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BLT-001, BLT-002, BLT-003, BLT-004, BLT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BLT block: list rendering preferences in reading surfaces (bullet style, numbering format, indent behavior). Editor mechanics live in the notes surface; this file covers display preferences. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BLT-001 Bullet style choice

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Lists.
- **What it does:** the learner chooses the bullet glyph family for reading surfaces: filled, outline or dash, per locale defaults.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to filled.
  2. The choice affects reading surfaces; the editor shows structure markers per its own rules, documented.
  3. Glyph families render from the text pipeline; custom glyphs are out of scope, stated.
  4. The choice applies to exports rendered as documents, following the export's own override where set.
  5. The toggle takes effect immediately.
- **Data:** Per-device style flag.
- **API and events:** Rendering pipeline.
- **UI:** Bullet chooser.
- **Repo placement:** Settings -> Notes -> Lists.
- **Dependencies:** NTE-001, TYP-001.
- **Acceptance:**
  - [ ] Reading-only scope (code review check).
  - [ ] Immediate effect (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bullet families render correctly in RTL (position flips, ARE-033).

### BLT-002 Numbering format for ordered lists

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Lists.
- **What it does:** ordered lists render numbering per locale: Western or Arabic-Indic digits, with lettered and Roman styles where the locale uses them.
- **Rules and edge cases:**
  1. The digit choice follows SET-013 by default with a per-surface override.
  2. Lettered styles use the locale's alphabet (Arabic alphabetical order where the locale is Arabic), documented.
  3. Roman styles render for any locale as a style choice, marked as decorative.
  4. The choice applies to reading surfaces and document exports.
  5. Nested levels cycle styles per the documented progression.
- **Data:** Per-device numbering flags.
- **API and events:** Rendering pipeline.
- **UI:** Numbering chooser.
- **Repo placement:** Settings -> Notes -> Lists.
- **Dependencies:** FMT-001, SET-013.
- **Acceptance:**
  - [ ] Locale alphabet ordering (unit test).
  - [ ] Nesting progression (unit test).
- **Test plan:** Unit.
- **Sources:** cldr-arabic-numbers-dates-bidi-04 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic lettered lists use Arabic letter order.

### BLT-003 Indent density

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Lists.
- **What it does:** the learner chooses list indent density: compact, standard or generous, affecting nested list readability.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to standard.
  2. Compact reduces indent per level with a documented minimum that keeps levels distinguishable.
  3. Density never collapses hierarchy below recognizability; the minimum is enforced.
  4. The choice applies to reading surfaces and exports.
  5. The toggle takes effect immediately.
- **Data:** Per-device density flag.
- **API and events:** Rendering pipeline.
- **UI:** Density chooser.
- **Repo placement:** Settings -> Notes -> Lists.
- **Dependencies:** BLT-001, MDE-003.
- **Acceptance:**
  - [ ] Minimum enforcement (unit test).
  - [ ] Immediate effect (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indents flip side per ARE-033 with identical density behavior.

### BLT-004 Task list rendering

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Lists.
- **What it does:** task lists (checkbox lists) render with the learner's chosen completion style: strikethrough, dim or check-only.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to check-only.
  2. Completion state is content; the style choice is display-only and never rewrites content.
  3. The choice applies to reading surfaces, not the editor's interaction affordances.
  4. Print renders check-only plus the chosen style's print-safe equivalent, documented.
  5. The choice syncs per the display sync opt-in.
- **Data:** Per-device style flag.
- **API and events:** Rendering pipeline.
- **UI:** Completion style chooser.
- **Repo placement:** Settings -> Notes -> Lists.
- **Dependencies:** BLT-001, SYN-001.
- **Acceptance:**
  - [ ] Content untouched (code review check).
  - [ ] Print equivalence (visual check).
- **Test plan:** Code review; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BLT-005 List continuation across surfaces

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Lists.
- **What it does:** lists split across cards or note sections keep their numbering context when rendered together; the learner chooses whether split points show a continuation marker.
- **Rules and edge cases:**
  1. The marker is a small text note (continued), localized, at split boundaries.
  2. Numbering continuity follows the content structure; the marker is display-only.
  3. The choice is per device, defaulting to on for print and off on screen, documented.
  4. The docs state splits never renumber content.
  5. The marker renders in exports equally.
- **Data:** Per-device marker flags.
- **API and events:** Rendering pipeline.
- **UI:** Marker chooser.
- **Repo placement:** Settings -> Notes -> Lists.
- **Dependencies:** BLT-002, CHP-003.
- **Acceptance:**
  - [ ] No renumbering (unit test).
  - [ ] Marker localization (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker text localizes.
