# 25. Platform-specific: print and PDF

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per print and PDF surface.

### PLAT-250 Printing from desktop and web

- **Parent / sub-features:** PLAT-040, PLAT-080.
- **What it does:** Printing content from the desktop app and the browser.
- **Rules and edge cases:**
  1. Printing uses the platform print pipeline: system dialog on desktop, browser print on web; no bundled print engine (new rule).
  2. A print stylesheet exists for every printable view: navigation, buttons and sync indicators never print (new rule).
  3. Page breaks avoid splitting an item card; headers repeat on each page for long lists (proposal rule).
  4. Print preview reflects the print stylesheet, not the screen stylesheet (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print stylesheets.
- **Repo placement:** `apps/web` styles (`unknown`: confirm stylesheet location).
- **Dependencies:** PLAT-080.
- **Acceptance:**
  - [ ] No UI chrome appears in print output.
  - [ ] Item cards never split across pages.
- **Test plan:** Print preview audit on desktop and web.
- **Sources:** Platform print conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Print layout mirrors fully in RTL.

### PLAT-251 PDF export rendering

- **Parent / sub-features:** PLAT-250.
- **What it does:** Producing PDF exports of content.
- **Rules and edge cases:**
  1. PDF export renders through the print pipeline with PDF as the target; the layout is identical to printing (new rule).
  2. Fonts embed or fall back per platform; Arabic text must render shaped and selectable, never as images of text (new rule).
  3. Exported PDFs carry metadata: title, app name, creation date; no device identifiers (new rule).
  4. Long exports show progress and are cancelable; a canceled export leaves no partial file (aligns with PLAT-246 atomicity).
- **Data:** None.
- **API and events:** None.
- **UI:** Export progress.
- **Repo placement:** Export code (`unknown`: confirm location).
- **Dependencies:** PLAT-245, PLAT-250.
- **Acceptance:**
  - [ ] Arabic text in PDFs is shaped and selectable.
  - [ ] Canceled exports leave no partial file.
- **Test plan:** Arabic PDF export audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rule 2.

### PLAT-252 Mobile print and share-as-PDF

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Printing and PDF sharing from mobile.
- **Rules and edge cases:**
  1. Mobile uses the platform print and share sheets: Android print framework, iOS print and share; no custom preview UI in v1 (new rule).
  2. Share-as-PDF generates through the same renderer as PLAT-251 so output matches desktop (new rule).
  3. The share sheet is the only path for PDF on mobile in v1; no save-to-files custom flow (new rule).
  4. A canceled share-as-PDF generation leaves no partial file in the share target (aligns with PLAT-251 rule 4).
- **Data:** None.
- **API and events:** None.
- **UI:** Platform sheets.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-251.
- **Acceptance:**
  - [ ] Mobile and desktop PDFs match for the same content.
- **Test plan:** Cross-platform PDF comparison.
- **Sources:** Platform print conventions.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Same shaping rules as PLAT-251.

### PLAT-253 Print and PDF edge cases

- **Parent / sub-features:** PLAT-250.
- **What it does:** Edge cases that must not produce broken output.
- **Rules and edge cases:**
  1. Empty content prints a named empty state, never a blank page (new rule).
  2. Very long lists paginate with repeated headers and page numbers (proposal).
  3. Embedded images that fail to load render as placeholder boxes with alt text, never as broken-image icons (new rule).
  4. Dark mode never affects print output; print is always light-background (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print output.
- **Repo placement:** `apps/web` styles (`unknown`).
- **Dependencies:** PLAT-250.
- **Acceptance:**
  - [ ] Empty content prints the empty state.
  - [ ] Dark mode never leaks into print.
- **Test plan:** Edge-case print audits.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Page numbers follow locale.
