# 13.204 Per-surface zoom memory display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZKP-001, ZKP-002, ZKP-003, ZKP-004, ZKP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZKP block: whether each surface remembers its zoom level between visits, the reset behavior and the accessibility interaction. Zoom mechanics live in the ZOM block; this file covers the memory behavior. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZKP-001 Zoom memory choices

- **Parent / sub-features:** Parent surface: Settings -> Display -> Zoom memory.
- **What it does:** the learner chooses per surface type whether zoom persists: remember per surface, always reset, or a global default.
- **Rules and edge cases:**
  1. Choices per surface type (documents, media, boards): remember, reset on leave; default remember for documents, reset for media, documented.
  2. A global toggle overrides all to reset-always for learners who prefer predictability, tested.
  3. The settings list each surface type with its current choice, tested.
  4. Choices persist per device and never sync (display comfort is per-device), documented.
  5. The docs state memory applies to the same content on the same device.
- **Data:** Per-device zoom prefs and levels.
- **API and events:** Local persistence.
- **UI:** Zoom memory settings.
- **Repo placement:** Settings -> Display; zoomable surfaces.
- **Dependencies:** STG-001, ZOM-001.
- **Acceptance:**
  - [ ] Per-type choices (UI tests).
  - [ ] Global override (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings labels localize.

### ZKP-002 Memory restore fidelity

- **Parent / sub-features:** Parent surface: Settings -> Display -> Zoom memory.
- **What it does:** a remembered surface restores its zoom level and the visible region, not just the factor.
- **Rules and edge cases:**
  1. Restore sets the zoom factor and the centered region from the last visit, tested.
  2. If the content changed size since, restore fits the factor and clamps the region validly, tested.
  3. Restore happens after first render without visible jumping, tested.
  4. A double-tap reset gesture returns to the default zoom and clears the memory for that surface, documented.
  5. Restore never applies one surface's zoom to different content, enforced.
- **Data:** Zoom level and region per surface.
- **API and events:** Local persistence.
- **UI:** Zoomable surfaces.
- **Repo placement:** All zoomable surfaces.
- **Dependencies:** ZKP-001, ZOM-001.
- **Acceptance:**
  - [ ] Fidelity (UI tests).
  - [ ] Clamp behavior (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Region restore correct in RTL layouts.

### ZKP-003 Memory and accessibility zoom

- **Parent / sub-features:** Parent surface: Settings -> Display -> Zoom memory.
- **What it does:** system accessibility zoom and the app's type scaling are separate channels from content zoom; the docs keep them distinct and the settings cross-link.
- **Rules and edge cases:**
  1. System zoom features override app rendering per platform contract, documented.
  2. Type scaling (TYP rules) reflows text and does not interact with content zoom memory, documented.
  3. The settings surface links the accessibility settings with one explanatory line, tested.
  4. Zoom memory never fights an accessibility feature; conflicts resolve toward the system setting, documented.
  5. The accessibility help article explains the three channels in plain language.
- **Data:** None beyond ZKP-001.
- **API and events:** None.
- **UI:** Settings links.
- **Repo placement:** Settings; help.
- **Dependencies:** ACC-001, TYP-001, ZKP-001.
- **Acceptance:**
  - [ ] Channel separation (manual device pass).
  - [ ] Link display (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform accessibility knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### ZKP-004 Memory storage bounds

- **Parent / sub-features:** Parent surface: Settings -> Display -> Zoom memory.
- **What it does:** zoom memory stores per surface with a bounded count; the least recently used entries drop silently.
- **Rules and edge cases:**
  1. The store keeps a documented maximum of remembered surfaces; least recently used drop beyond it, documented.
  2. Dropped memory means the surface opens at default zoom, never an error, tested.
  3. Deleting content clears its zoom memory immediately, enforced.
  4. Data-clearing rules wipe zoom memory with display preferences (RCL rules), tested.
  5. Storage use is negligible and excluded from storage displays, stated.
- **Data:** Bounded zoom rows.
- **API and events:** Local persistence.
- **UI:** None.
- **Repo placement:** Data layer.
- **Dependencies:** RCL-002, ZKP-001.
- **Acceptance:**
  - [ ] Bound behavior (unit test).
  - [ ] Cascade clearing (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### ZKP-005 Zoom memory in shared and locked contexts

- **Parent / sub-features:** Parent surface: Settings -> Display -> Zoom memory.
- **What it does:** zoom memory is per device and per local content view; shared content remembers per the local device, and locked content follows the same rules with no special casing.
- **Rules and edge cases:**
  1. Shared records keep zoom memory on the viewing device only; the owner never sees viewer zoom state, enforced.
  2. Locked records follow identical memory rules; memory never bypasses the lock (LCK rules), enforced.
  3. Presenting or classroom display modes (PRS rules) ignore personal zoom memory and use the presentation defaults, tested.
  4. The docs state memory is a local comfort feature, not part of the content.
  5. Zoom state never syncs as content data (SYN rules), enforced.
- **Data:** Per-device zoom rows.
- **API and events:** Local persistence.
- **UI:** Zoomable surfaces.
- **Repo placement:** All zoomable surfaces.
- **Dependencies:** LCK-001, PRS-001, SYN-001, ZKP-001.
- **Acceptance:**
  - [ ] Local-only memory (code review check).
  - [ ] Presentation default (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.
