# 07.14 Design marketplace: accessibility claims

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (`contrastRatio`, `assertAA`) and `packages/core/src/online/index.ts` (`communityItemSchema`). Everything below is our design unless a Sources line says otherwise. Nothing here claims a formal certification; the marketplace states what it actually checked.

### MKT-1300 What the marketplace claims about accessibility

- **Parent / sub-features:** child of MKT-200, children MKT-1300.1 (checks), MKT-1300.2 (labels), MKT-1300.3 (no certification claim)
- **What it does:** A theme detail page states exactly which accessibility checks passed, in plain words, and never claims a certification or a conformance level the project has not been assessed for.
- **Rules and edge cases:**
  - 1. Stated checks: contrast on the six pairs in each declared mode, focus ring visibility, reduced motion support, forced colors fallback, and text scaling to 200 percent.
  - 2. Each check shows pass or not tested, never a vague "accessible" badge.
  - 3. The page never uses the words "certified", "compliant" or a WCAG level, because no assessment has been done.
  - 4. Checks are derived from the automated results (MKT-1200) plus the reviewer checklist (MKT-1202), and the page says which came from where.
  - 5. A theme that fails a check can still be published if the failure is disclosed, and the disclosure appears on the detail page next to the check.
  - 6. The publisher cannot edit these labels; they come from the checks.
  - 7. The wording is short enough to read at a glance and links to a plain explanation of each check.
- **Data:** derived `accessibilityChecks` per theme version.
- **API and events:** none.
- **UI:** a check list on the detail page with pass and not tested states.
- **Repo placement:** theme detail page, worker check results.
- **Dependencies:** MKT-1200, MKT-1202.
- **Acceptance:**
  - [ ] Five checks stated individually.
  - [ ] No certification or level language anywhere.
  - [ ] Failures disclosed, not hidden.
  - [ ] Labels are not publisher editable.
- **Test plan:** UI (passing and failing theme), copy review for prohibited words.
- **Sources:** our design.
- **Baseline:** `[x]` `contrastRatio` and `assertAA` exist for the contrast check; no detail page claims exist.
- **Arabic and RTL:** Labels are translated with the same precision; no translated word implies certification.

### MKT-1301 Contrast disclosure

- **Parent / sub-features:** child of MKT-1300, children MKT-1301.1 (numbers), MKT-1301.2 (pairs), MKT-1301.3 (modes)
- **What it does:** The detail page shows the measured contrast ratios for the pairs that matter, per mode, rather than only a pass mark.
- **Rules and edge cases:**
  - 1. Pairs shown: body on surface, muted on surface, text on accent, text on card, border on surface, focus ring on surface.
  - 2. Ratios are shown to one decimal with the target beside them.
  - 3. Light and dark modes are listed separately, and a single mode theme says so.
  - 4. The numbers are the ones computed at publish time and stored, not recomputed in the browser.
  - 5. A pair below target is shown in place with the actual number, never omitted.
  - 6. The page notes that real ratios depend on the display and on image backgrounds, in one short line.
  - 7. Numbers are copyable as text for a user who wants to check them elsewhere.
- **Data:** stored contrast results per pair per mode.
- **API and events:** none.
- **UI:** a small table of pairs with ratios and targets.
- **Repo placement:** theme detail page.
- **Dependencies:** MKT-1300, MKT-004.
- **Acceptance:**
  - [ ] Six pairs per mode.
  - [ ] Stored numbers, not recomputed.
  - [ ] Failures shown in place.
  - [ ] Copyable as text.
- **Test plan:** unit (stored results rendering), UI (single mode theme), manual script (copy numbers).
- **Sources:** our design.
- **Baseline:** `[x]` `contrastRatio` produces these numbers; the disclosure table does not exist.
- **Arabic and RTL:** Numbers stay left to right inside the table; row labels are translated.

### MKT-1302 Motion and reduced motion disclosure

