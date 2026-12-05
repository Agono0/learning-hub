# 13.494 Idle timeout prompt (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: VBC-001+.

This file details the VBC block: how a still session warns before signing out. Every entry follows the entry template.

### VBC-001 Style choices

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
- **What it does:** the prompt shows early, late or not at all.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### VBC-002 Warning

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
- **What it does:** a warning always comes before sign out.
- **Rules and edge cases:**
  1. The countdown is readable, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** VBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Warning behavior (unit tests).
  - [ ] Warning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### VBC-003 Extension

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
- **What it does:** one action keeps the session.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear the warning, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** VBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Extension behavior (unit tests).
  - [ ] Extension display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### VBC-004 Scope

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
- **What it does:** work in progress is saved first.
- **Rules and edge cases:**
  1. Drafts survive sign out, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** VBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### VBC-005 Reset

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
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
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** VBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
