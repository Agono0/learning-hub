# 13.236 Reading text alignment (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GKZ-001, GKZ-002, GKZ-003, GKZ-004, GKZ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GKZ block: how body text lines up at the edges. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GKZ-001 Alignment choices

- **Parent / sub-features:** Settings -> Reading -> Alignment
- **What it does:** alignment is start, justified or center for short blocks.
- **Rules and edge cases:**
  1. Start is the default, tested.
  2. Start means left in left-to-right text and right in right-to-left text, tested.
  3. The setting applies to body text only, tested.
  4. It persists per device, tested.
  5. A preview shows the choice, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Alignment choices behavior (unit tests).
  - [ ] Alignment choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Start alignment follows the text direction.

### GKZ-002 Justified text safety

- **Parent / sub-features:** Settings -> Reading -> Alignment
- **What it does:** justified text never opens large gaps.
- **Rules and edge cases:**
  1. Justify applies only above a minimum line width, tested.
  2. Narrow widths fall back to start, tested.
  3. The fallback never changes the stored choice, tested.
  4. Tests cover narrow widths, tested.
  5. Help text explains the fallback, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** GKZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Justified text safety behavior (unit tests).
  - [ ] Justified text safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic justification uses stretch rules where the platform has them [unverified].

### GKZ-003 Alignment in tables and code

- **Parent / sub-features:** Settings -> Reading -> Alignment
- **What it does:** tables and code blocks ignore the setting.
- **Rules and edge cases:**
  1. Tables keep their own alignment, tested.
  2. Code blocks stay start aligned, tested.
  3. Headings keep their own style, tested.
  4. A note says so, tested.
  5. Tests cover each block, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Note.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** GKZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Alignment in tables and code behavior (unit tests).
  - [ ] Alignment in tables and code display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code blocks stay left to right.

### GKZ-004 Alignment of mixed text

- **Parent / sub-features:** Settings -> Reading -> Alignment
- **What it does:** mixed-direction paragraphs align by their base direction.
- **Rules and edge cases:**
  1. Base direction comes from the first strong letter, tested.
  2. The rule is documented, tested.
  3. The setting never flips the base direction, tested.
  4. Tests cover mixed lines, tested.
  5. Numbers inside Arabic text keep their order, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** GKZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Alignment of mixed text behavior (unit tests).
  - [ ] Alignment of mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bidi order follows the platform algorithm.

### GKZ-005 Alignment reset

- **Parent / sub-features:** Settings -> Reading -> Alignment
- **What it does:** one action restores the default.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** GKZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Alignment reset behavior (unit tests).
  - [ ] Alignment reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