- **Parent / sub-features:** child of MKT-1300, children MKT-1302.1 (motion), MKT-1302.2 (reduced), MKT-1302.3 (verification)
- **What it does:** The detail page states what motion a theme uses, if any, and how it behaves under reduce motion.
- **Rules and edge cases:**
  - 1. Motion is described as none, transitions only, or animated decoration, with one example.
  - 2. The reduced motion behavior is stated: fully off, fades only, or not applicable.
  - 3. A theme with animated decoration and no reduced motion handling fails the check and says so.
  - 4. The reviewer verifies the statement in the checklist (MKT-1202), not only from the manifest.
  - 5. The disclosure never promises anything beyond what the reviewer saw on the preview surfaces.
  - 6. Animated decoration is allowed but never required for understanding the interface, and the page says which elements are decorative.
  - 7. The statement is versioned with the theme, so an older install shows its own statement.
- **Data:** motion statement per version.
- **API and events:** none.
- **UI:** two lines on the detail page with an example.
- **Repo placement:** theme detail page, review checklist.
- **Dependencies:** MKT-1300, MKT-1202.
- **Acceptance:**
  - [ ] Motion described with an example.
  - [ ] Reduced motion behavior stated.
  - [ ] Unhandled animation fails the check.
  - [ ] Statement is versioned.
- **Test plan:** UI (three motion kinds), copy review, manual script (check an older version).
- **Sources:** our design.
- **Baseline:** `[ ]` no motion disclosure.
- **Arabic and RTL:** Statements are translated; examples are direction neutral.

### MKT-1303 Screen reader and focus disclosure

- **Parent / sub-features:** child of MKT-1300, children MKT-1303.1 (focus), MKT-1303.2 (reading order), MKT-1303.3 (limits)
- **What it does:** The detail page states that the theme does not change reading order or focus behavior, because a theme in this app cannot, and shows the focus ring contrast it provides.
- **Rules and edge cases:**
  - 1. The page states plainly that themes change colors and spacing, not markup or focus order, so reading order is unaffected.
  - 2. Focus ring contrast is shown as a measured number against the surface and against the card.
  - 3. A theme whose focus ring falls below 3:1 fails the check and says so.
  - 4. The disclosure never claims screen reader testing has been done for the theme, because the theme cannot affect it.
  - 5. Where a theme changes a focus ring style, the page notes that the ring shape is unchanged and only its color differs.
  - 6. The limit of what a theme can affect is linked from the detail page in one line.
  - 7. The reviewer confirms the focus ring on each preview surface in the checklist.
- **Data:** focus ring ratios per mode.
- **API and events:** none.
- **UI:** a short paragraph plus the two ratios.
- **Repo placement:** theme detail page.
- **Dependencies:** MKT-1300, MKT-1202.
- **Acceptance:**
  - [ ] Reading order statement is accurate.
  - [ ] Focus ratios shown for both surfaces.
  - [ ] Below 3:1 fails.
  - [ ] No screen reader testing claim.
- **Test plan:** copy review, UI (low contrast ring), unit (ratio computation).
- **Sources:** our design.
- **Baseline:** `[ ]` no focus disclosure.
- **Arabic and RTL:** The paragraph is translated; ratios stay left to right.

### MKT-1304 Text scaling disclosure

- **Parent / sub-features:** child of MKT-1300, children MKT-1304.1 (scaling), MKT-1304.2 (verification), MKT-1304.3 (failure)
- **What it does:** The detail page states whether the theme was checked at 200 percent text scaling and what happens to spacing at that size.
- **Rules and edge cases:**
  - 1. The check runs on the preview surfaces at 200 percent with the theme applied.
  - 2. The statement is one of: checked and no clipping, checked with noted issues, or not tested.
  - 3. Not tested is allowed at publish but shown plainly, so a user is not misled.
  - 4. A theme that clips text at 200 percent fails the check and the page names the surface where it happened.
  - 5. The reviewer takes the scaling screenshot as evidence (MKT-1205).
  - 6. Spacing tokens that use fixed pixels instead of the scale (DSG-1500) are flagged, because they are the usual cause of clipping.
  - 7. The statement is stored with the version.
