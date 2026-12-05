# 13.400 Chart legend position (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: SGC-001+.

This file details the SGC block: where chart legends sit. Every entry follows the entry template.

### SGC-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** legends sit below, beside or inside the chart.
- **Rules and edge cases:**
  1. Below is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SGC-002 Side

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** the beside position follows the reading direction.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Small screens fall back to below, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** SGC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Side behavior (unit tests).
  - [ ] Side display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### SGC-003 Order

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** legend order matches the chart.
- **Rules and edge cases:**
  1. Order follows the reading direction for horizontal charts, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Keyboard order matches, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** SGC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Order behavior (unit tests).
  - [ ] Order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors.

### SGC-004 Interaction

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** legend items can hide series.
- **Rules and edge cases:**
  1. A toggle has a text name, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Reset shows all, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** SGC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Interaction behavior (unit tests).
  - [ ] Interaction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SGC-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Chart legends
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
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** SGC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
