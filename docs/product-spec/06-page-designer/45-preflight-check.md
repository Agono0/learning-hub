# 06.45 Page designer: the check before sharing or exporting

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the sharing and export code plus the board's page settings. Everything below is our design unless a Sources line says otherwise. What a guest link exposes is DSG-2905; this covers the check run just before a page leaves the app.

### DSG-4500 A check before a page is shared

- **Parent / sub-features:** child of DSG-2900, children DSG-4500.1 (checks), DSG-4500.2 (action), DSG-4500.3 (limits)
- **What it does:** Runs a short list of checks before a page is shared, so an empty block or a leaked binding is caught before someone else sees it.
- **Rules and edge cases:**
  - 1. The checks are five: blocks with no content, bound blocks that will be frozen, images that failed to load, blocks over the page's width, and a note that the page is heavy (DSG-4104).
  - 2. The check runs when the share action is used and shows results in one panel, not as a series of dialogs.
  - 3. Each result names the block and the issue in one line, and selecting it scrolls to the block.
  - 4. The user can share anyway from the panel, and the panel says plainly that the page can be shared as it is.
  - 5. The check never changes the page and never blocks sharing on its own.
  - 6. Results are not stored and are recomputed on each share attempt.
  - 7. A test asserts the check finds a block with no content.
- **Data:** check results computed at share time.
- **API and events:** none.
- **UI:** a pre-share panel with five checks.
- **Repo placement:** sharing, page settings.
- **Dependencies:** DSG-2900, DSG-4104.
- **Acceptance:**
  - [ ] Five checks.
  - [ ] One panel, not dialogs.
  - [ ] Each result scrolls to its block.
  - [ ] Sharing never blocked.
- **Test plan:** unit (each check), integration (share with an empty block).
- **Sources:** our design.
- **Baseline:** `[ ]` no pre-share check.
- **Arabic and RTL:** The panel mirrors; result lines are translated.

### DSG-4501 A check before an export

- **Parent / sub-features:** child of DSG-4500, children DSG-4501.1 (checks), DSG-4501.2 (report), DSG-4501.3 (limits)
- **What it does:** Runs the export specific checks, since a file that leaves the app cannot be fixed afterwards.
- **Rules and edge cases:**
  - 1. The export checks are three: bound values will be written as they are now (DSG-3805), images larger than the export target will be reduced, and blocks that cannot be drawn in the target format will be omitted.
  - 2. Each omitted block is named in the report, and the report is written into the export's own metadata where the format allows it.
  - 3. The user sees the report before the export completes and can cancel.
  - 4. No export is produced silently with content missing.
  - 5. The report is one paragraph, not a log, and names at most ten omitted blocks with a count for the rest.
  - 6. The check never changes the page.
  - 7. A test asserts an export with an undrawable block produces the report.
- **Data:** export report.
- **API and events:** none.
- **UI:** a report shown before the export finishes.
- **Repo placement:** export.
- **Dependencies:** DSG-4500, DSG-3805.
- **Acceptance:**
  - [ ] Three export checks.
  - [ ] Omitted blocks named.
  - [ ] Report before completion, cancellable.
  - [ ] Never silent.
- **Test plan:** unit (report content), integration (export with an undrawable block).
- **Sources:** our design.
- **Baseline:** `[ ]` no export check.
- **Arabic and RTL:** The report follows the page's direction.

### DSG-4502 A page that fails the check badly

- **Parent / sub-features:** child of DSG-4500, children DSG-4502.1 (blocking cases), DSG-4502.2 (message), DSG-4502.3 (limits)
- **What it does:** Names the two cases where sharing is refused, so the refusal is a rule and not a surprise.
- **Rules and edge cases:**
  - 1. Sharing is refused when the page is empty, and when the page reads the user's data and neither share option has been chosen (DSG-3804 rule 1).
  - 2. The refusal names which of the two applies, in one line, and offers the action that fixes it.
  - 3. An empty page refusal offers to add a block or to pick a template.
  - 4. The bound page refusal offers the two options inline, so the user does not have to find them.
  - 5. Every other check result is advisory and never blocks.
  - 6. Export is refused only for an empty page, not for a bound page, since the export writes values as they are.
  - 7. A test asserts both refusal cases and that no third case blocks sharing.
- **Data:** refusal reasons.
- **API and events:** none.
- **UI:** a refusal line with a fixing action.
- **Repo placement:** sharing, export.
- **Dependencies:** DSG-4500, DSG-3804.
- **Acceptance:**
  - [ ] Two blocking cases only.
  - [ ] Reason named with a fixing action.
  - [ ] Everything else advisory.
  - [ ] Export refused only for an empty page.
- **Test plan:** unit (blocking matrix), integration (each refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no blocking rules.
- **Arabic and RTL:** Refusal lines are translated.

### DSG-4503 Running the check on a whole board

- **Parent / sub-features:** child of DSG-4500, children DSG-4503.1 (board check), DSG-4503.2 (report), DSG-4503.3 (limits)
- **What it does:** Lets a designer check several pages at once before handing a board to someone, rather than page by page.
- **Rules and edge cases:**
  - 1. The board menu has one action that runs the share checks over every page and reports a count per issue kind.
  - 2. The report lists the pages with issues, at most 20, and names each page's issue kinds.
  - 3. Selecting a page opens it at the first issue.
  - 4. The board check runs at most once per minute per board, so it is a deliberate action rather than a background job.
  - 5. The report is not stored, and nothing is shared by running the check.
  - 6. A board with no issues reports that plainly, with the number of pages checked.
  - 7. A test asserts the board check never shares or exports anything.
- **Data:** board check results.
- **API and events:** none.
- **UI:** a board check action and report.
- **Repo placement:** board, sharing.
- **Dependencies:** DSG-4500.
- **Acceptance:**
  - [ ] One action over all pages.
  - [ ] Counts per issue kind.
  - [ ] 20 page report cap.
  - [ ] Nothing shared by the check.
- **Test plan:** unit (no side effects), integration (board with mixed pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no board check.
- **Arabic and RTL:** The report mirrors; counts use locale digits.

### DSG-4504 What the check does not do

- **Parent / sub-features:** child of DSG-4500, children DSG-4504.1 (no scoring), DSG-4504.2 (wording), DSG-4504.3 (limits)
- **What it does:** Keeps the check from becoming a quality score or a promise that a page is ready.
- **Rules and edge cases:**
  - 1. The check produces no score, grade, percentage or readiness label.
  - 2. No copy says a page is ready, approved, complete or reviewed.
  - 3. The panel states that the check looks for five specific things and nothing else, in one line.
  - 4. No copy promises the check catches every problem.
  - 5. The check never compares two pages or two designers.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no result string contains a score or a readiness word.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the panel.
- **Repo placement:** strings.
- **Dependencies:** DSG-4500.
- **Acceptance:**
  - [ ] No score or grade.
  - [ ] Five things only, stated.
  - [ ] No catch-all promise.
  - [ ] No comparison between pages.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
