# 25. Platform specific: print and PDF edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per print and PDF failure mode. Print basics live in 21-print-and-pdf; these entries cover dialogs, fonts, scaling and privacy.

### PLAT-634 Print dialog cancellation and failure

- **Parent / sub-features:** 21-print-and-pdf.
- **What it does:** Canceled and failed print jobs.
- **Rules and edge cases:**
  1. Canceling the print dialog leaves no spool jobs or temp files (aligns with PLAT-252 cancellation rules) (new rule).
  2. Printer errors surface the OS error UI; the app adds no parallel error system (new rule).
  3. Print rendering failures show a plain error with a retry (new rule).
  4. Print never blocks the editor; rendering is async with a progress affordance for large documents (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print flow.
- **Repo placement:** Platform print layers (`unknown`).
- **Dependencies:** 21-print-and-pdf entries, PLAT-252.
- **Acceptance:**
  - [ ] Cancel and failure paths leave nothing behind.
- **Test plan:** Cancel at each print stage.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.

### PLAT-635 Missing and unavailable printers

- **Parent / sub-features:** PLAT-634.
- **What it does:** No printer, offline printer, removed printer.
- **Rules and edge cases:**
  1. No-printer systems default to save-as-PDF (new rule).
  2. A printer that vanishes between dialog and job shows the OS handling; the app detects and explains (new rule).
  3. Remembered printers that no longer exist are pruned from app state (new rule).
  4. Network printer discovery is the OS's job; the app never scans for printers (new rule).
- **Data:** Printer state.
- **API and events:** None.
- **UI:** Print flow.
- **Repo placement:** Platform print layers (`unknown`).
- **Dependencies:** PLAT-634.
- **Acceptance:**
  - [ ] Printer problems route through save-as-PDF or OS UI.
- **Test plan:** Printer removal scenarios.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-636 PDF font embedding

- **Parent / sub-features:** 21-print-and-pdf, 25-fonts-and-text-rendering.
- **What it does:** Fonts in generated PDFs.
- **Rules and edge cases:**
  1. Generated PDFs embed or subset all used fonts; output never depends on viewer fonts (new rule).
  2. Font licensing for embedding is verified per font (aligns with 25-fonts-and-text-rendering) (new rule).
  3. Arabic and complex-script shaping survives embedding (new rule).
  4. Missing glyphs fall back per the font stack and log the gap (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared export layer (`unknown`).
- **Dependencies:** 25-fonts-and-text-rendering entries.
- **Acceptance:**
  - [ ] PDFs render identically on clean systems.
- **Test plan:** Clean-system PDF render check.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic shaping verified in output.

### PLAT-637 Print scaling and page setup

- **Parent / sub-features:** PLAT-634.
- **What it does:** Content fitting paper.
- **Rules and edge cases:**
  1. Default scaling fits content to the selected paper; overflow never silently clips (new rule).
  2. Wide tables and long lines shrink-to-fit or paginate per documented rules (new rule).
  3. Paper size defaults follow locale (Letter versus A4) (new rule).
  4. Margins respect printer hard margins reported by the OS (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Page setup.
- **Repo placement:** Platform print layers (`unknown`).
- **Dependencies:** PLAT-634.
- **Acceptance:**
  - [ ] No content clips at default settings.
- **Test plan:** Page setup matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL documents paginate correctly.

### PLAT-638 Print and PDF privacy

- **Parent / sub-features:** PLAT-634, PLAT-552.
- **What it does:** What printed and PDF output reveals.
- **Rules and edge cases:**
  1. PDF metadata strips author and device identifiers by default (aligns with PLAT-552) (new rule).
  2. Print jobs carry document titles as provided; sensitive titles are the user's choice (new rule).
  3. Print-to-file temp copies follow the temp lifecycle (PLAT-252, LSYN-095) (new rule).
  4. Locked-app printing requires unlock; no print-from-lock path (aligns with PLAT-551) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared export layer (`unknown`).
- **Dependencies:** PLAT-551, PLAT-552, PLAT-634.
- **Acceptance:**
  - [ ] Default output carries no hidden identifiers.
- **Test plan:** Metadata inspection of output.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-639 RTL and bidi printing

- **Parent / sub-features:** PLAT-637, PLAT-526.
- **What it does:** Printing Arabic and mixed-direction documents.
- **Rules and edge cases:**
  1. Printed output mirrors layout per PLAT-522 (new rule).
  2. Bidi text prints with correct direction and shaping (aligns with PLAT-526) (new rule).
  3. Page numbers and headers follow document direction (new rule).
  4. PDF text extraction from printed output preserves logical order (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared export layer (`unknown`).
- **Dependencies:** PLAT-522, PLAT-526, PLAT-637.
- **Acceptance:**
  - [ ] Arabic documents print and extract correctly.
- **Test plan:** RTL print corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Defines Arabic print behavior.

### PLAT-640 Print ranges and selection printing

- **Parent / sub-features:** PLAT-634.
- **What it does:** Printing part of a document.
- **Rules and edge cases:**
  1. Selection print prints exactly the selection, with context-free formatting (new rule).
  2. Page ranges validate before printing; invalid ranges disable print (new rule).
  3. Selection print of mixed content (tables, media) renders per the same rules as full print (new rule).
  4. Print preview matches final output within rendering tolerance (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print dialog.
- **Repo placement:** Platform print layers (`unknown`).
- **Dependencies:** PLAT-634.
- **Acceptance:**
  - [ ] Selections print exactly what was selected.
- **Test plan:** Selection print matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL selection printing verified.

### PLAT-641 Background printing limits

- **Parent / sub-features:** PLAT-634.
- **What it does:** Printing while the app backgrounds.
- **Rules and edge cases:**
  1. Handed-off print jobs belong to the OS spooler; app backgrounding never cancels them (new rule).
  2. Rendering completes before handoff or continues under OS background rules per platform (unverified) (new rule).
  3. Print progress notifications follow the notification rules (48-notification-failure-modes) (new rule).
  4. App quit mid-render cancels rendering, not already-spooled jobs (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform print layers (`unknown`).
- **Dependencies:** PLAT-634.
- **Acceptance:**
  - [ ] Spooled jobs survive app exit.
- **Test plan:** Background and quit during print.
- **Sources:** Background render behavior unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