- **Data:** scaling result per version.
- **API and events:** none.
- **UI:** one line on the detail page.
- **Repo placement:** theme detail page, review tooling.
- **Dependencies:** MKT-1300, MKT-1205.
- **Acceptance:**
  - [ ] Three possible statements, no others.
  - [ ] Clipping names the surface.
  - [ ] Fixed pixel spacing flagged.
  - [ ] Stored with the version.
- **Test plan:** UI (each statement), manual script (200 percent on a theme with fixed spacing).
- **Sources:** our design.
- **Baseline:** `[ ]` no scaling disclosure.
- **Arabic and RTL:** Arabic text at 200 percent is part of the check; the statement is translated.

### MKT-1305 Reporting an accessibility problem

- **Parent / sub-features:** child of MKT-1300, children MKT-1305.1 (report), MKT-1305.2 (priority), MKT-1305.3 (outcome)
- **What it does:** An accessibility problem can be reported from the theme detail page with the check name, and those reports are triaged ahead of other reports.
- **Rules and edge cases:**
  - 1. The report form preselects the check the user was looking at when they opened it.
  - 2. Reports include the theme version, the surface and the assistive technology in use, all optional except the version.
  - 3. Accessibility reports are ordered ahead of other reasons in the triage queue (MKT-805).
  - 4. A confirmed accessibility failure updates the disclosure on the detail page within one review cycle and notifies the publisher.
  - 5. The reporter sees the outcome category, including "disclosure updated" as a distinct outcome.
  - 6. Three distinct accessibility reports on one version flag the theme in browse with "reported" as with any report.
  - 7. Reports never ask for medical or disability details.
- **Data:** report reason includes the check id.
- **API and events:** events `theme.reported` with `checkId`.
- **UI:** a report action beside each check row.
- **Repo placement:** theme detail page, moderation queue.
- **Dependencies:** MKT-1300, MKT-805.
- **Acceptance:**
  - [ ] Check preselected.
  - [ ] Priority in the queue.
  - [ ] Disclosure updates after review.
  - [ ] No medical questions.
- **Test plan:** handler (queue priority), UI (report from a check row).
- **Sources:** our design.
- **Baseline:** `[ ]` no accessibility specific reporting.
- **Arabic and RTL:** The form is translated; assistive technology names stay as the user typed them.

### MKT-1306 Accessibility statement for the marketplace itself

- **Parent / sub-features:** child of MKT-1300, children MKT-1306.1 (statement), MKT-1306.2 (scope), MKT-1306.3 (feedback)
- **What it does:** The marketplace has its own short accessibility statement listing what has been tested, what has not, and how to report a problem, without claiming a certification.
- **Rules and edge cases:**
  - 1. The statement lists tested areas: keyboard navigation of browse and install, screen reader reading of the detail page, 200 percent scaling, forced colors.
  - 2. It lists known gaps honestly, with a date for each, rather than a generic disclaimer.
  - 3. It never claims a WCAG level or a certification (MKT-1300 rule applies to the marketplace too).
  - 4. The statement links to the report form and to the theme level disclosures.
  - 5. It is updated whenever a gap closes or a new one is found, and shows the last updated date.
  - 6. The statement is reachable from every marketplace screen footer in one click.
  - 7. A test in the repo checks that the statement exists, has a date and contains no prohibited certification words.
- **Data:** statement document.
- **API and events:** none.
- **UI:** a statement page linked from the footer.
- **Repo placement:** marketplace screens, docs.
- **Dependencies:** MKT-1300.
- **Acceptance:**
  - [ ] Tested areas and gaps both listed.
  - [ ] No certification claim.
  - [ ] Dated and updated.
  - [ ] Test enforces presence and wording.
- **Test plan:** copy review, unit (statement test), manual script (reach it from the footer).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement is translated and dated in the locale calendar.
