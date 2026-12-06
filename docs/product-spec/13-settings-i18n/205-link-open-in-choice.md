# 13.205 Link open-in choice display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VBN-001, VBN-002, VBN-003, VBN-004, VBN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VBN block: what happens when the learner taps an external link (in-app view or the system browser), the per-domain memory and the safety display. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VBN-001 Open-in choices

- **Parent / sub-features:** Parent surface: Settings -> Browser -> Open links in.
- **What it does:** external links open in the in-app reader view or the system browser per the learner's default choice, with a per-tap override.
- **Rules and edge cases:**
  1. Choices: in-app reader (default) or system browser, tested.
  2. A long-press on a link offers the other choice per tap without changing the default, tested.
  3. The choice persists per device and can sync with settings sync (SYN rules), stated.
  4. Links that require a full browser session (logins, downloads) always open externally with a note, documented.
  5. The default shows on the settings row with a one-line explanation.
- **Data:** Per-device open-in choice.
- **API and events:** Local persistence; sync.
- **UI:** Open-in settings; link menu.
- **Repo placement:** Settings -> Browser; link surfaces.
- **Dependencies:** BRW-001, STG-001, SYN-001.
- **Acceptance:**
  - [ ] Choice behavior (UI tests).
  - [ ] Per-tap override (UI test).
- **Test plan:** UI.
- **Sources:** Platform web knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings and menu labels localize.

### VBN-002 Per-domain memory

- **Parent / sub-features:** Parent surface: Settings -> Browser -> Open links in.
- **What it does:** the learner can pin a domain to always open externally or in-app; the memory lists and clears in settings.
- **Rules and edge cases:**
  1. The link menu offers always open this domain in the chosen mode, tested.
  2. The settings surface lists remembered domains with per-entry removal, tested.
  3. Memory entries show the domain only, never full URLs with paths, enforced.
  4. Clearing the list is one action with an honest confirmation line after, documented.
  5. Per-domain memory wins over the global default (VBN-001), tested.
- **Data:** Domain memory rows.
- **API and events:** Local persistence; sync.
- **UI:** Domain list.
- **Repo placement:** Settings -> Browser; link menu.
- **Dependencies:** VBN-001.
- **Acceptance:**
  - [ ] Memory behavior (UI tests).
  - [ ] List management (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Domain text stays LTR; list RTL-correct.

### VBN-003 Safety display on external navigation

- **Parent / sub-features:** Parent surface: Settings -> Browser -> Open links in.
- **What it does:** leaving the app for an external site shows the destination domain clearly; the in-app reader labels itself as app-rendered.
- **Rules and edge cases:**
  1. External opens show the domain in the system handoff; the app never obscures the destination, tested.
  2. The in-app reader shows the source domain in its header at all times, tested.
  3. Reader view states it is a simplified local rendering; the original is one tap away, tested.
  4. The app never strips or rewrites link destinations in shared content, enforced.
  5. Help explains how to verify a link's destination before opening.
- **Data:** None.
- **API and events:** None.
- **UI:** Reader header; handoff.
- **Repo placement:** Reader view; system handoff.
- **Dependencies:** BRW-001, VBN-001.
- **Acceptance:**
  - [ ] Domain display (UI tests).
  - [ ] No rewriting (code review check).
- **Test plan:** UI; code review.
- **Sources:** Platform web knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Reader header localizes; domain stays LTR.

### VBN-004 Reader view content rules

- **Parent / sub-features:** Parent surface: Settings -> Browser -> Open links in.
- **What it does:** the in-app reader fetches and simplifies article content; fetching follows the remote-content privacy rules and never logs what the learner reads.
- **Rules and edge cases:**
  1. Reader fetch happens on tap, never in the background, enforced (RMU rules apply).
  2. Reading history for reader view stores nowhere; the surface is stateless beyond the open page, enforced.
  3. Pages that block simplification offer the external-open fallback, tested.
  4. Reader typography follows the app's type settings (TYP rules), tested.
  5. The docs state the reader is for articles; app-like pages should open externally, with the fallback shown.
- **Data:** None persisted.
- **API and events:** Network on demand.
- **UI:** Reader view.
- **Repo placement:** Reader view.
- **Dependencies:** RMU-001, TYP-001, VBN-001.
- **Acceptance:**
  - [ ] No history (code review check).
  - [ ] Fallback (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Platform reader-mode knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Reader renders Arabic pages RTL-correct; fallback text localizes.

### VBN-005 Open-in behavior in locked and shared contexts

- **Parent / sub-features:** Parent surface: Settings -> Browser -> Open links in.
- **What it does:** links inside locked records follow the same open-in rules; shared content links behave per the viewer's own settings, never the owner's.
- **Rules and edge cases:**
  1. Locked-record links follow the learner's own open-in settings with no special casing beyond the lock itself (LCK rules), tested.
  2. A viewer opening links in shared content uses their own device settings; the owner's choices never travel (SHS rules), enforced.
  3. The reader never prefetches links found in locked content, enforced.
  4. Domain memory (VBN-002) applies uniformly; no per-record exceptions exist, documented.
  5. The behaviors list in the browser help article.
- **Data:** Per-device settings only.
- **API and events:** None.
- **UI:** Link surfaces.
- **Repo placement:** Locked section; shared records.
- **Dependencies:** LCK-001, SHS-001, VBN-001, VBN-002.
- **Acceptance:**
  - [ ] Viewer-side settings (code review check).
  - [ ] No locked prefetch (code review check).
- **Test plan:** Code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.
