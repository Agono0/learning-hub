# 14.111 Automatic response retention

Header: repo read at branch head `46216a20` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the self-cleaning form: a retention setting that deletes responses older than a stated span, for polls, sign-up sheets and anything that should not keep personal data forever. Manual deletion is `03-form-publishing-and-responses.md` (FRS-001's deletion rule); the respondent-metadata stance is `110-what-a-response-records-about-its-respondent.md` (RRM-001), whose minimization this extends over time.

Read in the tree before writing:

- `03-form-publishing-and-responses.md` (FRS-001) for the response record and deletion rule

### RTN-001 A form can delete its responses older than a stated span, off by default, with the deletion real and logged

- **Parent / sub-features:** FRS-001. Children RTN-001.1 (the setting), RTN-001.2 (the job).
- **What it does:** The form's settings offer a retention span (`proposal`: 7, 30, 90 or 365 days); a daily job deletes responses past the span, for good, and each run is logged.
- **Rules and edge cases:**
  - 1. Off is the default and the setting names the consequence in one line at choosing time: old responses will be permanently deleted, because retention that surprises its owner is a data-loss bug wearing a privacy hat.
  - 2. Deletion is the real delete of FRS-001's rule: the row goes, file attachments go with it through the same cleanup as any response delete, and no archive copy is kept behind the setting, because retention that keeps a secret copy is a lie.
  - 3. Enabling or shortening the span applies to existing responses too, after a confirm that names how many would go in the first run, because a setting that only cleans the future leaves exactly the backlog the owner meant to clear.
  - 4. The job writes one audit event per form per run with the deleted count (PRM-040), and the form's settings show the last run's count and date, because silent deletion must still be accountable deletion.
  - 5. A response deleted by retention triggers nothing: no automation, no notification, no webhook, because a deletion janitor is not an event stream (the reverse of the rescue rule in 81's family, which does fire, stated so the asymmetry is deliberate).
  - 6. Counts and aggregates already computed (the summary surfaces, FRS-003's family) keep their historical numbers; the deleted rows simply stop being listed, and the summary says retention is on, because recomputing the past makes the numbers lie in a new way.
  - 7. An export (FRS-007, XLS-001) taken before the window closes is the owner's only copy; the settings line says so, and the first-run confirm says it again.
  - 8. The retention clock starts at submission, never at last view or edit, because a timer that resets on reading is no timer.
  - 9. A test enables a 7-day span on a form with old responses and asserts the first-run count, the real deletion and the audit event.
- **Data:** `forms.response_retention_days` nullable integer (`new` column, migration 100); the job is a scheduled task (`new` worker entry).
- **API and events:** the setting rides the form update route; the audit event per run. No respondent-facing surface.
- **UI:** the setting with its warning line; the last-run line in settings.
- **Repo placement:** the job beside the other form maintenance jobs (`new`); the column with the form settings.
- **Dependencies:** FRS-001, FRS-003's family, FRS-007; XLS-001; PRM-040; RRM-001.
- **Acceptance:**
  - [ ] Off by default; enabling names the first-run count; deletion is real and audited.
  - [ ] Nothing fires on retained deletion; aggregates keep their history with the retention note.
- **Test plan:** the first-run test; a no-trigger test; an attachment-cleanup test.
- **Sources:** our design; per-form retention is ordinary practice in survey tooling, adopted as a shape.
- **Baseline:** [ ] verify the form settings shape and the job runner's registration pattern before adding either.
- **Arabic and RTL:** the setting's warning and the last-run line localize; spans render in locale digits.

### RTN-002 The respondent's deletion request outranks the retention clock, and the retention clock never delays it

- **Parent / sub-features:** RTN-001.
- **What it does:** A respondent's deletion request (03's family) is handled on its own path regardless of retention; retention is never cited as a reason to wait.
- **Rules and edge cases:**
  - 1. A pending deletion request on a response the retention job would delete anyway is completed by the job's deletion, and the request closes with the deletion named as how it was fulfilled, because the requester cares that it is gone, not which broom swept it.
  - 2. The retention span is never shorter than the time the owner needs to honor a request, and the setting's help says the owner stays responsible for answering requests inside the window, because a 7-day span is a workflow choice with a duty attached.
- **Data:** none.
- **API and events:** the request closure event names the fulfilling path (`new` field on the existing event).
- **UI:** the help line on the setting.
- **Repo placement:** the closure path beside the request handling (`new` branch).
- **Dependencies:** RTN-001; 03's deletion-request family.
- **Acceptance:**
  - [ ] Requests never wait on retention; a job-fulfilled request closes honestly.
- **Test plan:** a job-fulfillment closure test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the closure message localizes.
