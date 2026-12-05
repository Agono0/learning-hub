# 15.32 The owner's compliance checklist

**Status:** reachable - `packages/core/src/admin/compliance.ts` exists and the import graph reaches it; `packages/core/tests/admin-compliance.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the single screen where an owner sees the state of every compliance-relevant control: what is on, what is off, and what each off item costs, with a path to each. Residency is `25-data-residency.md` (DRS-001); the agreement is `27-data-processing-agreement.md` (DPA-001); retention is `08-retention-and-data-lifecycle.md` (RET-001); two-factor is `28-requiring-two-factor-sign-in.md` (TWN-001); the allow-list is `30-ip-allow-list.md` (IPW-001); audit is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- No checklist table exists in `packages/db/src/schema.ts`; the checklist is computed from the other controls' real state on every read, so it can never drift from the truth it summarizes, and that rule is stated in every entry.
- Every item links the screen that owns it; this file adds no new control, only the honest overview, and it states that removing this screen would change nothing about the controls themselves.
- `09-admin-reporting-and-health.md` (RPT-001) owns the health summary; the checklist is about compliance posture, a different question, and the two screens link rather than overlap.

### CPL-001 One screen, computed live, with every item's state read from the real control

- **Parent / sub-features:** root of 15.32. Children CPL-002 (what an off item says), CPL-003 (the dated snapshot).
- **What it does:** The checklist lists each compliance-relevant control with its current state, computed from the control itself at read time, so the screen is never a stale copy of reality.
- **Rules and edge cases:**
  - 1. The items are a stated, closed list: the agreement version (DPA-001), the region pin (DRS-001), the retention rules (RET-001), the two-factor requirement (TWN-001), the IP allow-list (IPW-001), the audit log's presence (PRM-040) and the export path (XAR-001); each shows on, off or partially configured from the real control's state.
  - 2. No item's state is stored: every read computes from the controls, and a test asserts the screen cannot disagree with the underlying settings.
  - 3. Each item links the screen that owns it, so the checklist is a map, not a parallel control panel; nothing is switched from the checklist itself.
  - 4. The screen states what it is and is not in one line: a summary of controls, not a legal determination of compliance, because the product sells honesty about its own surface.
  - 5. An item whose control errors while being read shows unknown with the reason, never a guessed green.
  - 6. A test flips each control and asserts the checklist reflects it on the next read.
  - 7. A test breaks one control's read and asserts the item shows unknown with the reason.
- **Data:** none new; computed on read.
- **API and events:** `GET /api/workspaces/:id/compliance` (`new`). No new events.
- **UI:** the checklist screen.
- **Repo placement:** core `packages/core/src/admin/compliance.ts` (`new`), tests (`new`).
- **Dependencies:** DPA-001, DRS-001, RET-001, TWN-001, IPW-001, PRM-040, XAR-001.
- **Acceptance:**
  - [ ] The closed item list shows real, current state.
  - [ ] Nothing is stored; the screen cannot drift.
  - [ ] Items link their owning screens; nothing switches here.
  - [ ] The not-a-legal-determination line is present.
  - [ ] Errors read as unknown with reasons.
- **Test plan:** a flip test per control; a no-drift test; an unknown test.
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist exists.
- **Arabic and RTL:** The screen is translated; control names match their owning screens.

### CPL-002 An off item says what it costs and what turns it on, in the same breath

- **Parent / sub-features:** CPL-001. Children CPL-002.1 (the cost line), CPL-002.2 (the partial state).
- **What it does:** Every off or partial item carries one line stating the exposure and one action reaching the control, so the screen reads as decisions, not decorations.
- **Rules and edge cases:**
  - 1. Each off item states its cost in plain words, such as what an absent retention rule means for old data, or what no two-factor means for stolen passwords; the lines are stated per item and reviewed as copy, not generated from flags.
  - 2. The action on each item lands on the owning screen with the relevant section open, so the path from seeing to fixing is one click.
  - 3. A partially configured item, such as an allow-list with entries but exceptions outstanding (IPW-003), shows as partial with the specific gap named, never as a comfortable on.
  - 4. Items the current plan does not include (ENT-001) show as unavailable with the plan named, never as a red failure, because a plan boundary is not a misconfiguration.
  - 5. The screen keeps no score and shows no percentage, because a number invites treating compliance as a progress bar; the state per item is the whole message.
  - 6. A test reads an off item and asserts the cost line and the landing target.
  - 7. A test builds a partial state and asserts the named gap.
  - 8. A test on a lower plan asserts the unavailable treatment and the plan name.
- **Data:** none new.
- **API and events:** part of CPL-001. No new events.
- **UI:** the item rows.
- **Repo placement:** core `packages/core/src/admin/compliance.ts` (`new`), tests (`new`).
- **Dependencies:** CPL-001, IPW-003, ENT-001.
- **Acceptance:**
  - [ ] Off items carry a reviewed cost line.
  - [ ] Actions land on the owning screen, section open.
  - [ ] Partial states name the specific gap.
  - [ ] Plan boundaries show as unavailable, named.
  - [ ] No score and no percentage exist.
- **Test plan:** a cost-line test; a landing test; a partial test; a plan test.
- **Sources:** our design.
- **Baseline:** `[ ]` no item rows exist.
- **Arabic and RTL:** The lines are translated.

### CPL-003 A dated snapshot can be exported for the file, and it says what it is

- **Parent / sub-features:** CPL-001. Children CPL-003.1 (the snapshot), CPL-003.2 (the provenance).
- **What it does:** The owner can export the checklist as a dated document for their own compliance file; the document states that it is a point-in-time system summary, not an attestation.
- **Rules and edge cases:**
  - 1. The snapshot renders the current item states with the workspace name, the date and time, and the version of each underlying record where one exists, such as the agreement version (DPA-001).
  - 2. The document states its own provenance in one line: generated by the system from live control state, describing the controls' settings, not an audit or a legal finding.
  - 3. The filename carries the workspace and the date (XAR-004), and the export action is audited like other record exports (PRM-040).
  - 4. The snapshot includes the item list version, so a document from last year can be read against the checklist that produced it.
  - 5. A test exports and asserts the date, the provenance line, the per-record versions and the filename rule.
  - 6. A test asserts the audit row for the export.
- **Data:** none new.
- **API and events:** `GET /api/workspaces/:id/compliance/snapshot` (`new`). Events `compliance.snapshot.exported`.
- **UI:** the export action.
- **Repo placement:** core `packages/core/src/admin/compliance.ts` (`new`), tests (`new`).
- **Dependencies:** CPL-001, DPA-001, XAR-004, PRM-040.
- **Acceptance:**
  - [ ] The snapshot carries workspace, date and per-record versions.
  - [ ] The provenance line is honest about what the document is.
  - [ ] The filename follows the naming rule; the export is audited.
  - [ ] The item list version is included.
- **Test plan:** a snapshot test; a provenance test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no snapshot exists.
- **Arabic and RTL:** The document is translated; dates use the locale's format.
