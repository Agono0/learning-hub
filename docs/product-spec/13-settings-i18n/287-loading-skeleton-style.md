# 13.287 Loading skeleton style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TXC-001, TXC-002, TXC-003, TXC-004, TXC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TXC block: how pages look while content loads. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TXC-001 Loading style choice

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** loading shows placeholder blocks, a spinner or plain text.
- **Rules and edge cases:**
  1. Placeholder blocks are the default, tested.
  2. Plain text is always available, tested.
  3. Reduced motion removes shimmer, tested.
  4. The choice persists per device, tested.
  5. A preview shows each, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; list and page loading.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Loading style choice behavior (unit tests).
  - [ ] Loading style choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Block order follows the layout direction.

### TXC-002 Loading text

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** plain loading text names what is loading.
- **Rules and edge cases:**
  1. One short phrase, tested.
  2. The phrase is announced politely, tested.
  3. Long waits show a longer message, tested.
  4. Cancel appears after a stated delay of ten seconds [unverified], tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; list and page loading.
- **Dependencies:** TXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Loading text behavior (unit tests).
  - [ ] Loading text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TXC-003 Loading and layout shift

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** content replaces placeholders without jumping.
- **Rules and edge cases:**
  1. Placeholders match final sizes, tested.
  2. Tests measure layout shift, tested.
  3. Images reserve space, tested.
  4. Fonts load without reflow where possible, tested.
  5. Focus stays put, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; list and page loading.
- **Dependencies:** TXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Loading and layout shift behavior (unit tests).
  - [ ] Loading and layout shift display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TXC-004 Loading failures

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** a failed load shows a clear message.
- **Rules and edge cases:**
  1. The message says what failed, tested.
  2. Retry is one action, tested.
  3. Offline state is distinct, tested.
  4. Tests cover each, tested.
  5. Screen readers hear the failure, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; list and page loading.
- **Dependencies:** TXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Loading failures behavior (unit tests).
  - [ ] Loading failures display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TXC-005 Loading reset

- **Parent / sub-features:** Settings -> Interface -> Loading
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
- **Repo placement:** Settings -> Interface; list and page loading.
- **Dependencies:** TXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Loading reset behavior (unit tests).
  - [ ] Loading reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
