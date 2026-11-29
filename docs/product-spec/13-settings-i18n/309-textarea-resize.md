# 13.309 Textarea resize (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: NGT-001+.

This file details the NGT block: how multi-line fields grow. Every entry follows the entry template.

### NGT-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** text areas stay fixed, grow with text or can be dragged.
- **Rules and edge cases:**
  1. Grow with text is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NGT-002 Maximum height

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** growth stops at a limit.
- **Rules and edge cases:**
  1. The limit is a share of the screen, tested.
  2. The field then scrolls, tested.
  3. Tests cover each, tested.
  4. Typing never jumps the page, tested.
  5. Zoom keeps it usable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** NGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Maximum height behavior (unit tests).
  - [ ] Maximum height display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NGT-003 Resize handle

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** the handle has a keyboard alternative.
- **Rules and edge cases:**
  1. A size menu is available, tested.
  2. The handle has a text name, tested.
  3. Touch targets meet the minimum, tested.
  4. Tests cover each, tested.
  5. The choice persists per device, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** NGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Resize handle behavior (unit tests).
  - [ ] Resize handle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handle sits on the reading end side.

### NGT-004 Character count

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** a count shows near a limit.
- **Rules and edge cases:**
  1. Count is text, tested.
  2. It is spoken at set steps, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Limits are never silent, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** NGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Character count behavior (unit tests).
  - [ ] Character count display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NGT-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Text areas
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** NGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
