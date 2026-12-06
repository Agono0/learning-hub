# 13.178 Media gallery view preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GRL-001, GRL-002, GRL-003, GRL-004, GRL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GRL block: the media gallery surface (all images and audio across the library), its grouping and display choices. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GRL-001 Gallery scope and grouping

- **Parent / sub-features:** Parent surface: Settings -> Media -> Gallery.
- **What it does:** the gallery groups media by record, by month, or by type; the learner chooses the default grouping.
- **Rules and edge cases:**
  1. Grouping choices: by record, by month (DTM rules), by media type; default by record.
  2. The gallery shows media from records the learner can open; locked records contribute only after unlock (VLT rules).
  3. Workspace media the learner can access includes with a workspace badge, per item.
  4. The choice persists per device.
  5. The gallery states its scope (this library, accessible workspaces) on the surface.
- **Data:** Per-device grouping flag.
- **API and events:** Media reads under permissions.
- **UI:** Grouping chooser.
- **Repo placement:** Settings -> Media -> Gallery; gallery surface.
- **Dependencies:** DTM-001, VLT-003, WSP-005.
- **Acceptance:**
  - [ ] Permission scoping (handler test).
  - [ ] Badge rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** media.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Group headers localize; month names per locale.

### GRL-002 Gallery grid density and previews

- **Parent / sub-features:** Parent surface: Settings -> Media -> Gallery.
- **What it does:** the gallery grid offers density stops; previews render thumbnails with audio items showing duration badges.
- **Rules and edge cases:**
  1. Density stops follow LYT-002 rules with the same accessibility floor.
  2. Thumbnails generate locally; no network thumbnails, stated.
  3. Audio items render a waveform placeholder with duration (MED rules).
  4. The density choice persists per device.
  5. The grid meets image labeling rules: each item has an accessible name from its record context.
- **Data:** Per-device density flag.
- **API and events:** Media pipeline.
- **UI:** Density chooser.
- **Repo placement:** Settings -> Media -> Gallery.
- **Dependencies:** ACC-002, LYT-002, MED-002.
- **Acceptance:**
  - [ ] Local thumbnails (code review check).
  - [ ] Accessible names (manual scripted pass).
- **Test plan:** Code review; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Duration badges format per locale.

### GRL-003 Gallery item actions

- **Parent / sub-features:** Parent surface: Settings -> Media -> Gallery.
- **What it does:** gallery items offer actions: open in record, save copy to device, share per the record's share state, delete where the learner owns the record.
- **Rules and edge cases:**
  1. Actions operate through the owning record; the gallery never deletes media independently of its record, stated.
  2. Share actions respect the record's permissions and the workspace content policy (ARE-544).
  3. Save-copy exports the media file to the platform's share sheet, stated.
  4. Delete routes to the record with the media removal highlighted, per DLG rules.
  5. The action set documents on the surface.
- **Data:** None.
- **API and events:** Media and share routes.
- **UI:** Item action menu.
- **Repo placement:** Gallery surface.
- **Dependencies:** ARE-544, DLG-002, GRL-001, SHS-001.
- **Acceptance:**
  - [ ] Record-mediated deletes (unit test).
  - [ ] Permission honoring (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### GRL-004 Gallery filtering

- **Parent / sub-features:** Parent surface: Settings -> Media -> Gallery.
- **What it does:** the gallery filters by type, record, workspace and date range; filter state renders as chips (IDX-004 pattern).
- **Rules and edge cases:**
  1. Date range picking follows PCK-001 locale rules.
  2. Type filter lists the media types present, computed from data.
  3. Filter state persists per session only, documented.
  4. Empty filter results render the empty state with the active chips, never a blank grid.
  5. Filters compose with grouping (GRL-001) predictably: grouping applies to filtered results.
- **Data:** Session filter state.
- **API and events:** Media reads.
- **UI:** Filter bar.
- **Repo placement:** Gallery surface.
- **Dependencies:** GRL-001, IDX-004, PCK-001.
- **Acceptance:**
  - [ ] Composition behavior (UI test).
  - [ ] Empty state (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### GRL-005 Gallery storage summary

- **Parent / sub-features:** Parent surface: Settings -> Media -> Gallery.
- **What it does:** the gallery header shows total media storage with a breakdown by type; tapping through reaches the cleanup surfaces (AUR-004 pattern).
- **Rules and edge cases:**
  1. Totals compute locally and label as approximate where compression varies, documented.
  2. The breakdown links to per-type filtered views.
  3. The summary never includes media from locked records while locked (VLT rules).
  4. The summary respects data-saver: it computes from local metadata only, stated.
  5. The surface links the storage settings.
- **Data:** Local size aggregates.
- **API and events:** Local storage reads.
- **UI:** Storage summary.
- **Repo placement:** Gallery surface; Settings -> Media.
- **Dependencies:** AUR-004, BND-005, GRL-001, VLT-003.
- **Acceptance:**
  - [ ] Locked exclusion (unit test).
  - [ ] Metadata-only computation (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes render per FMT rules.
