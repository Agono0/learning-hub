# 25. Platform: print and PDF edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per printing failure mode. Basics live in 21-print (PLAT-250, PLAT-252, PLAT-253); these entries cover driver failures, layout fidelity, PDF generation limits and mobile print paths.

### PLAT-898 Printer driver failure handling

- **Parent / sub-features:** PLAT-250.
- **What it does:** Drivers failing, spoolers stalling.
- **Rules and edge cases:**
  1. Print failures surface the system error, never a generic failure (aligns with PLAT-253) (new rule).
  2. Stalled spoolers detect and explain with remediation steps (new rule).
  3. Missing printers on saved presets prompt re-selection, never silently retarget (aligns with PLAT-103 honesty rules) (new rule).
  4. Driver quirks on tested platforms record in the lab matrix per PLAT-777-class rules (new rule).
- **Data:** Printer records.
- **API and events:** None.
- **UI:** Print errors.
- **Repo placement:** `apps/desktop/` print layer (`unknown`).
- **Dependencies:** PLAT-250, PLAT-253, PLAT-103, PLAT-777.
- **Acceptance:**
  - [ ] Print failures always explain themselves.
- **Test plan:** Driver matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Errors localized.

### PLAT-899 Print layout fidelity

- **Parent / sub-features:** PLAT-250, PLAT-253.
- **What it does:** What prints matching what shows.
- **Rules and edge cases:**
  1. Print stylesheets audit per release against screen layout (aligns with PLAT-495 audit cadence) (new rule).
  2. RTL content prints mirrored correctly per the RTL rules in this folder (aligns with PLAT-868-class direction rules) (new rule).
  3. Page breaks never orphan headings or split rows mid-cell (new rule).
  4. Dark-mode content prints in a light print theme by default (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print preview.
- **Repo placement:** `apps/desktop/` print layer (`unknown`).
- **Dependencies:** PLAT-250, PLAT-253, PLAT-495.
- **Acceptance:**
  - [ ] Printed output matches preview.
- **Test plan:** Visual print diffs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL prints mirrored.

### PLAT-900 PDF generation limits

- **Parent / sub-features:** PLAT-252.
- **What it does:** Share-as-PDF at scale.
- **Rules and edge cases:**
  1. Large documents paginate with progress, never block (aligns with PLAT-362) (new rule).
  2. PDF memory limits on mobile degrade to smaller ranges with an explanation (aligns with PLAT-877 extension-limit rules) (new rule).
  3. Generated PDFs embed fonts or degrade deterministically (unverified per platform) (new rule).
  4. PDF metadata includes app name and creation date, nothing personal beyond content (aligns with LSYN-014 privacy floor) (new rule).
- **Data:** PDF records.
- **API and events:** None.
- **UI:** PDF flow.
- **Repo placement:** `packages/` export layer (`unknown`).
- **Dependencies:** PLAT-252, PLAT-362, PLAT-877, LSYN-014.
- **Acceptance:**
  - [ ] Big PDFs never crash the device.
- **Test plan:** Scale matrix.
- **Sources:** Font behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-901 Mobile print paths

- **Parent / sub-features:** PLAT-252.
- **What it does:** AirPrint and Android print frameworks.
- **Rules and edge cases:**
  1. Mobile print hands off to the system framework per PLAT-252, never custom drivers (new rule).
  2. Framework failures surface system errors per PLAT-898 rules (new rule).
  3. Print-from-share-sheet composes with PLAT-877 memory limits (new rule).
  4. Print job state never persists personal content beyond the job (aligns with PLAT-900 metadata rules) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print sheet.
- **Repo placement:** `apps/native/` print layer (`unknown`).
- **Dependencies:** PLAT-252, PLAT-877, PLAT-898, PLAT-900.
- **Acceptance:**
  - [ ] Mobile print always uses system paths.
- **Test plan:** Mobile print matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### PLAT-902 Print preview accuracy

- **Parent / sub-features:** PLAT-250.
- **What it does:** Preview matching the paper.
- **Rules and edge cases:**
  1. Preview renders with the same engine as the print path (aligns with PLAT-899) (new rule).
  2. Paper size and margins from the printer, never assumed (new rule).
  3. Preview on hi-dpi displays renders at print resolution for accuracy (new rule).
  4. Preview failures fall back to system preview per PLAT-891-class fallback rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Preview.
- **Repo placement:** `apps/desktop/` print layer (`unknown`).
- **Dependencies:** PLAT-250, PLAT-899, PLAT-891.
- **Acceptance:**
  - [ ] Preview never lies about output.
- **Test plan:** Preview diff matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Preview mirrors RTL.

### PLAT-903 Offline print behavior

- **Parent / sub-features:** PLAT-250.
- **What it does:** Printing without connectivity.
- **Rules and edge cases:**
  1. Printing local content never requires network (aligns with the offline-first rules in folder 26) (new rule).
  2. Cloud-only content explains the limitation and offers local alternatives (aligns with PLAT-727-class honesty) (new rule).
  3. Print queues offline report honestly, never claim success (new rule).
  4. Offline print tests run in the poor-network lab per PLAT-777-class rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Offline states.
- **Repo placement:** `apps/desktop/` print layer (`unknown`).
- **Dependencies:** PLAT-250, PLAT-727, PLAT-777.
- **Acceptance:**
  - [ ] Offline printing works for local content.
- **Test plan:** Offline matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### PLAT-904 Print content selection rules

- **Parent / sub-features:** PLAT-253.
- **What it does:** What goes into a print job.
- **Rules and edge cases:**
  1. Selection printing includes exactly the selection, never hidden context (aligns with PLAT-253) (new rule).
  2. Collapsed sections print collapsed by default with an expand option (new rule).
  3. Attachments print as references with an option to embed per PLAT-900 limits (new rule).
  4. Private or locked content never prints without unlock (aligns with LSYN-112-class lock rules) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Print options.
- **Repo placement:** `apps/desktop/` print layer (`unknown`).
- **Dependencies:** PLAT-253, PLAT-900, LSYN-112.
- **Acceptance:**
  - [ ] Print jobs contain only what the user picked.
- **Test plan:** Selection matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Options localized.

### PLAT-905 Print telemetry limits

- **Parent / sub-features:** PLAT-250.
- **What it does:** What print telemetry may record.
- **Rules and edge cases:**
  1. Print telemetry records job success and page counts only, never content (aligns with DISC-075-class rules) (new rule).
  2. Buffering and retention follow LSYN-143, LSYN-145 and LSYN-176 (new rule).
  3. Opt-out follows LSYN-144 (new rule).
  4. Printer names never leave the device (new rule).
- **Data:** Telemetry records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/desktop/` diagnostics layer (`unknown`).
- **Dependencies:** PLAT-250, LSYN-143, LSYN-144, LSYN-145, LSYN-176.
- **Acceptance:**
  - [ ] Print telemetry never captures content.
- **Test plan:** Telemetry audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
