# 14.85 Archiving a form

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns retiring a form from the working list without deleting it: the archive state, its surfaces, and the way back. Closing is FFM-009's family; deleting a form is the form family's destructive act; responses are FRS-002's family.

Read in the tree before writing:

- Closing stops new responses; nothing retires a form from the list while keeping it inspectable. Archive is a list-and-access state, distinct from closed, and the two compose plainly.

### AFM-001 Archiving a form removes it from the working list, closes it to new responses, and keeps everything readable

- **Parent / sub-features:** root of 14.85, beside FFM-009. Children AFM-002 (what still works), AFM-003 (restoring).
- **What it does:** One act archives a form: it leaves the main list, stops accepting responses (the closed state), and keeps all responses, settings and history readable in an archived view.
- **Rules and edge cases:**
  - 1. Archiving implies closing, stated at the act, because an archived form still accepting responses is an inbox filling in a drawer nobody opens.
  - 2. The public link serves the closed message, not a 404, per the public-surface discipline (FRS-004's family), because a link that dies without a word is a broken promise to respondents who saved it.
  - 3. Archived forms count nowhere in the working list's numbers (counts, badges), and appear in their own archived section with the archive date, because a working list padded with retired forms is a list you stop trusting.
  - 4. Everything stays readable: responses, summary, settings, automation history, per the everything-stays-readable discipline, because archive is retirement, not erasure, and the day someone needs last year's waiver responses is coming.
  - 5. Bulk archiving from the list follows the bulk-act discipline (confirm with the count), because twenty forms vanishing from the list on one misclick is a support ticket in waiting.
  - 6. A test archives and asserts the closed public surface, the list behavior and full readability.
- **Data:** `forms.archived_at` (`new` column, migration placeholder 068).
- **API and events:** `form_archive` mutation (single and bulk). Event `form.archived`.
- **UI:** the archive action, the archived section, the closed public message.
- **Repo placement:** core `packages/core/src/forms/` (`new`), the forms list, tests (`new`).
- **Dependencies:** FFM-009, FRS-004, FRS-002.
- **Acceptance:**
  - [ ] Archive closes and retires.
  - [ ] Public link says closed, not 404.
  - [ ] Everything readable.
- **Test plan:** an archive-surfaces test; a bulk test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archive state exists; only closing and deleting.
- **Arabic and RTL:** The section and messages are translated.

### AFM-002 Automations stop, embeds and share links go quiet, and scheduled anything is stated as stopped, not silently running

- **Parent / sub-features:** AFM-001. Children AFM-002.1 (the automations), AFM-002.2 (the quiet surfaces).
- **What it does:** On archive, the form's automations pause with their state kept; embeds render the closed state; scheduled reports about the form stop with the fact stated.
- **Rules and edge cases:**
  - 1. Automations pause rather than delete, keeping their configuration, because restoring the form must not mean rebuilding its wiring from memory.
  - 2. Since the form accepts no responses, the automations have nothing to fire on anyway; the pause is for the owner's clarity in the automation list, stated as "paused with the form", because an automation listed as active on a dead form is a status lie.
  - 3. Embeds render the same closed message as the public link, per EMB-001's family, because an embed showing a different story than the link is two products arguing.
  - 4. Any scheduled digest or report naming the form drops it with the fact stated on the schedule's screen, per the no-silent-change discipline, because a report that quietly stops mentioning the form you care about is a report you stop believing.
  - 5. A test archives a form with automations and an embed and asserts the paused states and the closed embed.
- **Data:** the automation pause derives from `archived_at`; no new storage.
- **API and events:** the automation list read path.
- **UI:** the automation list marker, the closed embed.
- **Repo placement:** the automation list beside 05's family, the embed renderer, tests (`new`).
- **Dependencies:** AFM-001, EMB-001.
- **Acceptance:**
  - [ ] Automations paused, config kept.
  - [ ] Embeds match the public link.
  - [ ] Schedules state the stop.
- **Test plan:** an automation-and-embed test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archive behavior exists for automations or embeds.
- **Arabic and RTL:** The markers are translated.

### AFM-003 Restoring a form is one act that reopens nothing by itself, and the audit trail records both directions

- **Parent / sub-features:** AFM-001. Children AFM-003.1 (the restore), AFM-003.2 (the record).
- **What it does:** Unarchiving returns the form to the working list in the closed state; reopening to responses is the owner's separate explicit act (FFM-009's reopen).
- **Rules and edge cases:**
  - 1. Restore lands the form closed, never open, because the owner archived it for a reason and a restore that starts accepting responses uninvited is a form answering the door in its sleep.
  - 2. Automations stay paused on restore until the form reopens, when they resume with the fact stated, because an automation firing for a still-closed form is a machine doing chores for a door nobody can walk through.
  - 3. Both archive and restore write to the form's history with actor and time, per the audit discipline (PRM-040's family for workspace-level facts), because "who retired the waiver form" is a real question with a date attached.
  - 4. Deleting an archived form follows the ordinary deletion rules unchanged, because archive is a state, not a shield, and the deletion path needs no special case.
  - 5. A test archives, restores, reopens, and asserts the state sequence and the history rows.
- **Data:** the flag clears; history rows on the form.
- **API and events:** `form_unarchive` mutation. Event `form.unarchived`.
- **UI:** the restore action, the history entries.
- **Repo placement:** core `packages/core/src/forms/` (`new`), tests (`new`).
- **Dependencies:** AFM-001, AFM-002, FFM-009.
- **Acceptance:**
  - [ ] Restore lands closed.
  - [ ] Automations resume only on reopen.
  - [ ] Both directions recorded.
- **Test plan:** a state-sequence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore path exists.
- **Arabic and RTL:** The history entries are translated.
