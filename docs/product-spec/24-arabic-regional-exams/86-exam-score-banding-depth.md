# 24.86 Exam score banding depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-624+). Anchors: grading ARE-360, results ARE-174, normalization ARE-67-file, report cards ARE-564.

### ARE-624 Score band model

- **Parent / sub-features:** ARE-360.
- **What it does:** workspaces can define score bands (named ranges over percentages) that render alongside numeric grades; bands are workspace content.
- **Rules and edge cases:**
  1. Bands are ordered ranges covering 0 to 100 without overlap; the editor validates coverage and gaps.
  2. Each band has a name and optional short description, authored per workspace locale.
  3. Bands are versioned; attempts record the band-set version applied.
  4. The app ships no default bands; workspaces author their own or import community presets marked `[unverified]` (review step, never silent).
  5. Bands never replace numeric grades; both render, stated.
- **Data:** Band sets per workspace, versioned.
- **API and events:** Exam routes; workspace routes.
- **UI:** Band editor and displays.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-174, ARE-289, ARE-360.
- **Acceptance:**
  - [ ] Coverage validation (unit test).
  - [ ] Version recorded per attempt (unit test).
- **Test plan:** Unit.
- **Sources:** Our design; no external grading-system data used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Band names localize per workspace locale.

### ARE-625 Band display rules

- **Parent / sub-features:** ARE-624.
- **What it does:** band names render next to numeric scores on results, report cards and transcripts, with the band's range visible on demand.
- **Rules and edge cases:**
  1. The range reveals via an info affordance, never cluttering the default view.
  2. Boundary scores (exactly on a band edge) follow the band set's documented edge rule (lower-inclusive), shown in the info view.
  3. Bands render in the workspace's locale; untranslated band names show the original with a marker.
  4. The display rules apply identically on exports (ARE-621 snapshot rules).
  5. Band color choices, where the workspace sets them, validate contrast via design-tokens.
- **Data:** Band set rows.
- **API and events:** Exam routes.
- **UI:** Result and report surfaces.
- **Repo placement:** Results; sharing; workspaces.
- **Dependencies:** ARE-564, ARE-621, ARE-624.
- **Acceptance:**
  - [ ] Edge rule display (UI test).
  - [ ] Contrast validation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; design-tokens.ts anchors.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic band names render RTL with numerals per SET-013.

### ARE-626 Band analytics and distribution

- **Parent / sub-features:** ARE-624.
- **What it does:** workspace analytics show band distributions per exam: counts per band with small-count suppression (ARE-585 rules).
- **Rules and edge cases:**
  1. Distributions render as counts and percentages, suppressing cells under the workspace privacy threshold.
  2. Learner-visible band analytics show only the learner's own band, never the distribution, unless the workspace publishes it.
  3. Published distributions mark as workspace-published with their date.
  4. Band analytics never compare named individuals (ARE-585).
  5. Exports of distributions carry the suppression note.
- **Data:** Aggregate rows computed on read.
- **API and events:** Exam routes; workspace routes.
- **UI:** Distribution surfaces.
- **Repo placement:** Workspaces; stats.
- **Dependencies:** ARE-462, ARE-585, ARE-624.
- **Acceptance:**
  - [ ] Suppression enforced (handler test).
  - [ ] Learner scoping (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-627 Band changes and historical grades

- **Parent / sub-features:** ARE-624.
- **What it does:** editing a band set does not re-label historical attempts; they keep the band from their recorded version, with a marker when sets diverge.
- **Rules and edge cases:**
  1. Historical attempts render their recorded band with a version note when the current set differs.
  2. The note states the band-set change date, not judgment language.
  3. Report cards issued before the change keep their bands (ARE-621 snapshot immutability).
  4. Teachers can publish a mapping note between old and new bands; it is workspace content.
  5. Analytics across a band-set change state the version boundary on their charts.
- **Data:** Band set versions.
- **API and events:** Exam routes.
- **UI:** Version notes; mapping notes.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-621, ARE-624, ARE-626.
- **Acceptance:**
  - [ ] Version note rendering (UI test).
  - [ ] Snapshot immutability (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-628 Band thresholds and alerts

- **Parent / sub-features:** ARE-624.
- **What it does:** workspaces can flag bands as attention thresholds; learners landing in a flagged band see a supportive next-step card, never a warning frame.
- **Rules and edge cases:**
  1. Flagged bands are workspace config; the card copy is workspace-authored with app-provided tone guidance (factual, forward-looking).
  2. The card suggests concrete next steps available in-app (review the deck, book a practice run), never generic cheerleading.
  3. Learners can dismiss the card per exam; dismissal is local.
  4. Teachers see flagged-band counts in analytics under suppression rules (ARE-626).
  5. The card renders in the learner's locale.
- **Data:** Threshold flags on bands; local dismissals.
- **API and events:** Exam routes.
- **UI:** Next-step cards.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-624, ARE-626, HLP-003.
- **Acceptance:**
  - [ ] Card content rules (UI test).
  - [ ] Dismissal local-only (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cards localize; tone guidance documents for Arabic authors.

### ARE-629 Band sets in exam packages

- **Parent / sub-features:** ARE-624.
- **What it does:** exam packages (ARE-522) can reference a band set; importing workspaces adopt it as a copy they then own.
- **Rules and edge cases:**
  1. The reference copies the band set on import; later changes at the source never propagate, stated.
  2. The import review shows the band set with its coverage validation result.
  3. Packages from other workspaces carry their bands as `[unverified]` content pending the importer's review step.
  4. Band sets export with the package only when the author includes them, per package options.
  5. Version notes link the imported set to its origin where known.
- **Data:** Band set copies per workspace.
- **API and events:** Exam routes; package routes.
- **UI:** Import review.
- **Repo placement:** Workspaces; exam library.
- **Dependencies:** ARE-522, ARE-624, ARE-627.
- **Acceptance:**
  - [ ] Copy-not-link (unit test).
  - [ ] Review step enforced (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
