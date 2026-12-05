# 14.46 A live results page for a form

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns an optional public page where a form's aggregate results update as responses arrive. The form's publishing states are `03-form-publishing-and-responses.md` (FRS-001's family); what a submitter can see is FRS-009; the unique code that must never appear publicly is 24's file; analytics honesty is FAN-002's discipline.

Read in the tree before writing:

- FRS-009 owns what a submitter can and cannot see; a live results page is a new kind of published surface and must obey its boundaries plus its own.
- A published results page never lists per-response codes (24's file states this boundary); this file's aggregation rules make that boundary structural, not a filter.
- The page is published like any site page (SIT-001's family) and gets a site address under SDO-001's family when the form is attached to a site.

### LRP-001 A form can publish a live aggregate page, and only aggregates ever reach it

- **Parent / sub-features:** root of 14.46. Children LRP-002 (what an aggregate may show), LRP-003 (who can open the page and when it stops).
- **What it does:** The owner can publish a results page for a form; the page shows counts and distributions per question, updating as responses arrive, and it is structurally unable to show a single response.
- **Rules and edge cases:**
  - 1. The page is built from aggregates computed over the response set, never from response rows: the rendering path receives counts, not records, so a template bug cannot leak a person (contrast FRS-002's inbox, which is owner-only).
  - 2. Free-text questions never appear on the results page, because one quoted sentence can identify its writer, and no setting can enable them, per FRS-009's spirit.
  - 3. A question with fewer than a stated minimum of responses shows "not enough responses yet" instead of its distribution, because a distribution of two is a list of people wearing a chart.
  - 4. The page states when it was last updated and how many responses it covers, per FAN-002's honesty about what the numbers cannot know.
  - 5. A response that is withdrawn or corrected (16's file) leaves the aggregates on the same rules the inbox uses, so the page and the owner's own numbers never disagree.
  - 6. A test publishes results and asserts only aggregates render, with the free-text questions absent.
  - 7. A test drives a question below the minimum and asserts the honest placeholder.
  - 8. A test withdraws a response and asserts the aggregate moves.
- **Data:** no new tables; aggregates are computed from the response tables (FRS-002's family) at request time or on a stated short cache.
- **API and events:** part of the public-serving routes. No new events; the page reads state.
- **UI:** a publish action on the form's sharing screen, with the page's address.
- **Repo placement:** core `packages/core/src/forms/live-results.ts` (`new`), server route (`new`), tests (`new`).
- **Dependencies:** FRS-001, FRS-002, FRS-009, FAN-002.
- **Acceptance:**
  - [ ] Aggregates only; the renderer never sees rows.
  - [ ] Free text is never shown.
  - [ ] Small counts are hidden honestly.
  - [ ] The page states its update time and coverage.
- **Test plan:** an aggregate-only test; a minimum test; a withdrawal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no live results page exists; 24's file names the boundary this page must keep.
- **Arabic and RTL:** The page is translated; charts keep their labels' direction.

### LRP-002 What an aggregate may show, and the questions it must refuse

- **Parent / sub-features:** LRP-001. Children LRP-002.1 (the allowed shapes), LRP-002.2 (the stated limits).
- **What it does:** Choice and scale questions show their distributions; scored forms (33's file) show the score distribution without names; everything else is refused with a stated reason.
- **Rules and edge cases:**
  - 1. Allowed shapes: counts per option for choice questions, and a stated distribution for scale and score questions; the shapes are a closed set, because each new shape is a new way to say too much.
  - 2. A scored form's results page shows the score distribution and the count, never a ranking with identifiers, because a public leaderboard is a social feature, not a form result, and it is out of scope here.
  - 3. A question whose answers are arbitrary text, upload fields (43's file) or the response's own code (24's file) are refused at publish time with the reason shown, so the owner learns the boundary before the audience does.
  - 4. The page carries the form's own title and the owner's stated name for it, and nothing about the respondents, per FAN-001's count-things discipline.
  - 5. A test publishes each field kind and asserts the refusals carry their reasons.
  - 6. A test publishes a scored form and asserts the distribution without identifiers.
- **Data:** none beyond LRP-001.
- **API and events:** the publish path validates the question set and returns the refusals. No new events.
- **UI:** the publish dialog lists which questions will show and which are refused, with reasons.
- **Repo placement:** core `packages/core/src/forms/live-results.ts` (`new`), tests (`new`).
- **Dependencies:** LRP-001, FUL-001, FAN-001.
- **Acceptance:**
  - [ ] A closed set of aggregate shapes.
  - [ ] Scores as distributions, never rankings.
  - [ ] Refusals are shown at publish time with reasons.
- **Test plan:** a per-kind test; a scored test.
- **Sources:** our design.
- **Baseline:** `[ ]` no aggregate shapes exist.
- **Arabic and RTL:** The refusal reasons are translated.

### LRP-003 The page's audience is the owner's choice, and closing the form states what happens to it

- **Parent / sub-features:** LRP-001. Children LRP-003.1 (the audience), LRP-003.2 (the end states).
- **What it does:** The results page can be open to anyone with the address, shown to submitters after they finish, or limited to a grant (LNK-001's family); closing the form (FRS-008) asks what the page should do.
- **Rules and edge cases:**
  - 1. The audience choices are: anyone with the address, submitters only (linked from the confirmation page, 26's file), or behind a grant, stated at publish, because "public" is a decision the owner makes once, in words.
  - 2. The address is unguessable when the audience is "anyone with the address," following the link-grant discipline of LNK-001.
  - 3. When the form closes by switch, date or count (FRS-008), the owner chooses: freeze the page at the final aggregates, or take it down with the same stated answer a site uses for a removed page, and the choice is recorded.
  - 4. A frozen page says it is final and when the form closed, because a number that keeps a live look after the data stopped moving is a small lie.
  - 5. Unpublishing the form (FRS-001's states) takes the page down with it; the page cannot outlive the form's own public presence.
  - 6. A test closes a form each way and asserts the recorded choice happens.
  - 7. A test unpublishes and asserts the page answers with the taken-down state.
- **Data:** `forms.results_audience, forms.results_on_close` (`new` columns), migration number placeholder.
- **API and events:** the form-sharing write path. Events `form.results.published`, `form.results.ended`.
- **UI:** the audience choice at publish; the close dialog's results question.
- **Repo placement:** core `packages/core/src/forms/live-results.ts` (`new`), tests (`new`).
- **Dependencies:** LRP-001, FRS-008, LNK-001.
- **Acceptance:**
  - [ ] Three stated audiences, chosen at publish.
  - [ ] Closing asks and records what the page does.
  - [ ] A frozen page says it is final.
  - [ ] The page never outlives the form's public presence.
- **Test plan:** a close test; an unpublish test.
- **Sources:** our design.
- **Baseline:** `[ ]` no audience or end states exist.
- **Arabic and RTL:** The end-state messages are translated.
