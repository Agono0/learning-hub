# 10.101 Resetting a deck's settings

Header: repo read at branch head `66c8beed` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the way back from a deck whose options have been tuned past recognition: one act that returns the settings to the default preset. Presets are DKC-002's family (`06-decks-hierarchy-and-settings.md`); what a settings change does to scheduling is DKC-005's family's own rules; the deck change log is `52-a-decks-change-log.md` (CHS).

Read in the tree before writing:

- `06-decks-hierarchy-and-settings.md` (DKC-002) for presets and detachment

### RSD-001 A deck can re-point at the default preset in one act, with every differing value named first

- **Parent / sub-features:** DKC-002.
- **What it does:** Deck settings offer "reset to defaults": the deck attaches to the workspace's default preset, and the confirm lists every current value that differs from the preset, with its current and its default side by side.
- **Rules and edge cases:**
  - 1. The reset re-points the deck at the default preset rather than copying values onto it, so the deck follows future preset edits like any attached deck, because a reset that leaves a frozen copy quietly re-creates the problem it solved.
  - 2. The confirm's list covers every settings value, including the ones this spec's files added (intake cap DKC-004, freeze 55's and 89's families, introduction order NIO-001, sibling hold SNI-001, maximum interval MXI-001, review cap DRL-001, color DCL-001), because a confirm that lists most changes is a lie of omission.
  - 3. The reset touches settings only: no card's scheduling state, no tags, no deck notes, and the confirm says so in one line, because "reset" next to a deck full of progress is a terrifying word without that sentence.
  - 4. A per-deck freeze (55's family) is a settings value and resets with the rest; the account-wide freeze (FNZ-001) is not the deck's and is untouched, stated in the confirm when active.
  - 5. The act writes one change-log line (CHS) naming that settings were reset, with no value dump, because the log is the deck's diary, not a diff viewer.
  - 6. A deck already on the default preset with no overrides has the action disabled with the reason shown, because a reset that changes nothing should say nothing is wrong.
  - 7. The reset is undoable for the same short window other settings acts get, restoring the prior detached values, because the list in rule 2 is read by humans at human speed and misclicks happen anyway.
  - 8. A test resets a deck with five overridden values and asserts the attachment, the named list and the undo.
- **Data:** none; the act is the preset pointer plus the ordinary settings write.
- **API and events:** the settings route with the preset id; the change-log event rides CHS's family.
- **UI:** the action in deck settings; the confirm with the side-by-side list.
- **Repo placement:** the action in the settings panel (`apps/web`, `new`); the diff list computed from the preset resolver (`packages/core`, existing resolver, `new` view).
- **Dependencies:** DKC-002, DKC-004; 55's, 89's families; NIO-001; SNI-001; MXI-001; DRL-001; DCL-001; CHS.
- **Acceptance:**
  - [ ] The reset re-points, names every differing value, touches no card state.
  - [ ] The account-wide freeze is untouched and named; the act logs and undoes.
- **Test plan:** the five-override test; an already-default test.
- **Sources:** our design.
- **Baseline:** [ ] verify the default preset's identity rule (DKC-002 rule 7's default) before pointing at it.
- **Arabic and RTL:** the side-by-side list mirrors; value names localize.

### RSD-002 A deck in a shared context resets only the learner's own copy

- **Parent / sub-features:** RSD-001.
- **What it does:** On a subscribed deck (DKC-007's family), the reset applies to the subscriber's copy of the settings, never to the shared original, and the confirm names that scope.
- **Rules and edge cases:**
  - 1. The subscriber's reset follows their own workspace's default preset, because defaults are where the studying happens, not where the deck was born.
  - 2. The original's author never learns of any subscriber's reset, because subscriber settings are the subscriber's own affairs (DKC-007's copy-is-yours rule).
- **Data:** none.
- **API and events:** none.
- **UI:** the scope line in the confirm.
- **Repo placement:** with RSD-001.
- **Dependencies:** RSD-001; DKC-007's family.
- **Acceptance:**
  - [ ] The scope is the subscriber's copy and the confirm says so.
- **Test plan:** a shared-deck scope test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the scope line localizes.
