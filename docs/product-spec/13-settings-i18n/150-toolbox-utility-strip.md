# 13.150 Toolbox and utility strip (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TBX-001, TBX-002, TBX-003, TBX-004, TBX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TBX block: the in-app utility strip (calculator, scratch pad, quick dictionary, unit notes) available during study and exam-practice surfaces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TBX-001 Toolbox contents and ordering

- **Parent / sub-features:** Parent surface: Settings -> Study -> Toolbox.
- **What it does:** the toolbox offers a documented tool set; the learner chooses which tools appear and their order.
- **Rules and edge cases:**
  1. The tool set lists: calculator, scratch pad, quick dictionary, formula notes; each tool documents its scope.
  2. Order changes via drag with keyboard alternative (KBD-004).
  3. Hidden tools stay available in settings; hiding removes them from the strip only, stated.
  4. The configuration persists per device with a sync opt-in under Sync settings.
  5. The strip caps visible tools at the layout's fit; the rest overflow to a menu (MNU-002 density applies).
- **Data:** Per-device tool order and hidden set.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Toolbox editor.
- **Repo placement:** Settings -> Study -> Toolbox; study surfaces.
- **Dependencies:** KBD-004, MNU-002, SYN-001.
- **Acceptance:**
  - [ ] Overflow behavior (UI test).
  - [ ] Hidden-not-removed (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tool names localize.

### TBX-002 Calculator tool rules

- **Parent / sub-features:** Parent surface: Settings -> Study -> Toolbox.
- **What it does:** the calculator offers basic and scientific modes; its availability during exams is governed by the exam's materials list, stated.
- **Rules and edge cases:**
  1. Mode choice persists per device.
  2. During exam attempts the calculator appears only where the exam's materials list allows it (ARE-600); the strip marks it unavailable otherwise, never hidden ambiguously.
  3. The calculator keeps no history between sessions unless the learner enables tape mode, documented.
  4. Tape mode content is local and clears per RCL retention.
  5. The tool renders numerals per SET-013.
- **Data:** Per-device mode flag; local tape.
- **API and events:** Local computation.
- **UI:** Calculator tool.
- **Repo placement:** Study surfaces; exam player where allowed.
- **Dependencies:** ARE-600, RCL-001, SET-013, TBX-001.
- **Acceptance:**
  - [ ] Exam-availability gating (unit test).
  - [ ] Tape retention (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numeral rendering follows SET-013.

### TBX-003 Scratch pad tool rules

- **Parent / sub-features:** Parent surface: Settings -> Study -> Toolbox.
- **What it does:** the scratch pad is a session-scoped text pad; the learner chooses whether pads persist per record or clear per session.
- **Rules and edge cases:**
  1. The default clears per session; per-record persistence is opt-in.
  2. Persisted pads attach to the record and store with notes data (NTE block), documented.
  3. During exam attempts the pad appears only where the materials list allows scratch work, marked like TBX-002.
  4. Pad content never enters search indexes unless persisted, stated.
  5. The pad supports RTL input automatically (ARE-033).
- **Data:** Session pads; persisted pad rows.
- **API and events:** Local persistence.
- **UI:** Scratch pad tool.
- **Repo placement:** Study surfaces; exam player where allowed.
- **Dependencies:** ARE-600, NTE-001, TBX-001.
- **Acceptance:**
  - [ ] Session clearing (unit test).
  - [ ] Search exclusion for session pads (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL input auto-detects.

### TBX-004 Quick dictionary tool rules

- **Parent / sub-features:** Parent surface: Settings -> Study -> Toolbox.
- **What it does:** the quick dictionary looks up words in the learner's installed dictionaries; it never phones home, stated.
- **Rules and edge cases:**
  1. Lookups run against local dictionary data only; no network calls, verified.
  2. The tool respects the learner's dictionary order preference (DIC block).
  3. Lookup history is local, capped, and clears per RCL rules.
  4. During exam attempts the tool appears only where the materials list allows reference material.
  5. Arabic lookups normalize per the documented Arabic matching rules (ARE-018 pattern).
- **Data:** Local lookup history.
- **API and events:** Reads local dictionary data.
- **UI:** Quick dictionary tool.
- **Repo placement:** Study surfaces; exam player where allowed.
- **Dependencies:** ARE-600, DIC-001, RCL-001, TBX-001.
- **Acceptance:**
  - [ ] No network calls (code review check).
  - [ ] History clearing (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design; arabic-dictionaries-inventory-08 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic normalization applies at match time.

### TBX-005 Toolbox in practice versus exam contexts

- **Parent / sub-features:** Parent surface: Settings -> Study -> Toolbox.
- **What it does:** the toolbox distinguishes practice contexts (always available per settings) from exam contexts (governed by materials lists); the distinction documents on the strip.
- **Rules and edge cases:**
  1. In practice contexts all enabled tools render.
  2. In exam attempts the strip renders allowed tools only, with unavailable ones listed in an info view with the reason (materials list), per ARE-600.
  3. Guest and demo attempts (73-file) apply the demo exam's materials list.
  4. The context rules state in the toolbox settings with examples.
  5. A UI test matrix covers the context combinations, documented.
- **Data:** None beyond tool flags.
- **API and events:** Local state; exam materials config.
- **UI:** Strip states per context.
- **Repo placement:** Study surfaces; exam player.
- **Dependencies:** ARE-600, TBX-001, TBX-002.
- **Acceptance:**
  - [ ] Context matrix tests (UI test set).
  - [ ] Reason display (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
