# 08.31 Ambient focus: handing a session to the planner and journal

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/app/planner/page.tsx` and `apps/web/app/journal/page.tsx`. Everything below is our design unless a Sources line says otherwise.

### AMB-3100 One handoff, one record

- **Parent / sub-features:** child of AMB-900, children AMB-3100.1 (single), AMB-3100.2 (fields), AMB-3100.3 (limits)
- **What it does:** Writes a finished session into one record that the planner and the journal both read, so the same hour is not counted twice or described two ways.
- **Rules and edge cases:**
  - 1. A finished session produces exactly one record, with start, end, work time, break time, away time and subject when known.
  - 2. The planner reads the record for its block outcome and the journal reads the same record for its entry; neither writes its own copy.
  - 3. A record is immutable after it is written, except for a note or reflection attached later (AMB-2602).
  - 4. A discarded session produces no record (AMB-2706).
  - 5. A restored session writes one record marked as restored, not two (AMB-2900 rule 7).
  - 6. The record carries no interruption type, no app names and no note text (AMB-2905, AMB-2606).
  - 7. A test asserts the planner and journal views read the same record id for one session.
- **Data:** session record.
- **API and events:** session finished event.
- **UI:** the record appears in both views.
- **Repo placement:** session records, planner, journal.
- **Dependencies:** AMB-900, AMB-1800.
- **Acceptance:**
  - [ ] One record per finished session.
  - [ ] Both views read it, neither copies it.
  - [ ] Immutable apart from notes.
  - [ ] No duplicate on restore.
- **Test plan:** integration (finish a session and check both views), unit (single record test).
- **Sources:** our design.
- **Baseline:** `[~]` `focus`, `planner` and `journal` pages exist; a shared session record is not confirmed.
- **Arabic and RTL:** Record labels translated; the subject keeps its own direction.

### AMB-3101 Updating the planner block from a session

- **Parent / sub-features:** child of AMB-3100, children AMB-3101.1 (outcome), AMB-3101.2 (partial), AMB-3101.3 (limits)
- **What it does:** Tells the planner what actually happened to a planned block, without rewriting the plan the user made.
- **Rules and edge cases:**
  - 1. A block gets one outcome: done, partly done, or not done, derived from the session length against the planned length (AMB-2702 rule 3).
  - 2. The block keeps its planned length and shows the actual time beside it, so the plan is not silently edited.
  - 3. A partly done block shows both numbers and no warning colour, because a short session is not a failure.
  - 4. Two sessions against one block add their times and set the outcome from the total.
  - 5. A session with no planned block creates no planner entry; the planner is not filled in afterwards.
  - 6. A block deleted before the session ends keeps no outcome, and the session record keeps the subject as text.
  - 7. Outcomes are never rolled into a daily score or a completion percentage on the planner.
- **Data:** block outcome, actual time.
- **API and events:** block outcome update.
- **UI:** actual time beside the planned length on the block.
- **Repo placement:** planner, session records.
- **Dependencies:** AMB-3100, AMB-1800.
- **Acceptance:**
  - [ ] Three outcomes from the length rule.
  - [ ] Planned length untouched.
  - [ ] Multiple sessions add up.
  - [ ] No daily score.
- **Test plan:** integration (two sessions on one block), unit (outcome derivation).
- **Sources:** our design.
- **Baseline:** `[ ]` no outcome field.
- **Arabic and RTL:** Outcome labels translated; times use locale digits.

### AMB-3102 The journal entry a session leaves

- **Parent / sub-features:** child of AMB-3100, children AMB-3102.1 (draft), AMB-3102.2 (control), AMB-3102.3 (limits)
- **What it does:** Offers a journal entry built from the session record, which the user edits or ignores, rather than writing into the journal on their behalf.
- **Rules and edge cases:**
  - 1. A session with a note or reflection offers a journal entry draft, and a session without either offers nothing.
  - 2. The draft contains the subject, the times and the user's own note text, with no generated prose and no summary written by the app.
  - 3. The draft is only saved when the user saves it; ignoring it leaves the journal untouched.
  - 4. The journal entry keeps a link to the session record so the two can be read together.
  - 5. A user who turns journal drafts off never sees the offer, and the setting is remembered.
  - 6. Editing the journal entry never changes the session record, and editing the record never changes the journal entry.
  - 7. The draft is never shared, published or sent anywhere by the app.
- **Data:** journal entry with a session reference.
- **API and events:** none.
- **UI:** a draft offer on the session end screen.
- **Repo placement:** session end screen, journal.
- **Dependencies:** AMB-3100, AMB-2601.
- **Acceptance:**
  - [ ] Draft only when there is a note or reflection.
  - [ ] No generated prose.
  - [ ] Saved only on user action.
  - [ ] Journal and record independent after saving.
- **Test plan:** integration (save and ignore a draft), unit (no draft without a note).
- **Sources:** our design.
- **Baseline:** `[~]` `journal/page.tsx` stores entries; session linked drafts are not confirmed.
- **Arabic and RTL:** Draft labels translated; user text follows its own direction.

### AMB-3103 Sessions the planner never sees

- **Parent / sub-features:** child of AMB-3100, children AMB-3103.1 (excluded), AMB-3103.2 (visibility), AMB-3103.3 (limits)
- **What it does:** Keeps private sessions out of the planner and journal views when the user says so, without losing the record itself.
- **Rules and edge cases:**
  - 1. A session can be marked private at start or at end, and private sessions never appear in the planner or journal views.
  - 2. A private session still exists in the session records the user can open, marked private.
  - 3. Private sessions are excluded from any aggregate the app shows, and the exclusion is stated once in the records view.
  - 4. A private session never updates a planner block outcome, and the block stays as it was.
  - 5. Marking a session private after it wrote a block outcome reverses the outcome, and the reversal is recorded in the block's own history.
  - 6. Privacy is per session and never a mode, so a user does not accidentally make everything private.
  - 7. Nothing about a private session is sent to a room or to any other person.
- **Data:** private flag per session.
- **API and events:** none.
- **UI:** a private toggle on the start screen and the end screen.
- **Repo placement:** session records, planner, journal.
- **Dependencies:** AMB-3100, AMB-3101.
- **Acceptance:**
  - [ ] Private sessions hidden from both views.
  - [ ] Record still available to the user.
  - [ ] Excluded from aggregates with a stated exclusion.
  - [ ] Block outcome reversed and recorded.
- **Test plan:** integration (mark private and check both views), unit (outcome reversal).
- **Sources:** our design.
- **Baseline:** `[ ]` no private flag.
- **Arabic and RTL:** Toggle labels translated; the exclusion note is translated.

### AMB-3104 Reading a week of sessions

- **Parent / sub-features:** child of AMB-3100, children AMB-3104.1 (view), AMB-3104.2 (neutrality), AMB-3104.3 (limits)
- **What it does:** Shows a week of sessions as time spent, per subject, with no score, streak or judgement attached.
- **Rules and edge cases:**
  - 1. The view shows total session time, break time and away time for the last 7 days, and time per subject when subjects exist.
  - 2. Every number is a duration; there is no percentage, grade, streak or comparison with a previous week.
  - 3. A day with no session shows zero time rather than a gap or a warning.
  - 4. Private sessions are excluded and the view says so (AMB-3103 rule 3).
  - 5. The view is computed from session records only, never from notes or reflections.
  - 6. A week with fewer than three sessions shows the numbers without any interpretation line.
  - 7. The view can be exported as a plain table with the same numbers and no colour coding.
- **Data:** session durations per day and subject.
- **API and events:** none.
- **UI:** a week view with durations.
- **Repo placement:** session records view.
- **Dependencies:** AMB-3100, AMB-3103.
- **Acceptance:**
  - [ ] Durations only.
  - [ ] No percentage, streak or comparison.
  - [ ] Private sessions excluded and stated.
  - [ ] Plain table export.
- **Test plan:** unit (aggregation), UI (empty week), export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no week view.
- **Arabic and RTL:** The view mirrors; durations and dates use locale formats.

### AMB-3105 When the record and the plan disagree

- **Parent / sub-features:** child of AMB-3100, children AMB-3105.1 (detection), AMB-3105.2 (resolution), AMB-3105.3 (limits)
- **What it does:** Surfaces the case where a block's outcome does not match its session record, and lets the user settle it rather than the app picking a winner.
- **Rules and edge cases:**
  - 1. A disagreement is detected when a block's stored outcome differs from the outcome its records imply, for example after a record was edited or a block was moved.
  - 2. The block shows a small marker with both values, and the planner view lists disagreements in one place.
  - 3. The user settles it by choosing the record value or the block value, and the choice is recorded in the block's history.
  - 4. No automatic resolution happens, and nothing is resolved silently at load.
  - 5. A disagreement older than 30 days with no choice keeps the record value and stops being listed, with the reason stated.
  - 6. Settling a disagreement never edits a session record.
  - 7. The marker is visible only to people who can edit the plan.
- **Data:** stored outcome, implied outcome, resolution record.
- **API and events:** none.
- **UI:** a marker on the block and a list of disagreements.
- **Repo placement:** planner, session records.
- **Dependencies:** AMB-3101.
- **Acceptance:**
  - [ ] Both values shown.
  - [ ] User settles, never automatic.
  - [ ] 30 day default to the record value.
  - [ ] Records never edited by settling.
- **Test plan:** integration (edit a record and check the marker), unit (30 day rule).
- **Sources:** our design.
- **Baseline:** `[ ]` no disagreement handling.
- **Arabic and RTL:** Marker text translated; values use locale digits.

### AMB-3106 What the handoff never does

- **Parent / sub-features:** child of AMB-3100, children AMB-3106.1 (no writing), AMB-3106.2 (no inference), AMB-3106.3 (review)
- **What it does:** States the limits of the handoff: the app moves the user's own facts between views and never writes the user's words or guesses what a session meant.
- **Rules and edge cases:**
  - 1. The app never writes journal prose, a summary, a title or a reflection for the user.
  - 2. The app never infers what a session was about from the time of day, the scene, the soundscape or the notes.
  - 3. The app never creates a planner block from a session.
  - 4. The app never marks a block done without a session record that supports it.
  - 5. The handoff carries only times, subject as the user set it, and the user's own note text.
  - 6. Wording about the handoff is checked by the same prohibited terms test used for the other statements in this folder.
  - 7. A test asserts no generated text field exists in the journal draft path.
- **Data:** none.
- **API and events:** none.
- **UI:** one line in the session records view explaining what is carried across.
- **Repo placement:** session records, strings file.
- **Dependencies:** AMB-3100, AMB-3102.
- **Acceptance:**
  - [ ] No generated text anywhere.
  - [ ] No subject inference.
  - [ ] No blocks created from sessions.
  - [ ] Draft path has no generated field.
- **Test plan:** unit (draft path schema test), review (no inference code path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits; no generated text appears in any language.
