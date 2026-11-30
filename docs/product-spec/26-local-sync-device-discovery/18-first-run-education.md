# 26. Local sync: first run and education

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per education surface for discovery and local sync.

### DISC-050 Local sync explainer

- **Parent / sub-features:** LSYN-022.
- **What it does:** The one-time explainer shown before a device first advertises itself.
- **Rules and edge cases:**
  1. Shown exactly once per device before the first advertisement (LSYN-022 rule 2); resetting settings shows it again.
  2. Content states: what is broadcast (DISC-008 fields), who can see it (same network), that pairing is required before any data moves, and that advertising can be turned off any time.
  3. The explainer has no "do not show again" checkbox; its once-per-device behavior is automatic (new rule).
  4. Dismissing without enabling leaves advertising off (new rule).
- **Data:** Shown flag in settings (`new`).
- **API and events:** None.
- **UI:** Explainer sheet.
- **Repo placement:** UI layer (`unknown`: confirm sheet system).
- **Dependencies:** LSYN-022, DISC-008.
- **Acceptance:**
  - [ ] Shows before the first advertisement, never after.
  - [ ] Dismissal leaves advertising off.
- **Test plan:** Fresh-install walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fully localized; a reviewed Arabic translation is required before release (new rule).

### DISC-051 Nearby sheet empty-state education

- **Parent / sub-features:** LSYN-035.
- **What it does:** What the empty Nearby sheet teaches.
- **Rules and edge cases:**
  1. First empty state explains why a device might not appear: advertising off on the other device, different network, isolation (DISC-047); later empty states show a shorter version (new rule).
  2. The empty state always offers the pairing-code path (DISC-040) and a help link.
  3. The empty state never claims the other device is broken; copy stays neutral (new rule).
  4. The help link opens the local sync help page, localized.
- **Data:** First-shown flag in settings (`new`).
- **API and events:** None.
- **UI:** Empty state.
- **Repo placement:** Sheet UI (`unknown`: confirm location).
- **Dependencies:** LSYN-035, DISC-040.
- **Acceptance:**
  - [ ] First and later empty states differ.
  - [ ] Pairing-code path is always offered.
- **Test plan:** Walkthrough with no peers.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Localized.

### DISC-052 First successful sync confirmation

- **Parent / sub-features:** LSYN-037.
- **What it does:** The extra confirmation after the very first successful local sync.
- **Rules and edge cases:**
  1. The first successful sync per device pair shows a fuller summary: what moved, where it is, and how to unpair (DISC-043) (new rule).
  2. Later syncs use the ordinary toast (LSYN-037); the fuller summary never repeats for the same pair.
  3. The summary includes a pointer to the trusted devices page (DISC-044).
  4. A first sync that merged zero records still shows the fuller summary once, saying nothing needed to move; the pair is then marked seen.
  5. If the fuller summary is dismissed mid-display (app backgrounded), it does not reappear; the flag is set when the summary is shown, not when it is read.
- **Data:** First-sync flag per peer in settings (`new`).
- **API and events:** None.
- **UI:** Summary card.
- **Repo placement:** UI layer (`unknown`).
- **Dependencies:** LSYN-037, DISC-043, DISC-044.
- **Acceptance:**
  - [ ] Shows once per device pair.
- **Test plan:** First-sync walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Localized.

### DISC-053 Help page: local sync

- **Parent / sub-features:** DISC-051.
- **What it does:** The help content for discovery and local sync.
- **Rules and edge cases:**
  1. Covers: what local sync is, what is broadcast, pairing steps per platform, network requirements, troubleshooting for each error state in files 16 and 17 of this folder (new rule).
  2. Every in-app error state links to its specific help section, not the top of the page (new rule).
  3. The page ships with the app and works offline (new rule).
  4. Screenshots are per platform and localized where they contain text (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Help page.
- **Repo placement:** Help content location (`unknown`: confirm where help content lives).
- **Dependencies:** DISC-051, PLAT-150..153, DISC-045..049.
- **Acceptance:**
  - [ ] Works fully offline.
  - [ ] Error states deep-link to their section.
- **Test plan:** Link audit; offline check.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fully localized including screenshots.
