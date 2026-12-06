# 13.119 Glyph and emoji policy (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GLY-001, GLY-002, GLY-003, GLY-004, GLY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GLY-001 Emoji in chrome versus content

- **Parent / sub-features:** I18N-001.
- **What it does:** app chrome uses a fixed minimal emoji set; learner content renders any emoji; the two policies are documented separately.
- **Rules and edge cases:**
  1. The chrome set lists in the registry with each emoji's meaning and its text fallback.
  2. Chrome emoji never carry sole meaning; a text label or accessible name always exists (ACC-002).
  3. Learner content (cards, notes, exam text) renders the platform emoji set; the app never substitutes.
  4. The policy states emoji rendering varies by platform and version, with no guarantee of identical appearance.
  5. The chrome set localizes meanings in both locales' docs.
- **Data:** Chrome emoji registry.
- **API and events:** Design tokens.
- **UI:** Chrome surfaces.
- **Repo placement:** Global; docs.
- **Dependencies:** ACC-002, I18N-001, TDS-001.
- **Acceptance:**
  - [ ] Registry complete vs code (CI test).
  - [ ] Accessible names present (UI test sweep).
- **Test plan:** CI; UI.
- **Sources:** Our design; platform emoji documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic docs describe each chrome emoji.

### GLY-002 Emoji in bidi text

- **Parent / sub-features:** GLY-001.
- **What it does:** emoji inside Arabic text render with neutral direction and documented placement behavior at direction boundaries.
- **Rules and edge cases:**
  1. Fixture tests cover emoji at RTL-LTR boundaries in strings and lists.
  2. The docs note emoji are direction-neutral and show the expected cluster behavior with examples.
  3. Cursor movement around emoji clusters follows Unicode grapheme rules, tested.
  4. No app logic reorders emoji relative to text.
  5. Known platform rendering differences list where they exist (DEV-005).
- **Data:** None.
- **API and events:** Text rendering.
- **UI:** All text surfaces.
- **Repo placement:** Global.
- **Dependencies:** DEV-005, GLY-001, RTL-004.
- **Acceptance:**
  - [ ] Boundary fixtures pass (unit test).
  - [ ] Grapheme cursor behavior (unit test).
- **Test plan:** Unit.
- **Sources:** Unicode documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### GLY-003 Symbol picker policy

- **Parent / sub-features:** GLY-001.
- **What it does:** in-app symbol pickers (for card icons, tags, pathways) offer a curated set with search, avoiding look-alike confusion.
- **Rules and edge cases:**
  1. The curated set excludes easily confused pairs for small sizes, listed in the picker docs.
  2. Picker search matches localized names in the learner's locale.
  3. Recently used symbols keep per device, stated.
  4. The picker renders symbols at the size they will display.
  5. Custom images instead of symbols follow the media pipeline (MED block), linked.
- **Data:** Curated symbol set; recents on device.
- **API and events:** Design tokens; media.
- **UI:** Symbol picker.
- **Repo placement:** Editors; settings.
- **Dependencies:** GLY-001, MED-001, TAG-001.
- **Acceptance:**
  - [ ] Search localized (UI test).
  - [ ] Size-accurate preview (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic search names included.

### GLY-004 Combining-character safety

- **Parent / sub-features:** GLY-001.
- **What it does:** user text with combining sequences (Arabic diacritics, ZWJ emoji) survives round-trips intact through storage, sync and export.
- **Rules and edge cases:**
  1. Fixture tests cover multi-mark Arabic words and multi-person ZWJ emoji through save, sync and export.
  2. No code path applies NFC/NFKC rewriting to stored content (NRM-002 guarantee).
  3. Truncation for previews cuts at grapheme boundaries, never mid-cluster, tested.
  4. Character counters count grapheme clusters, stated in the counter's help.
  5. The font fallback docs (FNT-005) list cluster-rendering expectations per platform.
- **Data:** None.
- **API and events:** Text pipeline.
- **UI:** All text surfaces.
- **Repo placement:** Global.
- **Dependencies:** FNT-005, NRM-002, RTL-004, SYN-001.
- **Acceptance:**
  - [ ] Round-trip fixtures (CI test).
  - [ ] Grapheme-safe truncation (unit test).
- **Test plan:** CI; unit.
- **Sources:** Unicode documentation; repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic diacritic fixtures included.

### GLY-005 Fallback glyph honesty

- **Parent / sub-features:** GLY-001.
- **What it does:** when a glyph cannot render (missing font support), the app shows the platform fallback and reports the gap in the debug overlay.
- **Rules and edge cases:**
  1. The debug overlay (FNT-005) lists unrenderable codepoints in selected text.
  2. The docs state fallback appearance varies by platform.
  3. No automatic substitution of similar-looking characters ever occurs.
  4. Content with unsupported glyphs still stores, syncs and exports intact (GLY-004).
  5. Learner-facing copy never blames the learner's content for platform gaps.
- **Data:** Missing-glyph reports in overlay.
- **API and events:** Text rendering.
- **UI:** Debug overlay fields.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-001, FNT-005, GLY-004.
- **Acceptance:**
  - [ ] Overlay lists codepoints (UI test).
  - [ ] No substitution (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
