# 14.133 A form that writes flashcards

Header: repo read at branch head `a9dd53ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the learning bridge sketched as FRM-009 in `01-forms-publishing-automations-api.md`: a classroom form whose responses become flashcards for the teacher's deck. The sketch stays where it is and keeps its id; this file states the mechanism in full. Card authoring is `../10-learning-integration/05-card-formats-and-authoring.md` (CRD-001's family); a card's recorded origin is `../10-learning-integration/69-where-a-card-came-from.md`; the response-data minimization stance is `110-what-a-response-records-about-its-respondent.md` (RRM-001); what happens when the form's fields change under the template is `105-editing-a-live-form.md` (LFE-001's family).

- `cards.source` exists in `packages/db/src/schema.ts` (the "where it came from" column), and CRD-001's family owns card validation; this bridge writes through those existing doors and invents no parallel card path.
- FRM-009's one hard rule is kept verbatim: entries land as drafts for review before they join a deck. Nothing in this file weakens it.

### FCD-001 The owner maps form fields to a card template, and every response becomes a draft card

- **Parent / sub-features:** FRM-009's family. Children FCD-001.1 (the mapping), FCD-001.2 (the draft write).
- **What it does:** The owner picks a target deck and maps form fields onto a card's front, back and tags; each submitted response then produces one draft card held for the owner's review, because a classroom of thirty respondents must not be able to write directly into the teacher's study material.
- **Rules and edge cases:**
  - 1. The mapping names one field for the front, one for the back, and any fields whose values become tags; every named field must exist on the form, and the template is validated at save, per CRD-001's content validation.
  - 2. A response writes exactly the mapped fields and nothing else: the respondent's other answers, their identity and their metadata never enter the card, per RRM-001's minimization stance applied to a second surface.
  - 3. The draft card carries `source` set to the form's name, so 69's origin trail answers "where did this card come from" without a second system.
  - 4. A field the template names is retired or retyped on the form, the template is flagged at the mapping with the field named, and new drafts pause until the owner fixes or drops the mapping, per LFE-001's flag-at-the-place discipline; already-drafted cards are untouched.
  - 5. An empty mapped answer produces no card, and the count of skipped-empty responses is visible on the review queue, because silence about skips reads as lost work.
  - 6. The feature follows the deck's own settings for new cards (DKC-004's family); accepted drafts join the intake order like any authored card.
- **Data:** `form_card_templates(id, form_id, deck_id, front_field, back_field, tag_fields JSON, enabled)` (`new`), migration placeholder 125; drafts ride the existing card tables with a draft marker (`new` column), same migration.
- **API and events:** `PUT /api/forms/:id/card-template` (`new`), `GET /api/forms/:id/card-drafts` (`new`). Events `form.card_draft.created`, `form.card_template.flagged`.
- **UI:** the template editor on the form's settings; the draft review queue with accept and reject per card and in bulk.
- **Repo placement:** core `packages/core/src/forms/cards.ts` (`new`), web settings page (`new`), tests (`new`).
- **Dependencies:** CRD-001's family; DKC-001, DKC-004's families; LFE-001's family; RRM-001; 69's origin column.
- **Acceptance:**
  - [ ] A response writes a draft with only the mapped fields and the form's name as source.
  - [ ] A retired template field flags the mapping and pauses new drafts.
  - [ ] An empty mapped answer produces no card and is counted.
- **Test plan:** a mapping validation test; a draft-content test asserting no unmapped data; a retired-field flag test; an empty-skip test; an Arabic-content draft test.
- **Sources:** our design; FRM-009's sketch in `01-forms-publishing-automations-api.md`; `cards.source` read in `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` the template, the draft marker and the queue are new; the card tables and validation they write through are `[x]` in the tree.
- **Arabic and RTL:** A mapped Arabic answer lands on the card exactly as written, direction preserved; the review queue mirrors and the card preview keeps the field's own direction.

### FCD-002 Accepting a draft is the ordinary card path, and rejecting is a stated discard

- **Parent / sub-features:** FCD-001. Children FCD-002.1 (accept), FCD-002.2 (reject).
- **What it does:** Accepting a draft writes it as a normal new card through CRD-001's validation, with the same save-time duplicate warning an authored card gets (58's family); rejecting discards the draft with the queue's counts kept honest, and neither path touches the response it came from.
- **Rules and edge cases:**
  - 1. Accept runs the card through the same validation and the same duplicate warning as manual authoring, because a back door around card quality is a back door.
  - 2. The accepted card keeps the draft's mapped text verbatim; the owner may edit before accepting, and the queue marks edited cards so a later audit of "what the class wrote" is not fooled.
  - 3. Reject discards the draft only; the response stays in the inbox untouched, because the response is the form's record and the card was its byproduct.
  - 4. Bulk accept runs per-card validation still, and failures are reported per card with the queue keeping the rejects, never silently dropped.
  - 5. A draft whose form was deleted keeps its content and its origin label, and accepting it still works, because the deck's material must not depend on the form's lifetime (WDN-001's survivorship stance applied to the bridge).
- **Data:** none beyond FCD-001's tables.
- **API and events:** `POST /api/forms/:id/card-drafts/:draftId/accept` and `/reject` (`new`). Events `form.card_draft.accepted`, `form.card_draft.rejected`.
- **UI:** the review queue's accept, edit-and-accept and reject actions, each with the count shown first.
- **Repo placement:** the same `packages/core/src/forms/cards.ts` (`new`), tests (`new`).
- **Dependencies:** CRD-001's family; 58's duplicate-warning family; WDN-001's survivorship stance.
- **Acceptance:**
  - [ ] Accept validates and warns exactly as manual authoring.
  - [ ] Reject leaves the response untouched.
  - [ ] A deleted form's drafts still accept.
- **Test plan:** a validation-parity test; a reject-preserves-response test; a deleted-form test; a bulk-accept partial-failure test.
- **Sources:** our design; CRD-001's validation path and 58's duplicate warning read in the tree.
- **Baseline:** `[ ]` the queue actions are new; everything they call is `[x]`.
- **Arabic and RTL:** The queue and its counts mirror; edited markers and counts use the reader's locale digits where the platform does.
