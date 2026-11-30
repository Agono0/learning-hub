# 13.451 Balanced heading wrap (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: MGY-001+.

This file details the MGY block: how long headings break across lines. Every entry follows the entry template.

### MGY-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** headings wrap normally or balance their lines.
- **Rules and edge cases:**
  1. Normal is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MGY-002 Short lines

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** no single word is left alone when avoidable.
- **Rules and edge cases:**
  1. Balance never adds blank lines, tested.
  2. Tests cover long titles, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** MGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Short lines behavior (unit tests).
  - [ ] Short lines display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breaks follow the reading direction.

### MGY-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** Arabic words are not split.
- **Rules and edge cases:**
  1. Breaks happen at spaces only, tested.
  2. Joins stay intact, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** MGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breaks follow the reading direction.

### MGY-004 Fallback

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** engines without balance wrap normally.
- **Rules and edge cases:**
  1. The note is plain text [unverified], tested.
  2. Tests cover the fallback, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** MGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Fallback behavior (unit tests).
  - [ ] Fallback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breaks follow the reading direction.

### MGY-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** MGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
