# 14.93 A welcome screen before the first question

Header: repo read at branch head `94339805` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the optional first screen a respondent sees before question one: what it can hold, when it is skipped, and how it counts in progress. The form's pages are `02-creating-a-form-from-an-existing-doc.md` (BLD family) and publishing is `03-form-publishing-and-responses.md` (FRS-004).

Read in the tree before writing:

- `apps/forms-renderer/` for the renderer states
- `packages/db/migrations/` for the migration placeholder

### WSC-001 A form can open with a welcome screen instead of question one

- **Parent / sub-features:** FRS-004. Children WSC-001.1 (content), WSC-001.2 (skipping).
- **What it does:** An owner can put one screen in front of the questions with a title, a body, and a start button, so respondents know what they are starting and how long it takes.
- **Rules and edge cases:**
  - 1. The screen holds a title, a body, an optional image, and a button label, nothing more; it is not a page builder and blocks do not go there.
  - 2. A form with one question and no welcome content skips the screen by default, because a screen that says one question is one click of friction.
  - 3. The screen shows the estimated time when the form has one (DUR-001), because a welcome screen that hides the commitment wastes the trust it was built to earn.
  - 4. The welcome screen is not a question: it has no response row, it cannot be required, and logic cannot jump to it.
  - 5. Resuming a saved response skips the welcome screen and lands on the unanswered question, because the respondent already agreed to start.
  - 6. The start button is the only action; there is no close or decline, because the decline is closing the tab and a button would pretend otherwise.
  - 7. The screen inherits the form's theme (FBR-001), and per-screen restyling is out of scope.
  - 8. In an embed the welcome screen renders inside the embed frame with the embed's height behavior (EMB-001), never as an overlay over the host page.
  - 9. A form opened with a prefilled link still shows the welcome screen, because the respondent, not the sender, decides to start.
  - 10. The preview shows the welcome screen as the first state, and the preview's device toggle applies to it like any question.
- **Data:** `forms.settings jsonb` gains `welcome` (`new` key): title, body, image id, button label, enabled; no table, no migration beyond the settings shape note here.
- **API and events:** none new; the settings are part of the form payload (FFM-001).
- **UI:** a Welcome screen block at the top of the page list, marked so it cannot be confused with a question; on the respondent side, a centered screen with the start button.
- **Repo placement:** renderer state in `apps/forms-renderer/` (`new` file); owner toggle in the editor.
- **Dependencies:** FBR-001 for the theme; DUR-001 for the estimate; EMB-001 for the embed case.
- **Acceptance:**
  - [ ] The welcome screen can hold title, body, image and button label only.
  - [ ] It is skipped for a resumed response and never blocks logic.
  - [ ] It is not a question in any response or progress count.
- **Test plan:** a content-limit test; a resume-skip test; a render test in the embed frame.
- **Sources:** our design; the screen inherits existing form surfaces.
- **Baseline:** [ ] verify the settings shape fits the existing `settings jsonb` convention without a migration.
- **Arabic and RTL:** the screen centers its content and mirrors the image position; the estimate uses Arabic-Indic digits per locale.

### WSC-002 The welcome screen is counted in progress and analytics as a view, not a response

- **Parent / sub-features:** WSC-001.
- **What it does:** Reaching the welcome screen records a view; pressing start records a start; neither is a response, so funnel numbers stay honest about who began.
- **Rules and edge cases:**
  - 1. A view is recorded on render, a start on the button, and a form with no welcome screen records view and start together on first render, so comparisons across forms are not skewed by the screen's presence.
  - 2. A refresh records another view, not another start, because the start is the button.
  - 3. The funnel report labels the step "started", not "answered", so owners do not read a start as engagement with the questions.
  - 4. Spam filtering (SPM-001) applies to starts the same as responses, so a scripted start does not inflate the funnel.
  - 5. A respondent who closes on the welcome screen counts as a view with no start, and the report shows that drop plainly rather than hiding it in abandonment.
- **Data:** two event kinds on the response event stream (`new` kinds), no new table.
- **API and events:** the view and start events fire on the forms event stream; nothing else.
- **UI:** the funnel shows views, starts, responses, in that order.
- **Repo placement:** event recording next to the response event code (`new` file under the analytics module).
- **Dependencies:** SPM-001 for spam; the analytics surface of 20.
- **Acceptance:**
  - [ ] View and start are distinct events with the stated refresh behavior.
  - [ ] The funnel labels and orders the steps as stated.
- **Test plan:** an event-order test; a refresh test; a funnel-label test.
- **Sources:** our design; event stream per FRS-001's family.
- **Baseline:** [ ] verify the response event stream accepts new event kinds without a schema migration.
- **Arabic and RTL:** the funnel chart mirrors and its step labels are full Arabic words.
