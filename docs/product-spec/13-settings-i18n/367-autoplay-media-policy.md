# 13.367 Autoplay media policy (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: DXN-001+.

This file details the DXN block: whether audio and video start by themselves. Every entry follows the entry template.

### DXN-001 Style choices

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** media never starts alone, starts muted, or starts on wifi only.
- **Rules and edge cases:**
  1. Never starts alone is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DXN-002 Wording

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** the setting names each media kind.
- **Rules and edge cases:**
  1. Audio and video are separate, tested.
  2. Text is plain, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** DXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DXN-003 Data use

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** autoplay respects the data saver.
- **Rules and edge cases:**
  1. Data saver turns autoplay off, tested.
  2. The reason is shown as text, tested.
  3. Tests cover each, tested.
  4. Learners can override per item, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** DXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Data use behavior (unit tests).
  - [ ] Data use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DXN-004 Interruptions

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** autoplay never interrupts other audio.
- **Rules and edge cases:**
  1. Other audio keeps priority, tested.
  2. Screen reader speech is never covered, tested.
  3. Tests cover each, tested.
  4. Stop is one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** DXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Interruptions behavior (unit tests).
  - [ ] Interruptions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DXN-005 Reset

- **Parent / sub-features:** Settings -> Media -> Autoplay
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
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** DXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
