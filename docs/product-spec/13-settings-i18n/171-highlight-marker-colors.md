# 13.171 Text highlight and marker colors (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MRK-001, MRK-002, MRK-003, MRK-004, MRK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MRK block: highlight colors and marker styles in reading surfaces (notes, cards, exam review), their palette and meaning rules. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MRK-001 Highlight palette model

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Highlights.
- **What it does:** the learner assigns meanings to a fixed set of highlight colors (for example, yellow for key facts, green for understood); the palette is fixed, meanings are learner-authored.
- **Rules and edge cases:**
  1. The palette offers six documented colors chosen for theme contrast in both light and dark.
  2. Meaning labels are free text per color, optional, length-capped (documented, 40 characters).
  3. The palette renders its contrast validation state per color per theme (design-tokens).
  4. The choice and labels persist per device with a sync opt-in.
  5. The docs state colors carry no built-in semantics; meanings are the learner's convention.
- **Data:** Per-device label rows.
- **API and events:** Rendering layer; design-tokens pipeline.
- **UI:** Palette editor.
- **Repo placement:** Settings -> Notes -> Highlights.
- **Dependencies:** PLT-001, SYN-001, TYP-001.
- **Acceptance:**
  - [ ] Contrast state rendering (UI test).
  - [ ] Label cap (unit test).
- **Test plan:** UI; unit.
- **Sources:** design-tokens.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels accept Arabic text.

### MRK-002 Highlight rendering in RTL text

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Highlights.
- **What it does:** highlights on Arabic text render with correct bidi behavior: spans cover logical ranges, edges round correctly at direction boundaries.
- **Rules and edge cases:**
  1. Highlights store as logical offsets; rendering resolves visual order, never the reverse, tested.
  2. Mixed-direction spans (Arabic with embedded Latin) render continuous with correct edge joins, per the text pipeline.
  3. The marker legend lists colors with their meaning labels, localized.
  4. Print and export render highlights with print-safe contrast (ARE-037 pattern).
  5. The behavior documents with visual examples in help.
- **Data:** Highlight rows on records.
- **API and events:** Rendering pipeline.
- **UI:** Highlight rendering.
- **Repo placement:** Reading surfaces; exports.
- **Dependencies:** ARE-033, ARE-037, MRK-001.
- **Acceptance:**
  - [ ] Logical-offset storage (unit test).
  - [ ] Bidi span rendering (visual check).
- **Test plan:** Unit; visual.
- **Sources:** cldr-arabic-numbers-dates-bidi-04 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Core entry for Arabic highlight correctness.

### MRK-003 Highlight filtering and review

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Highlights.
- **What it does:** the learner filters records by highlight color and reviews all highlights of a color across a record in one list.
- **Rules and edge cases:**
  1. The per-color list shows highlight context (surrounding line) with the record link.
  2. Filtering respects locked-record rules (LCK): locked records show count only.
  3. The list order is document order; the surface states this.
  4. Highlight lists never include content from shared records the learner cannot open.
  5. The list exports per the learner's own export choices (DTA rules).
- **Data:** Highlight rows.
- **API and events:** Library reads under permissions.
- **UI:** Highlight review surface.
- **Repo placement:** Settings -> Notes -> Highlights; library.
- **Dependencies:** DTA-001, LCK-001, MRK-001.
- **Acceptance:**
  - [ ] Permission filtering (handler test).
  - [ ] Context rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Context lines render RTL correctly.

### MRK-004 Highlight accessibility alternatives

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Highlights.
- **What it does:** highlights never carry meaning by color alone: the meaning label reads to screen readers, and a non-color style (underline pattern) can accompany each color.
- **Rules and edge cases:**
  1. Screen readers announce the highlight with its meaning label where set, per ACC-002.
  2. The pattern option (solid, underline, outline) maps per color; patterns render in both themes.
  3. The option persists per device.
  4. Print renders the pattern fallback where color prints poorly, documented.
  5. The rules hold in exam review surfaces equally.
- **Data:** Per-device pattern map.
- **API and events:** Rendering layer.
- **UI:** Pattern chooser.
- **Repo placement:** Settings -> Notes -> Highlights; Settings -> Accessibility.
- **Dependencies:** ACC-004, MRK-001, MRK-002.
- **Acceptance:**
  - [ ] Announcement content (manual scripted pass).
  - [ ] Pattern rendering (visual check).
- **Test plan:** Manual; visual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

### MRK-005 Highlight sync and conflict rules

- **Parent / sub-features:** Parent surface: Settings -> Notes -> Highlights.
- **What it does:** highlights sync with records; overlapping edits on two devices merge by union, with a documented conflict display when ranges collide.
- **Rules and edge cases:**
  1. Sync carries highlights with the record (SYN rules); the choice to sync highlights is part of library sync.
  2. Union merge keeps both highlights on collision; the colliding pair marks with a review affordance.
  3. The learner resolves by keeping one or both; resolution is a normal edit, not a special flow, documented.
  4. Highlights on deleted record versions orphan with a marker (ARE-378 pattern), listed in the record detail.
  5. The merge rules document in help.
- **Data:** Highlight rows with version refs.
- **API and events:** Sync envelope; local persistence.
- **UI:** Conflict affordance.
- **Repo placement:** Reading surfaces; Settings -> Sync.
- **Dependencies:** ARE-378, MRK-001, SYN-002.
- **Acceptance:**
  - [ ] Union merge (unit test).
  - [ ] Orphan marking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** crypto-sync.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
