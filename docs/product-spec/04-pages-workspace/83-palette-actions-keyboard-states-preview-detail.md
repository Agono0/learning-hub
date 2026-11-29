# 04.83 State and error detail for palette actions, keyboard model, empty and error states, and preview pane

Per state and per error detail that deepens PGS-066, PGS-067, PGS-068 and PGS-069. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-16-commands-hotkeys.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-066 to 069 give the main rules; registry validation, wrap, offline and preview dwell states are not written out.

### PGS-970 [ ] Registry and availability

- **Parent / sub-features:** deepens PGS-066. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every action declares a stable id, label, optional shortcut, keywords, availability and run in one registry, per PGS-066 rule 1.
- **Rules and edge cases:**
  1. Every action declares a stable id, label, optional shortcut, keywords, availability and run in one registry, per PGS-066 rule 1.
  2. A duplicate action id is a startup error naming both registrations.
  3. An unavailable action is listed disabled with its reason, per rule 2.
  4. A new action appears in the palette and the shortcut editor with no second registration, per rule 6.
  5. An availability function that throws marks the action unavailable with the reason unknown.
  6. An action id is never reused for a different meaning.
  7. Labels are translated and ids are not.
  8. The registry is read only at run time.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/actions/registry.ts` (new).
- **Dependencies:** PGS-066
- **Acceptance:**
  - [ ] Duplicate id is an error.
  - [ ] Disabled with reason.
  - [ ] Single registration.
- **Test plan:** registry tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-971 [ ] Run, keepOpen and shortcut display

- **Parent / sub-features:** deepens PGS-066. Children .1 rules, .2 states, .3 errors.
- **What it does:** Running an action closes the palette unless it declares keepOpen, per PGS-066 rule 3.
- **Rules and edge cases:**
  1. Running an action closes the palette unless it declares keepOpen, per PGS-066 rule 3.
  2. A row shows the effective shortcut after overrides and marks a conflict, per rule 4.
  3. An action that throws shows a toast and keeps the palette open with the query, per rule 7.
  4. Groups are navigation, page, study, appearance and data in alphabetical order inside, per rule 5.
  5. A keepOpen toggle shows its new state in the row.
  6. A run that takes over 1 second shows a working state.
  7. A double press runs the action once.
  8. The toast names the action and the failure.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/actions/run.ts` (new).
- **Dependencies:** PGS-066
- **Acceptance:**
  - [ ] Throw keeps query.
  - [ ] Effective shortcut shown.
  - [ ] Run once.
- **Test plan:** run tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-972 [ ] Selection and query

- **Parent / sub-features:** deepens PGS-067. Children .1 rules, .2 states, .3 errors.
- **What it does:** The selected row scrolls into view and selection wraps at the ends, per PGS-067 rule 1.
- **Rules and edge cases:**
  1. The selected row scrolls into view and selection wraps at the ends, per PGS-067 rule 1.
  2. Arrow movement never rewrites the query and typing resets selection to the first row, per rule 2.
  3. Focus never leaves the palette while open and Tab cycles within it, per rule 7.
  4. Home and End move to the first and last row.
  5. Page keys move by one visible page.
  6. An empty list leaves selection unset.
  7. A result list update keeps the selected row when it still exists.
  8. Selection is announced only on change.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/selection.ts` (new).
- **Dependencies:** PGS-067
- **Acceptance:**
  - [ ] Wraps.
  - [ ] Query untouched.
  - [ ] Tab cycles.
- **Test plan:** selection tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-973 [ ] Hints, toggle and announcement

- **Parent / sub-features:** deepens PGS-067. Children .1 rules, .2 states, .3 errors.
- **What it does:** Cmd or Ctrl Enter works only for results with a side peek target and the hint appears only then, per PGS-067 rule 3.
- **Rules and edge cases:**
  1. Cmd or Ctrl Enter works only for results with a side peek target and the hint appears only then, per PGS-067 rule 3.
  2. Escape follows PGS-060 rule 3 and Cmd or Ctrl K closes an open palette, per rule 4.
  3. The footer lists three hints for the mode and updates on mode change, per rule 5.
  4. A screen reader hears result 3 of 12, group, title on selection change only, per rule 6.
  5. A mode change is announced once.
  6. Hints are text, not icons alone.
  7. A disabled combination does nothing and does not beep.
  8. Hint text follows the interface language.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/hints.ts` (new).
