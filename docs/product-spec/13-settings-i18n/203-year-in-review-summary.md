# 13.203 Year-in-review summary display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YLD-001, YLD-002, YLD-003, YLD-004, YLD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YLD block: the optional yearly summary of the learner's own stats, its generation, display, sharing and privacy rules. Everyday stats live in the MTR block; this file covers the yearly recap surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YLD-001 Yearly summary scope

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Year in review.
- **What it does:** at year end the learner can generate a private summary of their own activity: counts, streaks and highlights from their own rows.
- **Rules and edge cases:**
  1. The summary derives only from the learner's own rows; no comparisons to anyone, enforced.
  2. Sections: activity counts, longest streak, top tags, time-of-day pattern; the set lists in help.
  3. Generation is manual from the stats surface; nothing auto-generates or auto-notifies, documented.
  4. The summary states its date range on its face, tested.
  5. The feature toggles in settings; default on but never pushed.
- **Data:** Computed from local rows.
- **API and events:** Local persistence.
- **UI:** Summary view.
- **Repo placement:** Stats surfaces.
- **Dependencies:** MTR-001, STG-001.
- **Acceptance:**
  - [ ] Own-data-only (unit test).
  - [ ] Range display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Summary template localizes; RTL layout correct.

### YLD-002 Summary content honesty

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Year in review.
- **What it does:** every number in the summary traces to rows the learner can inspect; approximations label as approximations.
- **Rules and edge cases:**
  1. Each figure links to the filtered view that produces it, tested.
  2. Time-based figures state their counting rule (active time only, per the focus rules), documented.
  3. Estimates (like words read) carry an estimate mark and their method in a footnote, tested.
  4. No figure compares to other users or to regional averages, enforced.
  5. Copy stays celebratory but factual; copy review enforces neutral framing.
- **Data:** Computed rows.
- **API and events:** Local persistence.
- **UI:** Summary view.
- **Repo placement:** Stats surfaces.
- **Dependencies:** FCS-001, MTR-001, YLD-001.
- **Acceptance:**
  - [ ] Trace links (UI test).
  - [ ] Estimate marking (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Footnotes localize; numerals follow locale choice (FRM rules).

### YLD-003 Summary sharing

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Year in review.
- **What it does:** the learner can share a static image card of the summary; sharing is per-card and explicit, with a preview of exactly what leaves.
- **Rules and edge cases:**
  1. Sharing renders a fixed card image; the learner previews the exact card before the system share sheet opens, tested.
  2. The card contains only the sections the learner toggles on for the card, tested.
  3. No text version auto-generates for social platforms; the image is the only share artifact, documented.
  4. The card carries no identifiers beyond what the learner toggles on, enforced.
  5. Sharing never posts from the app itself; the system sheet handles it (SHS rules), enforced.
- **Data:** Rendered card (transient).
- **API and events:** None.
- **UI:** Share card preview.
- **Repo placement:** Stats surfaces.
- **Dependencies:** SHS-001, YLD-001.
- **Acceptance:**
  - [ ] Preview parity (UI test).
  - [ ] Toggle behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card template localizes; RTL rendering verified.

### YLD-004 Summary availability window

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Year in review.
- **What it does:** the yearly summary generates for the completed calendar or Hijri-year range per the learner's calendar choice; availability follows the year boundary.
- **Rules and edge cases:**
  1. The summary covers the year per the learner's calendar setting (CAL rules); the range labels explicitly, tested.
  2. Generation opens at the year's last week and stays available; past years regenerate on demand from existing rows, tested.
  3. Hijri-year summaries follow the regional-calendar opt-in rules with their sources marked proposal/[unverified] where applicable.
  4. Years with little data show the honest counts, never a padded summary, enforced.
  5. The docs state the availability rules in one line on the surface.
- **Data:** Computed rows.
- **API and events:** Local persistence.
- **UI:** Summary view.
- **Repo placement:** Stats surfaces.
- **Dependencies:** CAL-001, YLD-001.
- **Acceptance:**
  - [ ] Range labeling (UI test).
  - [ ] Sparse-year honesty (UI test).
- **Test plan:** UI.
- **Sources:** Our design; calendar facts marked proposal/[unverified] where unsourced.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Year labels localize per calendar choice.

### YLD-005 Summary data and deletion

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Year in review.
- **What it does:** the summary computes on demand and stores nothing; clearing data removes the underlying rows and with them any future summary.
- **Rules and edge cases:**
  1. No summary artifact persists; regeneration recomputes from current rows, enforced.
  2. Data-clearing rules remove the source rows (RCL), after which the summary shows honestly reduced figures, tested.
  3. The summary never appears in backups as a separate artifact, enforced.
  4. Deleted content never reappears in summaries, tested.
  5. The docs state the compute-on-demand model in one line.
- **Data:** None persisted.
- **API and events:** Local persistence.
- **UI:** Summary view.
- **Repo placement:** Stats surfaces.
- **Dependencies:** RCL-002, YLD-001.
- **Acceptance:**
  - [ ] No persistence (code review check).
  - [ ] Post-clear behavior (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help line localizes.
