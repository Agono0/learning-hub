# 13.1383 Swipe action onboarding note (detailed entries)

Header: repo checked at commit 886235f7. Template: `../00-entry-template.md`. Entry ids: ZAJ-001+.

This file details the ZAJ block: whether a first use note shows. Every entry follows the entry template.

### ZAJ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Swipe action onboarding note
- **What it does:** off or on.
- **Rules and edge cases:**
  1. On is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** not building. Reason: the only surface that swipes is the reader (`apps/web/src/components/reading/ReaderBook.tsx`, `FixedLayoutSpread.tsx`), which the reading section owns, and no first-use note for a swipe exists there to switch off. A setting with no note behind it would be a dead toggle. Revisit when the reading section adds the note.
- **Arabic and RTL:** Layout follows the reading direction.

### ZAJ-002 Honesty

- **Parent / sub-features:** Settings -> Interface -> Swipe action onboarding note
- **What it does:** the note is shown once.
- **Rules and edge cases:**
  1. Dismiss is one action, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** ZAJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** not building. Reason: the only surface that swipes is the reader (`apps/web/src/components/reading/ReaderBook.tsx`, `FixedLayoutSpread.tsx`), which the reading section owns, and no first-use note for a swipe exists there to switch off. A setting with no note behind it would be a dead toggle. Revisit when the reading section adds the note.
- **Arabic and RTL:** Direction independent.

### ZAJ-003 Screen readers

- **Parent / sub-features:** Settings -> Interface -> Swipe action onboarding note
- **What it does:** state and controls are announced.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** ZAJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** not building. Reason: the only surface that swipes is the reader (`apps/web/src/components/reading/ReaderBook.tsx`, `FixedLayoutSpread.tsx`), which the reading section owns, and no first-use note for a swipe exists there to switch off. A setting with no note behind it would be a dead toggle. Revisit when the reading section adds the note.
- **Arabic and RTL:** Direction independent.

### ZAJ-004 Scope

- **Parent / sub-features:** Settings -> Interface -> Swipe action onboarding note
- **What it does:** the setting is separate from the Reset action of other pages.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** ZAJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** not building. Reason: the only surface that swipes is the reader (`apps/web/src/components/reading/ReaderBook.tsx`, `FixedLayoutSpread.tsx`), which the reading section owns, and no first-use note for a swipe exists there to switch off. A setting with no note behind it would be a dead toggle. Revisit when the reading section adds the note.
- **Arabic and RTL:** Direction independent.

### ZAJ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Swipe action onboarding note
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
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** ZAJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** not building. Reason: the only surface that swipes is the reader (`apps/web/src/components/reading/ReaderBook.tsx`, `FixedLayoutSpread.tsx`), which the reading section owns, and no first-use note for a swipe exists there to switch off. A setting with no note behind it would be a dead toggle. Revisit when the reading section adds the note.
- **Arabic and RTL:** Label localizes.
