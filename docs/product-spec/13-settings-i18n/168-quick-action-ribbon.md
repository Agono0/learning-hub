# 13.168 Quick-action ribbon (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RBN-001, RBN-002, RBN-003, RBN-004, RBN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RBN block: the quick-action ribbon on home and library surfaces (new card, start review, quick capture), its contents and ordering. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RBN-001 Ribbon contents and ordering

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Quick actions.
- **What it does:** the ribbon carries the learner's chosen quick actions in chosen order, from a documented catalog.
- **Rules and edge cases:**
  1. The catalog lists actions with their target surfaces; at most five render, the rest overflow to a menu (CTX-002 pattern).
  2. Ordering uses drag with keyboard alternative (KBD-004).
  3. The configuration persists per device with a sync opt-in.
  4. Actions render with labels; icon-only mode is a display choice with accessible names intact.
  5. The ribbon never carries destructive actions, stated.
- **Data:** Per-device ribbon rows.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Ribbon editor.
- **Repo placement:** Settings -> Appearance -> Quick actions; home surface.
- **Dependencies:** CTX-002, KBD-004, SYN-001.
- **Acceptance:**
  - [ ] Overflow behavior (UI test).
  - [ ] No destructive actions (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ribbon direction flips per ARE-033; labels localize.

### RBN-002 Context-sensitive ribbon variants

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Quick actions.
- **What it does:** the ribbon can adapt per surface (library shows library actions); the learner chooses adaptive or fixed.
- **Rules and edge cases:**
  1. Adaptive mode swaps in the surface's top actions from the catalog; the learner's pinned actions always stay first, documented.
  2. Fixed mode renders the same set everywhere.
  3. The mode choice persists per device.
  4. Adaptive suggestions never add actions outside the catalog, stated.
  5. The current mode states in the ribbon editor.
- **Data:** Per-device mode flag.
- **API and events:** Local state.
- **UI:** Mode chooser.
- **Repo placement:** Settings -> Appearance -> Quick actions.
- **Dependencies:** RBN-001.
- **Acceptance:**
  - [ ] Pinned-first invariant (UI test).
  - [ ] Catalog-bounded adaptation (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### RBN-003 Ribbon visibility and collapse

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Quick actions.
- **What it does:** the ribbon collapses to a floating action button per surface or hides entirely; the state persists per surface family.
- **Rules and edge cases:**
  1. Choices per family: expanded, collapsed to button, hidden; default expanded on home, collapsed elsewhere, documented.
  2. The floating button positions per platform convention and moves out of the keyboard's way, documented.
  3. Hidden keeps actions in the app menu (MNU-001), stated.
  4. The state persists per device.
  5. The button meets touch target and focus rules (ACC).
- **Data:** Per-device per-family state.
- **API and events:** Local persistence.
- **UI:** Visibility chooser.
- **Repo placement:** Settings -> Appearance -> Quick actions.
- **Dependencies:** ACC-005, MNU-001, RBN-001.
- **Acceptance:**
  - [ ] Per-family persistence (unit test).
  - [ ] Menu parity (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button position flips per ARE-033.

### RBN-004 Quick capture from the ribbon

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Quick actions.
- **What it does:** the quick-capture action opens the capture sheet with the learner's default target; the target is chosen here.
- **Rules and edge cases:**
  1. Target choices: inbox note, a chosen deck, or ask-each-time; default ask-each-time.
  2. The sheet's behavior (fields shown) follows the capture settings (documented in the capture surface), stated.
  3. The action works offline, queueing per OFF rules.
  4. The target choice persists per device.
  5. The docs state quick capture never posts anywhere; it files locally.
- **Data:** Per-device target flag.
- **API and events:** Local capture flow.
- **UI:** Target chooser.
- **Repo placement:** Settings -> Appearance -> Quick actions; capture sheet.
- **Dependencies:** OFF-001, QCK-001, RBN-001.
- **Acceptance:**
  - [ ] Offline queueing (unit test).
  - [ ] Local-only filing (code review check).
- **Test plan:** Unit; code review.
- **Sources:** capture-i18n-inventory-06 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Capture accepts Arabic input natively.

### RBN-005 Ribbon usage honesty

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Quick actions.
- **What it does:** the ribbon editor can show which actions the learner actually uses; usage counts are local and clearable.
- **Rules and edge cases:**
  1. Usage display is opt-in, default off.
  2. Counts compute locally from taps; no usage data leaves the device, stated.
  3. Clearing usage resets counts immediately (RCL-002 pattern).
  4. The display informs ordering choices; it never auto-reorders, stated.
  5. The docs state usage counts are approximate (background launches do not count).
- **Data:** Local usage counters.
- **API and events:** Local persistence.
- **UI:** Usage display toggle.
- **Repo placement:** Settings -> Appearance -> Quick actions.
- **Dependencies:** OVL-005, RBN-001, RCL-002.
- **Acceptance:**
  - [ ] Opt-in default (unit test).
  - [ ] Local-only (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
