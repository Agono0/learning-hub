# 08.91 Ambient focus: the record view with nothing in it

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the record view and the local store. Everything below is our design unless a Sources line says otherwise. The record view is AMB-900s and notes are AMB-7600s; this covers a user who has not finished a session yet.

### AMB-8900 The record view with no records

- **Parent / sub-features:** child of AMB-902, children AMB-8900.1 (state), AMB-8900.2 (actions), AMB-8900.3 (limits)
- **What it does:** Says there is nothing yet without pushing a user to make something.
- **Rules and edge cases:**
  - 1. The record view with no records states that no session has finished yet, in one line.
  - 2. It offers one action: start a session.
  - 3. The view shows no empty chart, no empty list frame and no placeholder rows.
  - 4. The app never fills the view with sample records.
  - 5. A test asserts the line.
  - 6. A test asserts one action.
  - 7. A test asserts no sample records.
- **Data:** record count.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** record view.
- **Dependencies:** AMB-902
- **Acceptance:**
  - [ ] Line shown.
  - [ ] One action.
  - [ ] No empty frame.
  - [ ] No sample records.
- **Test plan:** unit (empty), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` empty state unstated.
- **Arabic and RTL:** The line is translated.

### AMB-8901 The record view with one record

- **Parent / sub-features:** child of AMB-8900, children AMB-8901.1 (row), AMB-8901.2 (no totals), AMB-8901.3 (limits)
- **What it does:** Keeps one record from producing a summary that says nothing useful.
- **Rules and edge cases:**
  - 1. One record shows as one row with its length, its scene and its time.
  - 2. The view shows no total, no average and no streak with one record.
  - 3. The row is not padded to look like a list.
  - 4. The app never states that a user is just getting started.
  - 5. A test asserts one row.
  - 6. A test asserts no total or average.
  - 7. A test asserts no encouragement string.
- **Data:** session record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** record view.
- **Dependencies:** AMB-8900
- **Acceptance:**
  - [ ] One row.
  - [ ] No totals.
  - [ ] No padding.
  - [ ] No encouragement.
- **Test plan:** unit (one record), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` one record rule unstated.
- **Arabic and RTL:** The row is translated.

### AMB-8902 The record view after deleting everything

- **Parent / sub-features:** child of AMB-8900, children AMB-8902.1 (state), AMB-8902.2 (notes), AMB-8902.3 (limits)
- **What it does:** Returns to the empty state rather than to a broken page.
- **Rules and edge cases:**
  - 1. After deleting every record and note the view returns to the empty state (AMB-7001).
  - 2. The view states nothing about the deletion afterwards and keeps no message.
  - 3. The app never shows a record that was deleted.
  - 4. The app never restores a deleted record to fill the view.
  - 5. A test asserts the empty state returns.
  - 6. A test asserts no message remains.
  - 7. A test asserts no deleted record appears.
- **Data:** record count.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** record view.
- **Dependencies:** AMB-8900, AMB-7001
- **Acceptance:**
  - [ ] Empty state returns.
  - [ ] No message.
  - [ ] Nothing deleted shown.
  - [ ] No restore.
- **Test plan:** integration (delete all), unit (state).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a full delete.
- **Arabic and RTL:** Not applicable.

### AMB-8903 The record view and the notes list

- **Parent / sub-features:** child of AMB-8900, children AMB-8903.1 (link), AMB-8903.2 (empty), AMB-8903.3 (limits)
- **What it does:** Keeps the two views agreeing about what exists.
- **Rules and edge cases:**
  - 1. The record view links to the notes list only when at least one note exists.
  - 2. Where records exist and no notes do, the link is absent and the view states nothing about notes.
  - 3. The notes list with no notes states that no note has been written yet, in one line (AMB-8000).
  - 4. The app never shows a note link that leads to an empty list.
  - 5. A test asserts the link appears with a note.
  - 6. A test asserts it is absent without one.
  - 7. A test asserts the notes empty line.
- **Data:** notes, records.
- **API and events:** none.
- **UI:** the record view and notes list.
- **Repo placement:** record view.
- **Dependencies:** AMB-8900, AMB-8000
- **Acceptance:**
  - [ ] Link only with a note.
  - [ ] Absent otherwise.
  - [ ] Notes empty line.
  - [ ] No dead link.
- **Test plan:** unit (link), integration (views).
- **Sources:** our design.
- **Baseline:** `[ ]` no link rule.
- **Arabic and RTL:** The line is translated.

### AMB-8904 What the empty view does not do

- **Parent / sub-features:** child of AMB-8900, children AMB-8904.1 (no prompt), AMB-8904.2 (wording), AMB-8904.3 (limits)
- **What it does:** Keeps an empty view from becoming a nudge to work.
- **Rules and edge cases:**
  - 1. The empty view never asks a user to start a session, never sets a target and never mentions a habit.
  - 2. No copy calls the view a journey, a progress page or a dashboard.
  - 3. The app never sends a notice because the view is empty.
  - 4. The help states that records appear after a session ends, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no prompt path exists.
  - 7. A test asserts no notice on an empty view.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8900
- **Acceptance:**
  - [ ] No prompts.
  - [ ] No journey wording.
  - [ ] No notices.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
