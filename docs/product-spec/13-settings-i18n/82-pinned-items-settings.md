# 13.82 Pinned items settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PIN-001, PIN-002, PIN-003, PIN-004, PIN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PIN-001 Pin decks, notes and exams to home

- **Parent / sub-features:** DSH-001.
- **What it does:** any deck, note or exam pins to a home section; the section orders by drag and caps at 10 pins (`proposal`).
- **Rules and edge cases:**
  1. The cap shows when pinning the tenth item and at the picker.
  2. Pinned items show their live state (due count, exam date).
  3. Unpinning from home and from the object both work.
  4. Archived decks (DEK-003) unpin automatically with a notice.
  5. Pins sync per account.
- **Data:** Pin rows.
- **API and events:** Settings routes; deck routes.
- **UI:** Pin section; picker.
- **Repo placement:** Home; settings.
- **Dependencies:** DEK-003, DSH-001.
- **Acceptance:**
  - [ ] Cap enforced (handler test).
  - [ ] Archive unpins with notice (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PIN-002 Pin suggestions

- **Parent / sub-features:** PIN-001.
- **What it does:** home suggests pinning frequently used items once per item, dismissible per item.
- **Rules and edge cases:**
  1. The suggestion shows usage counts honestly (opened 12 times this week).
  2. Dismissed suggestions never return for that item.
  3. Suggestions never appear when the pin section is full.
  4. No suggestion interrupts a session; they render in the home feed.
  5. Usage data stays local (ANL-001).
- **Data:** Dismissal rows.
- **API and events:** Local metrics.
- **UI:** Suggestion card.
- **Repo placement:** Home.
- **Dependencies:** ANL-001, DSH-004, PIN-001.
- **Acceptance:**
  - [ ] Dismissed item never re-suggests (unit test).
  - [ ] No suggestion at cap (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PIN-003 Pin section behavior at empty states

- **Parent / sub-features:** PIN-001.
- **What it does:** with no pins, the section shows a one-line how-to; with pins all stale (deleted objects), it lists them as broken with cleanup.
- **Rules and edge cases:**
  1. Broken pins (deleted targets) show a marker and a remove action.
  2. The section never renders empty without explanation.
  3. Cleanup of all broken pins is one action with counts.
  4. The how-to line disappears after the first pin.
  5. States render offline.
- **Data:** As pin rows.
- **API and events:** Settings routes.
- **UI:** Empty and broken states.
- **Repo placement:** Home.
- **Dependencies:** PIN-001.
- **Acceptance:**
  - [ ] Broken pins marked (UI test).
  - [ ] Cleanup counts correct (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PIN-004 Exam pin countdown tie-in

- **Parent / sub-features:** PIN-001.
- **What it does:** a pinned exam shows its countdown inline (ARE-158 rules) and the confidence marker (ARE-338) when its date is expected.
- **Rules and edge cases:**
  1. The countdown uses the learner's locale and calendar settings (CAL block).
  2. Expected dates show the expected marker on the pin.
  3. The pin updates on foreground, matching the widget cadence (WID-001).
  4. Tapping the pin opens the exam detail, not the countdown settings.
  5. Passed exams unpin visually into a completed state until dismissed.
- **Data:** Computed from exam rows.
- **API and events:** Exam routes.
- **UI:** Pin rendering.
- **Repo placement:** Home; exams.
- **Dependencies:** ARE-158, ARE-338, CAL-001, PIN-001, WID-001.
- **Acceptance:**
  - [ ] Countdown matches exam date (unit test).
  - [ ] Marker renders for expected dates (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Countdown localizes fully.

### PIN-005 Pin sync conflict policy

- **Parent / sub-features:** PIN-001.
- **What it does:** pin lists merging across devices union by object, with order from the most recently used device, stated in help.
- **Rules and edge cases:**
  1. The merge never drops a pin silently; conflicts beyond the cap keep the most recent 10 with the rest listed in settings.
  2. The overflow list offers re-pinning when space frees.
  3. The policy documents in help (HLP block) in both locales.
  4. Merges log to the sync diagnostics (DVO-002).
  5. No user action is ever required for a merge.
- **Data:** Pin rows with merge metadata.
- **API and events:** Sync engine.
- **UI:** Overflow list.
- **Repo placement:** Settings; home.
- **Dependencies:** DVO-002, HLP-001, PIN-001, SYN-001.
- **Acceptance:**
  - [ ] Union merge keeps all pins (unit test).
  - [ ] Overflow listed (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help in both locales.