- **Dependencies:** PGS-067
- **Acceptance:**
  - [ ] Three hints.
  - [ ] Announce on change only.
  - [ ] Toggle closes.
- **Test plan:** hint tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-974 [ ] Empty, failed and rate limited

- **Parent / sub-features:** deepens PGS-068. Children .1 rules, .2 states, .3 errors.
- **What it does:** No results shows the query, a fewer words suggestion and a create row when the mode allows, never a blank list, per PGS-068 rule 1.
- **Rules and edge cases:**
  1. No results shows the query, a fewer words suggestion and a create row when the mode allows, never a blank list, per PGS-068 rule 1.
  2. A failed request shows search unavailable with retry and keeps query and selection, per rule 2.
  3. A 429 shows a slow down message and retry disabled for two seconds, per rule 5.
  4. An error never clears the query and reopening restores the same state, per rule 7.
  5. Retry runs the same query once.
  6. A second failure shows the elapsed time.
  7. The create row uses the typed query as title.
  8. Errors are announced as alerts.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/states.ts` (new).
- **Dependencies:** PGS-068
- **Acceptance:**
  - [ ] Never blank.
  - [ ] Query kept.
  - [ ] Retry disabled two seconds.
- **Test plan:** state tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-975 [ ] Offline and degraded index

- **Parent / sub-features:** deepens PGS-068. Children .1 rules, .2 states, .3 errors.
- **What it does:** Offline shows local matches only with a banner that results are limited to this device and retry disabled, per PGS-068 rule 3.
- **Rules and edge cases:**
  1. Offline shows local matches only with a banner that results are limited to this device and retry disabled, per PGS-068 rule 3.
  2. While the index builds after an import the state says so with a progress hint and falls back to title matching, per rule 4.
  3. The engine mode fts5 or like shows in the footer when degraded, per rule 6.
  4. Coming online clears the banner and refreshes once.
  5. A progress hint never shows a fake percentage.
  6. The banner is text with an icon.
  7. Local matches never include pages the viewer cannot read.
  8. The degraded footer names why ranking looks rough.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/degraded.ts` (new).
- **Dependencies:** PGS-068
- **Acceptance:**
  - [ ] Banner device only.
  - [ ] Title fallback while building.
  - [ ] Mode in footer.
- **Test plan:** degraded tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-976 [ ] Preview request rules

- **Parent / sub-features:** deepens PGS-069. Children .1 rules, .2 states, .3 errors.
- **What it does:** The preview loads after a 120 ms dwell, per PGS-069 rule 1.
- **Rules and edge cases:**
  1. The preview loads after a 120 ms dwell, per PGS-069 rule 1.
  2. A preview of an unreadable page is never requested, per rule 3.
  3. Preview renders text only and never runs scripts, per rule 2.
  4. A change of selection cancels the pending request.
  5. A response for a stale selection is dropped.
  6. A repeated selection of the same row uses the cached preview for the session.
  7. The preview request carries the match range.
  8. Previews are not stored on disk.
- **Data:** none new.
- **API and events:** preview endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/preview-load.ts` (new).
- **Dependencies:** PGS-069
- **Acceptance:**
  - [ ] 120 ms dwell.
  - [ ] Stale dropped.
  - [ ] Text only.
- **Test plan:** preview load tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-977 [ ] Preview content, failure and pane

- **Parent / sub-features:** deepens PGS-069. Children .1 rules, .2 states, .3 errors.
- **What it does:** The preview shows at most 400 characters around the match, per PGS-069 rule 4.
- **Rules and edge cases:**
  1. The preview shows at most 400 characters around the match, per PGS-069 rule 4.
  2. A task hit shows notes, project, due date and done state, per rule 5.
  3. A failure shows preview unavailable in the pane and never blocks opening, per rule 6.
  4. The pane remembers width per user in the session and collapses below 1,024 px, per rule 7.
  5. A match at the start of the page shows no leading ellipsis.
  6. A match in an Arabic page keeps direction in the pane.
  7. The pane is a labelled region.
  8. Collapsing the pane keeps the selection.
- **Data:** none new.
- **API and events:** preview endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/preview-pane.ts` (new).
- **Dependencies:** PGS-069
- **Acceptance:**
  - [ ] 400 characters.
  - [ ] Task fields shown.
  - [ ] Failure never blocks open.
- **Test plan:** preview pane tests.
- **Sources:** `../research/obsidian-inventory-16-commands-hotkeys.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
