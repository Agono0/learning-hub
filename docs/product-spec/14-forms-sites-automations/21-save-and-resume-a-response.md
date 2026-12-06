# 14.21 Save and resume a response

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the long-form case: a respondent who cannot finish in one sitting saves their draft and comes back to it. The response inbox and the submission identity are `03-form-publishing-and-responses.md` (FRS-001 to FRS-009); analytics that see drop-off are `09-form-analytics-and-custom-domains.md` (FAN-002); withdrawing a submitted response is `16-withdrawing-and-correcting-responses.md`.

Read in the tree before writing:

- No response or draft table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FRS-004 owns the one-submission rule for a submitted response; a saved draft is not a submission, and this file states where the line is so the two never blur.
- FAN-002 owns what analytics can and cannot infer about drop-off; a saved draft is not a drop-off, and the counts must say so.

### SAV-001 A respondent can save a draft and get a resume link, on forms that allow it

- **Parent / sub-features:** root of 14.21. Children SAV-002 (the resume link), SAV-003 (the draft's limits).
- **What it does:** On a form whose owner turned it on, a respondent can save their partial answers and receive a link that reopens the form with those answers filled in.
- **Rules and edge cases:**
  - 1. The feature is off by default and the owner turns it on per form; the form then shows the save action on every page, and the publish preview shows it too, so the owner sees what respondents get.
  - 2. Saving stores the draft against a token link, not against an identity: the respondent keeps the link, and whoever holds the link holds the draft, and the save screen says exactly that in one sentence.
  - 3. A draft expires after a stated number of days, and the save screen shows the date; an expired draft is deleted, not kept, and the expiry is counted nowhere as a response.
  - 4. Saving is explicit, never automatic: answers on the page are not kept unless the respondent saves, and the form says so, because silent retention of half-typed answers is the kind of surprise that breaks trust.
  - 5. A draft is invisible to the form owner: the inbox (FRS-002) shows submitted responses only, and the owner cannot list, read or count individual drafts, because a draft is the respondent's private work-in-progress.
  - 6. File uploads in a draft are held with the draft and follow its expiry; they are never visible to the owner before submission.
  - 7. A test saves a draft and asserts the inbox and the owner's views show nothing.
  - 8. A test lets a draft expire and asserts it is deleted and counted nowhere.
  - 9. A test reloads the form without saving and asserts nothing was kept.
- **Data:** `form_drafts(id, form_id, token_hash, answers JSON, created_at, expires_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/forms/:id/drafts` (`new`). Events `form.draft.saved`, `form.draft.expired`.
- **UI:** the save action and the save screen with the link and the date.
- **Repo placement:** core `packages/core/src/forms/drafts.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-001, FRS-002.
- **Acceptance:**
  - [ ] Off by default, on per form, visible in preview.
  - [ ] The draft is bound to a token link with the risk stated.
  - [ ] Expiry is stated, deletion is real, nothing is counted.
  - [ ] No silent retention of unsaved answers.
  - [ ] Drafts are invisible to the owner.
- **Test plan:** an owner-invisibility test; an expiry test; a no-retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` no draft row exists.
- **Arabic and RTL:** The save screen is translated; the link works identically in every direction.

### SAV-002 The resume link reopens the draft, and submitting turns it into a normal response

- **Parent / sub-features:** SAV-001. Children SAV-002.1 (resume), SAV-002.2 (submit).
- **What it does:** Opening the resume link restores the draft's answers into the form; submitting then produces an ordinary response under all the normal rules, and the draft is gone.
- **Rules and edge cases:**
  - 1. The link reopens the form with the saved answers filled and editable; nothing about the resume marks the response differently once submitted.
  - 2. If the form changed since the draft was saved, the resume states what changed: fields that no longer exist are dropped with a note naming them, and new required fields are simply unanswered.
  - 3. If the form closed (FRS-008) after the draft was saved, the resume link shows the form's closed page, and the draft stays until its own expiry; the respondent is told the form is closed, not that their draft vanished.
  - 4. Submitting from a resumed draft is an ordinary submission: FRS-004's one-submission rule applies at submit time, the confirmation is the normal one, and the draft row is deleted in the same transaction.
  - 5. A draft can be saved again after resuming, which issues a new link and retires the old one; the resume screen says the old link stops working.
  - 6. A test resumes a draft and asserts the answers are filled and editable.
  - 7. A test removes a field, resumes, and asserts the dropped-field note names it.
  - 8. A test submits from a resumed draft and asserts an ordinary response exists and the draft row is gone.
  - 9. A test re-saves and asserts the old link stops working.
- **Data:** the draft row (SAV-001).
- **API and events:** `POST /api/forms/draft` (the token travels in the request body, never in a path or query, so it cannot reach an access log or a referrer header), `POST /api/forms/drafts/:token/resave` (`new`). Events `form.draft.resumed`, `form.draft.submitted`.
- **UI:** the resume page with its change notes.
- **Repo placement:** core `packages/core/src/forms/drafts.ts` (`new`), tests (`new`).
- **Dependencies:** SAV-001, FRS-004, FRS-008.
- **Acceptance:**
  - [ ] Resume fills editable answers.
  - [ ] Form changes are stated with dropped fields named.
  - [ ] A closed form shows its closed page and keeps the draft.
  - [ ] Submit is ordinary and deletes the draft atomically.
  - [ ] Re-saving retires the old link.
- **Test plan:** a resume test; a changed-form test; a closed-form test; an atomic submit test; a resave test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resume path exists.
- **Arabic and RTL:** The notes are translated; field names keep their own script.

### SAV-003 A draft never becomes a response, a statistic, or a way around a limit

- **Parent / sub-features:** SAV-001. Children SAV-003.1 (not a statistic), SAV-003.2 (not a loophole).
- **What it does:** Drafts are excluded from every count the owner sees, and they inherit every limit a submission would face, so a draft is never a quiet second class of response.
- **Rules and edge cases:**
  - 1. Drafts are excluded from the response count, the completion analytics (FAN-001) and every chart; the analytics entry that covers drop-off (FAN-002) states that a saved draft is not counted as a drop-off either.
  - 2. A form with a response cap (FRS-008) does not reserve places for drafts; the cap is checked at submit time, and a resumed draft that submits into a full form gets the closed treatment with its draft kept.
  - 3. Spam and abuse rules (FRS-005) apply at submit time as usual; saving a draft is rate-limited per stated bounds so the draft store cannot be flooded either.
  - 4. A draft does not bypass validation: required fields are checked only at submit, but a draft can be saved with anything filled or empty, and the save screen says unfinished fields will still be required at submit.
  - 5. The owner sees only an aggregate on the form's settings row: the number of live drafts, with no way to open any of them, so the feature's privacy rule is visible rather than implicit.
  - 6. A test saves drafts and asserts every owner-facing count is unchanged except the aggregate.
  - 7. A test submits a resumed draft into a capped form and asserts the closed treatment with the draft kept.
  - 8. A test hammers the save route and asserts the stated rate limit holds.
- **Data:** the draft row (SAV-001); the aggregate is a count over it.
- **API and events:** part of SAV-001. No new events.
- **UI:** the aggregate line on the form's settings row.
- **Repo placement:** core `packages/core/src/forms/drafts.ts` (`new`), tests (`new`).
- **Dependencies:** SAV-001, FAN-001, FAN-002, FRS-005, FRS-008.
- **Acceptance:**
  - [ ] Drafts are excluded from every count except the stated aggregate.
  - [ ] The cap is checked at submit; the draft survives a full form.
  - [ ] Save is rate-limited with stated bounds.
  - [ ] Validation waits for submit and the screen says so.
  - [ ] The aggregate shows count only, never contents.
- **Test plan:** a counts test; a cap test; a rate-limit test; an aggregate test.
- **Sources:** our design.
- **Baseline:** `[ ]` no draft handling exists.
- **Arabic and RTL:** The aggregate line is translated.
