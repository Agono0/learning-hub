# 13.185 Muted state display for unavailable actions (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MST-001, MST-002, MST-003, MST-004, MST-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MST block: how unavailable actions render (muted with reasons rather than silently hidden), the consistency contract across surfaces, and the accessibility of muted states. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MST-001 Muted-over-hidden contract

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Unavailable actions.
- **What it does:** actions that exist but are currently unavailable render muted rather than vanishing, so surfaces stay stable and learnable.
- **Rules and edge cases:**
  1. The contract: an action the surface normally offers stays visible but muted when unavailable; only actions outside the learner's plan or role hide entirely.
  2. The mute style (reduced emphasis, not transparency alone) defines in the design tokens, documented.
  3. The contract applies across lists, toolbars, menus and context surfaces, tested on each.
  4. Surfaces never reshuffle layout when an action mutes or unmutes, enforced.
  5. A settings toggle lets the learner hide muted actions; default show.
- **Data:** Per-device display flag.
- **API and events:** Local persistence.
- **UI:** Muted action style.
- **Repo placement:** All action surfaces.
- **Dependencies:** STG-001, TLB-001.
- **Acceptance:**
  - [ ] Cross-surface contract (UI tests).
  - [ ] No layout shift (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Toggle strings localize; mute style direction-neutral.

### MST-002 Reason surfacing for muted actions

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Unavailable actions.
- **What it does:** every muted action can explain itself: a consistent affordance reveals why it is unavailable and what would enable it.
- **Rules and edge cases:**
  1. Activating a muted action opens a short reason note instead of performing the action, tested.
  2. The reason names the cause in plain language (offline, locked, missing permission, plan limit) and the enabling step where one exists.
  3. Reasons localize and avoid internal jargon, reviewed in copy review.
  4. Where nothing can enable the action (role restriction), the note says so plainly.
  5. The reason note never contains links away from the app except documented help articles (HLP rules).
- **Data:** None.
- **API and events:** None.
- **UI:** Reason note.
- **Repo placement:** All action surfaces.
- **Dependencies:** HLP-001, MST-001.
- **Acceptance:**
  - [ ] Reason display (UI test).
  - [ ] Copy review (release process check).
- **Test plan:** UI; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Reason notes localize in native-quality Arabic.

### MST-003 Muted versus disabled semantics

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Unavailable actions.
- **What it does:** the design system distinguishes muted (temporarily unavailable) from disabled (not applicable here); the distinction is consistent and documented.
- **Rules and edge cases:**
  1. Muted means the action could work after a change (online again, unlocked, permission granted); disabled means the action does not apply to this item.
  2. The two states use visually distinct treatments defined in the tokens, documented.
  3. Component guidelines require choosing one state deliberately; the review checklist flags ambiguous use.
  4. The states' meanings state in help with screenshots.
  5. Assistive tech announces the two states differently (MST-005).
- **Data:** None.
- **API and events:** None.
- **UI:** State styles.
- **Repo placement:** All action surfaces.
- **Dependencies:** MST-001, MST-005.
- **Acceptance:**
  - [ ] Distinct treatments (UI test).
  - [ ] Checklist presence (release process check).
- **Test plan:** UI; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes; screenshots per locale.

### MST-004 Muted states in lists and bulk surfaces

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Unavailable actions.
- **What it does:** list rows and bulk toolbars apply muting per item without row instability, and bulk actions state how they treat muted members.
- **Rules and edge cases:**
  1. Per-row muted actions render in place; row height never changes on mute transitions, tested.
  2. Bulk toolbars count only actionable items; the count label says so when muted items are excluded.
  3. A bulk action that skips muted items reports the skip count on completion, tested.
  4. Selection itself never mutes; learners can select rows whose actions are muted, documented.
  5. Mute transitions animate only when reduced-motion is off (ACC rules).
- **Data:** None.
- **API and events:** Workspace routes.
- **UI:** List rows; bulk toolbar.
- **Repo placement:** List surfaces; bulk surfaces.
- **Dependencies:** ACC-001, LST-001, MST-001.
- **Acceptance:**
  - [ ] Row stability (UI test).
  - [ ] Skip reporting (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Count labels localize with plural rules.

### MST-005 Accessibility of muted states

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Unavailable actions.
- **What it does:** muted and disabled states announce with their reasons to assistive tech and keep required contrast, since muted styling reduces emphasis by design.
- **Rules and edge cases:**
  1. Muted actions announce as unavailable with the short reason; disabled actions announce as not applicable (MST-003), tested.
  2. Muted text and icons meet contrast minimums; the token values record the measurements, documented.
  3. The reason affordance is keyboard reachable on every muted action (KBD rules).
  4. Muted state never relies on color alone (ACC rules), tested.
  5. The accessibility contract for action states lists in help.
- **Data:** None.
- **API and events:** None.
- **UI:** Announcements; tokens.
- **Repo placement:** All action surfaces.
- **Dependencies:** ACC-002, KBD-001, MST-001, MST-003.
- **Acceptance:**
  - [ ] Announcement wording (manual scripted pass).
  - [ ] Contrast measurement (design token check).
- **Test plan:** Manual; token check.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; RTL icon placement correct.
