# 04.72 Error and state detail for HTML export, PDF export and print layout

Per state and per error detail that deepens PGS-107, PGS-108 and PGS-109. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-03-templates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-107, 108 and 109 give the main rules; size limit, fallback and failure states are not written out.

### PGS-860 [ ] HTML export content rules

- **Parent / sub-features:** deepens PGS-107. Children .1 rules, .2 states, .3 errors.
- **What it does:** The file has no scripts, no external fonts and no remote requests, per PGS-107 rule 1.
- **Rules and edge cases:**
  1. The file has no scripts, no external fonts and no remote requests, per PGS-107 rule 1.
  2. Styles come from design tokens inlined at export, per rule 3.
  3. RTL pages export with dir rtl and lang ar on the body, per rule 4.
  4. The file declares UTF-8 and includes a print stylesheet, per rule 7.
  5. Internal links become anchors when the target is in the export and plain text with app URL otherwise, per rule 5.
  6. Comments and person mentions become plain text, per rule 6.
  7. Embedded SVG is sanitized of scripts.
  8. A page with a title only exports a valid document.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/html.ts` (new).
- **Dependencies:** PGS-107
- **Acceptance:**
  - [ ] No script in output.
  - [ ] RTL attributes set.
  - [ ] Mentions become text.
- **Test plan:** html tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-861 [ ] HTML export images and size

- **Parent / sub-features:** deepens PGS-107. Children .1 rules, .2 states, .3 errors.
- **What it does:** Images embed as data URLs up to 8 MB total, per PGS-107 rule 2.
- **Rules and edge cases:**
  1. Images embed as data URLs up to 8 MB total, per PGS-107 rule 2.
  2. Over 8 MB images are written beside the file in a folder and the file states it is not self contained.
  3. The not self contained notice appears at the top of the file and in the export dialog.
  4. A missing image is replaced by its alt text and listed in the export report.
  5. A failed image read does not stop the export.
  6. Folder names use the page title sanitized.
  7. The export refuses to include pages the viewer cannot read.
  8. The export report lists counts of images embedded and linked.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/html-assets.ts` (new).
- **Dependencies:** PGS-107
- **Acceptance:**
  - [ ] Over 8 MB goes to folder.
  - [ ] Notice shown.
  - [ ] Missing image listed.
- **Test plan:** asset tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-862 [ ] PDF export limits

- **Parent / sub-features:** deepens PGS-108. Children .1 rules, .2 states, .3 errors.
- **What it does:** PDF export runs on device with an open source renderer and states it in the report, per PGS-108 rule 1.
- **Rules and edge cases:**
  1. PDF export runs on device with an open source renderer and states it in the report, per PGS-108 rule 1.
  2. A subtree over 200 pages is refused with the count, per rule 2.
  3. Images render at 150 DPI by default with a 300 DPI option, per rule 3.
  4. A page over 50 images warns about file size before starting.
  5. A render failure names the page and keeps earlier output out of downloads.
  6. Cancel leaves no file.
  7. Rendering shows progress by page.
  8. A render over 5 minutes asks to continue.
- **Data:** none new.
- **API and events:** on device job.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/pdf-export.ts` (new).
- **Dependencies:** PGS-108
- **Acceptance:**
  - [ ] Over 200 refused.
  - [ ] 50 images warns.
  - [ ] Cancel leaves nothing.
- **Test plan:** limit tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-863 [ ] PDF layout rules

- **Parent / sub-features:** deepens PGS-108. Children .1 rules, .2 states, .3 errors.
- **What it does:** Long tables split with a repeated header row, per PGS-108 rule 4.
- **Rules and edge cases:**
  1. Long tables split with a repeated header row, per PGS-108 rule 4.
  2. A code block over one page splits without cutting a line and the continuation states the language, per rule 5.
  3. The PDF embeds used fonts including an Arabic font with full coverage, per rule 6.
  4. A locked page still exports, per rule 7.
  5. Subtree exports have a title page, table of contents and page numbers.
  6. Page numbers and the table of contents mirror in RTL.
  7. A heading never ends a page alone.
  8. An image larger than the page scales to fit.
- **Data:** none new.
- **API and events:** on device job.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/pdf-layout.ts` (new).
- **Dependencies:** PGS-108
- **Acceptance:**
  - [ ] Header row repeats.
  - [ ] Arabic font embedded.
  - [ ] Locked exports.
- **Test plan:** layout tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-864 [ ] Print stylesheet rules

- **Parent / sub-features:** deepens PGS-109. Children .1 rules, .2 states, .3 errors.
- **What it does:** The print stylesheet hides app chrome and expands collapsed sections, per PGS-109 rule 1.
- **Rules and edge cases:**
  1. The print stylesheet hides app chrome and expands collapsed sections, per PGS-109 rule 1.
  2. A heading is never alone at the page bottom and an image never splits, per rule 2.
  3. Link targets print only when print link targets is on, per rule 3.
  4. Comments and suggestions are hidden unless included by setting, per rule 4.
  5. Dark theme prints in light colors, per rule 6.
  6. Page background is white and text is black on paper.
  7. Embedded videos print as their title and link.
  8. Toggles inside a page print expanded.
- **Data:** none new.
- **API and events:** none; stylesheet.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/styles/print.css` (new).
- **Dependencies:** PGS-109
- **Acceptance:**
  - [ ] Chrome hidden.
  - [ ] Dark prints light.
  - [ ] Image never splits.
- **Test plan:** print tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-865 [ ] Print header, footer and orientation

- **Parent / sub-features:** deepens PGS-109. Children .1 rules, .2 states, .3 errors.
- **What it does:** The header carries title and date and the footer page numbers, both optional, per PGS-109 rule 5.
- **Rules and edge cases:**
  1. The header carries title and date and the footer page numbers, both optional, per PGS-109 rule 5.
  2. A table wider than the page prints landscape and the dialog says so, per rule 7.
  3. Print settings are per device in the settings store.
  4. A reset restores print defaults.
  5. The date uses the user calendar, including Hijri when chosen.
  6. A page break control is available before a heading.
  7. Orientation never changes for pages that fit.
  8. Settings corrupt values fall back to defaults.
- **Data:** none new.
- **API and events:** none; settings store.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/PrintSettings.tsx` (new).
- **Dependencies:** PGS-109
- **Acceptance:**
  - [ ] Wide table landscape.
  - [ ] Hijri date supported.
  - [ ] Defaults on corrupt.
- **Test plan:** settings tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
