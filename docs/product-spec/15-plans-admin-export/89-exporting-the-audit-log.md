# 15.89 Exporting the audit log

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns getting the workspace's audit history out as data: the export, its shape, and who may run it. The audit log is PRM-040's family; the full export is CEX-001's family.

Read in the tree before writing:

- PRM-040 records append-only audit events. Nothing in the tree offers them as an export; CEX-001's bundle is the general-purpose export and the audit log's size and purpose argue for its own narrow export rather than a spot inside the bundle.

### AEX-001 The owner can export the audit log as a CSV over a stated date range, complete or not at all

- **Parent / sub-features:** root of 15.89. Children AEX-002 (the shape), AEX-003 (access and audit).
- **What it does:** From the audit view the owner exports events between two stated dates as one CSV; the export runs server-side and downloads through the ordinary link flow (IDO-001's family).
- **Rules and edge cases:**
  - 1. The range is inclusive, timezone-stated, and capped at a stated span (a year), because unbounded range exports are how a UI button becomes a database incident.
  - 2. The export is complete for its range or fails loudly: never truncated silently, per the export family's completeness rule (CEX-001), because an audit extract missing its middle is worse than none.
  - 3. The export reflects the log as of run time with the run time recorded inside the file, because an audit document without its own timestamp invites arguments about what it covered.
  - 4. Only the owner role runs it, because the audit log names every actor and every act, and that is the workspace's most sensitive readable surface.
  - 5. A test exports a seeded range and asserts completeness against the stored events and the recorded run time.
- **Data:** the export reads the audit store; the file lands through IDO-001's flow; no new table.
- **API and events:** `audit_export` mutation with the range. Event `audit.exported` with the range and row count.
- **UI:** the export control on the audit view with the range picker.
- **Repo placement:** the audit service beside PRM-040's family, the export flow beside IDO-001, tests (`new`).
- **Dependencies:** PRM-040, IDO-001.
- **Acceptance:**
  - [ ] Bounded stated range.
  - [ ] Complete or loud failure.
  - [ ] Owner only.
- **Test plan:** a completeness test; a range-cap test.
- **Sources:** our design.
- **Baseline:** `[ ]` no audit export exists.
- **Arabic and RTL:** The view is translated; the CSV is data.

### AEX-002 The CSV is one row per event with stable headers, actor ids, act, target and timestamp - and no payloads

- **Parent / sub-features:** AEX-001. Children AEX-002.1 (the columns), AEX-002.2 (the no-payload rule).
- **What it does:** Each row carries the event's timestamp, actor, action, target kind and id, and result; no request bodies, no content, no diffs.
- **Rules and edge cases:**
  - 1. Headers are stable English identifiers, per the export family's header rule (FRS-007's discipline), because an audit CSV is consumed by scripts and compliance tooling that must not re-learn our headers per release.
  - 2. Timestamps are UTC ISO with the timezone fact stated in a header comment row or companion line, per the export family's time rule, because a timestamp without a zone is a number, not a time.
  - 3. Payloads never export: the row says what happened to what, never the data it carried, per PRM-040's minimization rule, because an audit export containing the audited data is a data export wearing an audit costume.
  - 4. Actor identifiers are the workspace's member identifiers, resolvable against the member list, because an actor id that matches nobody is a clue, not an answer.
  - 5. A test exports events around a sensitive act and asserts the row shape and the absence of payload content.
- **Data:** no new storage.
- **API and events:** the export read path.
- **UI:** the CSV itself.
- **Repo placement:** the audit service (`new`), tests (`new`).
- **Dependencies:** AEX-001, PRM-040.
- **Acceptance:**
  - [ ] Stable headers, UTC times.
  - [ ] No payloads.
  - [ ] Resolvable actors.
- **Test plan:** a shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no audit CSV shape exists.
- **Arabic and RTL:** No new copy.

### AEX-003 Exporting the audit log is itself an audited act, and the fact of past exports is visible to the owner

- **Parent / sub-features:** AEX-001. Children AEX-003.1 (the self-audit), AEX-003.2 (the visibility).
- **What it does:** Each export writes its own audit event (range, row count, actor); the audit view shows past exports among the events.
- **Rules and edge cases:**
  - 1. The self-audit event is written by the same append-only path as every other event, per PRM-040's single-path rule, because a special-cased audit writer is where audit integrity goes to die.
  - 2. The event records range and row count, never the file, because the file is the data and the event is the fact.
  - 3. Past exports are visible in the ordinary audit view filtered to the act, because "who has taken the audit log out of the building" is itself an audit question.
  - 4. A test exports and asserts the self-audit event with its facts.
- **Data:** the audit event row.
- **API and events:** inside the export path.
- **UI:** the audit view's filter.
- **Repo placement:** the audit service (`new`), tests (`new`).
- **Dependencies:** AEX-001, PRM-040.
- **Acceptance:**
  - [ ] Self-audited through the same path.
  - [ ] Facts only, never the file.
  - [ ] Visible in the view.
- **Test plan:** a self-audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no export self-audit exists.
- **Arabic and RTL:** The filter label is translated.
