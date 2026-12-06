# 13.159 Attribution and signature settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SGN-001, SGN-002, SGN-003, SGN-004, SGN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SGN block: learner attribution on created content (notes, shared decks, exports) and signature-like footer choices on documents the learner produces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SGN-001 Attribution name on content

- **Parent / sub-features:** Parent surface: Settings -> Library -> Attribution.
- **What it does:** content the learner creates can carry an attribution line (display name or anonymous); the learner sets the default per content type.
- **Rules and edge cases:**
  1. Defaults toggle per type: notes, decks, exam questions, exports; default is display name for notes and decks, anonymous for shared exam content.
  2. Attribution uses the display name at share time, not a live reference; later name changes do not rewrite shared copies, stated.
  3. The learner overrides per item at share or export time.
  4. Anonymous attribution renders as a locale-appropriate neutral label, documented.
  5. The settings list where attribution appears per type.
- **Data:** Per-type attribution defaults.
- **API and events:** Share and export paths.
- **UI:** Attribution choosers.
- **Repo placement:** Settings -> Library -> Attribution.
- **Dependencies:** CNT-001, SHS-001.
- **Acceptance:**
  - [ ] Snapshot-not-live name (unit test).
  - [ ] Per-item override (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Neutral label localizes.

### SGN-002 Export footer line

- **Parent / sub-features:** Parent surface: Settings -> Library -> Attribution.
- **What it does:** documents the learner exports (notes PDF, study plans) can carry a footer line: attribution, date, custom text, or none.
- **Rules and edge cases:**
  1. The footer choice is per export type, default attribution plus date.
  2. Custom text is plain, length-capped (documented, 80 characters), learner-authored.
  3. The footer renders in the export's locale with DTM date formats.
  4. The footer never carries account identifiers or contact data, stated.
  5. Print rendering follows the same footer choice, documented.
- **Data:** Per-type footer choices; custom text.
- **API and events:** Export paths.
- **UI:** Footer editor.
- **Repo placement:** Settings -> Library -> Attribution.
- **Dependencies:** DTM-001, SGN-001.
- **Acceptance:**
  - [ ] Locale-correct rendering (unit test).
  - [ ] No identifiers (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic exports render the footer RTL per ARE-037.

### SGN-003 Provenance on imported content

- **Parent / sub-features:** Parent surface: Settings -> Library -> Attribution.
- **What it does:** imported or shared-in content keeps its original attribution line where present; the learner sees provenance and cannot edit it, only remove the record.
- **Rules and edge cases:**
  1. Provenance rows render on the record detail (author as shared, source workspace or pack, date).
  2. The learner's own copies they fork can carry their attribution going forward; the original provenance stays listed, documented.
  3. Removing provenance is impossible per record; removing the record is the only path, stated.
  4. Provenance displays follow the same privacy rules as the record itself.
  5. Starter-kit packs render their provenance per KIT-005.
- **Data:** Provenance rows on records.
- **API and events:** Library reads.
- **UI:** Provenance display.
- **Repo placement:** Library surfaces; Settings -> Library -> Attribution.
- **Dependencies:** KIT-005, SGN-001.
- **Acceptance:**
  - [ ] Non-editable provenance (code review check).
  - [ ] Fork behavior (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Provenance renders in its authored language.

### SGN-004 Attribution in workspace contributions

- **Parent / sub-features:** Parent surface: Settings -> Library -> Attribution.
- **What it does:** in workspaces, the learner's contributions (shared items, group posts) attribute per the workspace-scoped display name (CNT-001), with a per-workspace anonymity option where the workspace allows it.
- **Rules and edge cases:**
  1. Workspace anonymity is a workspace policy; where enabled, the learner toggles anonymous contribution per workspace.
  2. Anonymous contributions attribute as a neutral label; the workspace owner still sees authorship internally for conduct (ARE-634), stated to the learner.
  3. The toggle state shows on the learner's identity row in that workspace.
  4. The docs state anonymity is display-level, not audit-level.
  5. Grades and attempts never anonymize to the workspace's authorized roles (ARE-585 rules govern aggregates only).
- **Data:** Per-workspace attribution flags.
- **API and events:** Workspace routes.
- **UI:** Workspace attribution toggle.
- **Repo placement:** Settings -> Workspaces; Settings -> Library -> Attribution.
- **Dependencies:** ARE-585, ARE-634, CNT-001, SGN-001.
- **Acceptance:**
  - [ ] Display-level claim (copy check).
  - [ ] Owner-side authorship (handler test).
- **Test plan:** Copy check; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SGN-005 Attribution change log

- **Parent / sub-features:** Parent surface: Settings -> Library -> Attribution.
- **What it does:** the learner reviews where their attribution currently appears: a list of shared items and exports with the name each carries.
- **Rules and edge cases:**
  1. The list groups by surface with per-item attribution shown.
  2. Items with outdated names (pre-name-change) mark with an update action per item where the surface supports it.
  3. The list is read from share and export records; it never shows recipients' local copies, stated.
  4. The list exports as a simple document for the learner's records.
  5. The surface documents its scope honestly (what it cannot see).
- **Data:** Read-only share and export records.
- **API and events:** Share and export paths.
- **UI:** Attribution review list.
- **Repo placement:** Settings -> Library -> Attribution.
- **Dependencies:** SGN-001, SHS-002.
- **Acceptance:**
  - [ ] Grouping accuracy (UI test).
  - [ ] Scope statement (copy check).
- **Test plan:** UI; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
