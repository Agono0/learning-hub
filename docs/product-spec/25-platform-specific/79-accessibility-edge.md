# 25. Platform: accessibility edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per accessibility failure mode. Basics live in 45-accessibility (PLAT-484..495); these entries cover focus loss, dynamic content, motion triggers, contrast breakage and audit process.

### PLAT-762 Focus loss after dynamic updates

- **Parent / sub-features:** 45-accessibility.
- **What it does:** Screen reader focus dropping on re-render.
- **Rules and edge cases:**
  1. Focus restores to the logical element after list updates (aligns with PLAT-493) (new rule).
  2. Deleted focused elements move focus to the nearest stable landmark (new rule).
  3. Focus restoration never fights the user's own navigation (new rule).
  4. Focus loss cases record in the regression audit per PLAT-495 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Focus behavior.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-493, PLAT-495.
- **Acceptance:**
  - [ ] Updates never strand keyboard users.
- **Test plan:** Focus audit scenarios.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Focus order mirrors in RTL per PLAT-522.

### PLAT-763 Live region discipline

- **Parent / sub-features:** PLAT-494.
- **What it does:** Announcements flooding screen readers.
- **Rules and edge cases:**
  1. Live regions use polite by default; assertive only for blocking errors (aligns with PLAT-494) (new rule).
  2. Repeated identical announcements deduplicate (new rule).
  3. Progress announcements throttle per DISC-242 in folder 26 (new rule).
  4. Announcement text is written for listening, not copied from visual labels (new rule).
- **Data:** None.
- **API and events:** Announcements.
- **UI:** None.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-494, DISC-242.
- **Acceptance:**
  - [ ] Announcements inform without flooding.
- **Test plan:** Screen reader pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announcements localized.

### PLAT-764 Motion sensitivity beyond reduced motion

- **Parent / sub-features:** PLAT-490.
- **What it does:** Animations the setting does not cover.
- **Rules and edge cases:**
  1. Reduced motion replaces animation with instant or fade alternatives (aligns with PLAT-490) (new rule).
  2. Parallax and auto-playing motion honor the setting even in third-party content containers (new rule).
  3. Essential motion (progress feedback) keeps a non-motion alternative (new rule).
  4. Motion settings audit per release per PLAT-495 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Motion behavior.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-490, PLAT-495.
- **Acceptance:**
  - [ ] No vestibular triggers under reduced motion.
- **Test plan:** Motion audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-765 Forced colors breakage

- **Parent / sub-features:** PLAT-491.
- **What it does:** High contrast modes breaking custom UI.
- **Rules and edge cases:**
  1. Custom controls use system colors under forced colors (aligns with PLAT-491) (new rule).
  2. Charts and visual encodings keep non-color channels (patterns, labels) (new rule).
  3. Focus indicators survive forced colors (new rule).
  4. Forced-colors screenshots join the release audit per PLAT-495 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Theming.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-491, PLAT-495.
- **Acceptance:**
  - [ ] UI stays usable in forced colors.
- **Test plan:** Forced-colors pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-766 Text scaling extremes

- **Parent / sub-features:** PLAT-492.
- **What it does:** Maximum text sizes breaking layouts.
- **Rules and edge cases:**
  1. Layouts scroll rather than clip at maximum text scale (aligns with PLAT-492) (new rule).
  2. Fixed-height elements that must clip use ellipsis with full-text access (new rule).
  3. Touch targets grow with text scale where the platform supports it (unverified per platform) (new rule).
  4. Maximum-scale screenshots join the release audit per PLAT-495 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Layouts.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-492, PLAT-495.
- **Acceptance:**
  - [ ] Maximum text never loses content.
- **Test plan:** Scaling pass.
- **Sources:** Target growth unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Scaling tested with Arabic text.

### PLAT-767 Screen reader coverage gaps

- **Parent / sub-features:** PLAT-484, PLAT-485, PLAT-486, PLAT-487, PLAT-488, PLAT-489.
- **What it does:** Platform readers behaving differently.
- **Rules and edge cases:**
  1. Per-reader coverage matrices record tested flows per PLAT-484..489 (new rule).
  2. Known gaps list with workarounds and target fixes (new rule).
  3. Custom components ship with per-platform semantic mappings (new rule).
  4. Coverage regressions block release per PLAT-495 (new rule).
- **Data:** Coverage matrix.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-484, PLAT-485, PLAT-486, PLAT-487, PLAT-488, PLAT-489, PLAT-495.
- **Acceptance:**
  - [ ] Every core flow reads on every platform reader.
- **Test plan:** Reader matrix pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic reader coverage included.

### PLAT-768 Accessibility and security conflicts

- **Parent / sub-features:** 45-accessibility.
- **What it does:** Protections breaking assistive tech.
- **Rules and edge cases:**
  1. Screen protection never blocks screen readers (aligns with PLAT-665) (new rule).
  2. App lock screens are fully operable by assistive tech (aligns with PLAT-747) (new rule).
  3. Conflicts between protection and access resolve in favor of access with a recorded decision (new rule).
  4. Conflict cases record in the security review notes (new rule).
- **Data:** Decision records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-665, PLAT-747.
- **Acceptance:**
  - [ ] Security never excludes assistive tech.
- **Test plan:** Conflict scenario tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-769 Accessibility regression audit process

- **Parent / sub-features:** PLAT-495.
- **What it does:** Keeping the audit effective.
- **Rules and edge cases:**
  1. The audit checklist versions with the app (aligns with PLAT-495) (new rule).
  2. New features add audit items before release (new rule).
  3. Audit findings get owners and target releases (new rule).
  4. External audits, when run, merge findings into the same tracker (new rule).
- **Data:** Audit records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` accessibility audit (`unknown`).
- **Dependencies:** PLAT-495.
- **Acceptance:**
  - [ ] The audit catches regressions before users do.
- **Test plan:** Audit process review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
