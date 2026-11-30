# 14.127 A time-limited form

Header: repo read at branch head `91905dbb` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the countdown: a form, usually a quiz, that must be finished inside a stated window. The accessibility floor is FFM-008's rule 9 (`02-form-builder-and-fields.md`: stated up front, extendable); scoring is QZK-001's family; the start seam with an identified respondent is ORP-001's family (`118-one-response-per-respondent.md`).

Read in the tree before writing:

- FFM-008's rule 9 (the up-front statement and the extension)

### TMF-001 The owner sets a window; the clock starts on the respondent's first answer, and expiry submits what exists

- **Parent / sub-features:** QZK-001's family.
- **What it does:** A form can carry a stated time window per respondent; the limit and its start rule are disclosed before the respondent begins, the remaining time is visible throughout, and at expiry the form submits itself with the answers present.
- **Rules and edge cases:**
  - 1. The pre-start disclosure names the minutes, what happens at zero (the current answers are submitted) and that the clock cannot be paused, because a timer discovered mid-form is an ambush, and FFM-008's rule 9 sets the floor this file builds on.
  - 2. The clock starts when the respondent first interacts, not when the page loads, because a slow connection should never spend a respondent's minutes; the start is recorded server-side, so a refreshed page or a closed tab does not buy time.
  - 3. The countdown display updates without network and never distracts: no ticking animation, no color alarm until the final stated stretch (proposal: one minute), because a timer that induces panic degrades the answers it is measuring.
  - 4. At expiry the submit is the ordinary pipeline's submit (03's family) marked `submittedBy: timeout`, because a timed-out response is a response, and the owner's inbox must be able to tell it apart from a deliberate one.
  - 5. The extension (FFM-008 rule 9) is per respondent where the form identifies them (ORP-001) and per attempt otherwise, granted by the owner, recorded, because extended time is an accommodation, and accommodations leave a record or they become accusations.
  - 6. A timed form never offers save-and-resume (02's family): the draft token is refused at build time with the reason, because a resumable timed form is a contradiction.
  - 7. A test covers the first-interaction start, the no-resume refusal, the expiry submit marked as timeout and the recorded extension.
- **Data:** `forms` gains `timeLimitMinutes`; responses gain `startedAt`, `submittedBy` (`person`, `timeout`), `extensionMinutes?`, in a new migration `0119_timed_forms`.
- **API and events:** the start marks the attempt server-side; event `response.timeout.submitted`.
- **UI:** the pre-start disclosure, the quiet countdown, the post-submit note that the clock stopped it.
- **Repo placement:** the timer state in the public form render (`apps/web`, `new`), the expiry submit beside 03's pipeline (`edit`), the migration with the others.
- **Dependencies:** QZK-001's family; FFM-008 rule 9; ORP-001's family; 03's family.
- **Acceptance:**
  - [ ] The disclosure precedes the start; the clock starts on interaction; expiry submits marked; extensions are recorded.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** `[~]` FFM-008 rule 9 states the floor; no mechanism exists.
- **Arabic and RTL:** the countdown uses the respondent's digits; the disclosure mirrors.

### TMF-002 A timed form says so before anyone shares it as untimed

- **Parent / sub-features:** TMF-001.
- **What it does:** The form's settings, its share sheet and its embed snippet all name the time limit, because a teacher embedding a twenty-minute quiz as "a quick survey" misinforms every respondent through no fault of their own.
- **Rules and edge cases:**
  - 1. The share sheet (FRS-001's family) carries the limit in the same line as the link, and the embed snippet's preview states it, because the promise about time travels with the invitation or it does not travel at all.
  - 2. Changing the limit on a live form follows LFE-001's discipline: attempts already started keep the limit they started under, and the change applies to new attempts, because moving a finish line mid-race is not a rule change, it is a foul.
  - 3. A test covers the share-sheet line and the mid-attempt immunity.
- **Data:** none new; the attempt's `timeLimitMinutes` is copied at start (part of `0119_timed_forms`).
- **API and events:** none.
- **UI:** the share-sheet and snippet lines.
- **Repo placement:** with TMF-001.
- **Dependencies:** TMF-001; FRS-001's family; LFE-001.
- **Acceptance:**
  - [ ] The limit travels with the invitation; a started attempt keeps its clock.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the lines localize.
