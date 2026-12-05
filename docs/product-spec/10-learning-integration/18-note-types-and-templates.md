# 10.18 Note types and card templates

**Status:** reachable - `packages/core/src/cards.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `06d9d219` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the layer between a deck and a card: the field set a card is written against and the template that turns those fields into a question and an answer. Card formats are `05-card-formats-and-authoring.md` (CRD-001 to CRD-010); the importer's per-type supported set is IMP-006 and depends on what this file defines.

Read in the tree before writing:

- `packages/db/src/schema.ts` has a `cards` table with `sourceKey` (unique, indexed by `cards_source_key_idx`) and no note or note-type table. There is no `noteType` column anywhere in the schema.
- That matters: in the Anki model a note holds the fields and one or more cards are generated from it, and IMP-001, IMP-006 and IMP-012 all assume something like that. Here a card is the only row, so a "note" has to be defined as the set of cards that share a `sourceKey`.
- `packages/core/src/cards.ts` holds the card model, and `packages/core/src/html-scan.ts` scans card HTML, which is how a template's rendered output is checked.
- `packages/core/src/practice/schema.ts` is a separate contract for exercises and is not a card template; the two must not be conflated.

### NTP-001 A note type is a field set plus a template, and our note is the set of cards sharing a source key

- **Parent / sub-features:** root of 10.18. Children NTP-002 (template), NTP-003 (change).
- **What it does:** A note type declares its fields and one or more templates, and because the schema stores cards rather than notes, a note is defined as the cards that share one `sourceKey`.
- **Rules and edge cases:**
  - 1. A note type is `{ name, fields[], templates[] }`, stored as data, and a card references its note type and its note's source key.
  - 2. A note is the set of cards with the same `sourceKey` in the same deck, which the unique index already allows per card, and this definition is stated wherever the UI says "note".
  - 3. A template produces one card, so a note type with two templates produces two cards per note, and the pair shares a `sourceKey`.
  - 4. A card with no `sourceKey` is its own note, which is the existing single-card case and stays valid.
  - 5. The field set is ordered and the order is what a template and the editor use; reordering fields does not renumber existing cards.
  - 6. A field can be marked as required for a note type, and a note missing it is refused at authoring, not at review.
  - 7. A field holds Markdown with KaTeX, matching the practice contract's prompt rule (PRX-001 rule 4), so a formula renders the same in a card and an exercise.
  - 8. A note type is workspace-scoped, and a shared or imported deck brings its own types rather than mapping into the receiver's (NTP-004).
  - 9. A test creates a two-template note type, writes one note, and asserts two cards with one shared source key.
  - 10. A test asserts a card without a source key is still a valid single-card note.
- **Data:** `note_types(id, workspace_id, name, fields JSON, required JSON)` (`new`), `card_templates(id, note_type_id, name, front, back, position)` (`new`), migration number placeholder.
- **API and events:** `GET/POST /api/note-types` (`new`). Events `note-type.created`.
- **UI:** the note-type editor with fields and templates.
- **Repo placement:** core `packages/core/src/cards/note-types.ts` (`new`), tests (`new`).
- **Dependencies:** CRD-001, IMP-006, NTP-002.
- **Acceptance:**
  - [ ] A note type is a stored field set plus templates.
  - [ ] A note is defined as the cards sharing a `sourceKey`, and the UI says so.
  - [ ] Two templates produce two cards sharing one key.
  - [ ] A card without a key is its own note.
  - [ ] A required field is refused at authoring, not at review.
- **Test plan:** a two-template note test; a no-key test; a required-field test; a field-reorder test.
- **Sources:** our design; the `cards.sourceKey` column and its unique index are read in `schema.ts`, and the absence of a note table is why rule 2 exists.
- **Baseline:** `[~]` `cards` with `sourceKey` exists; no note type or template does.
- **Arabic and RTL:** Field values keep their direction; the template editor mirrors and a mixed-direction field renders per its own marks.

### NTP-002 A template is field references and conditionals, nothing executable

- **Parent / sub-features:** NTP-001. Children NTP-002.1 (references), NTP-002.2 (conditionals).
- **What it does:** A template is a front and a back made of field references and conditional sections, with no scripts, no arbitrary expressions and no network access, so a shared template cannot run anything on a learner's device.
- **Rules and edge cases:**
  - 1. The allowed syntax is a field reference, a conditional section (show this if that field is non-empty), and literal text.
  - 2. No arithmetic, no loops, no function calls and no script tag; a template containing one is refused at save with the position.
  - 3. The rendered output is scanned by `html-scan.ts` before it is stored, so a field that contains HTML cannot inject a script through the template.
  - 4. A conditional that references a field not in the note type is refused at save, because it can never be true.
  - 5. A template that renders an empty front is refused at save, because a card with no question is not a card.
  - 6. The renderer is deterministic: the same fields and template produce the same output, and there is no clock, random value or environment read.
  - 7. A template's literal text is translatable per language, and the translated text is stored per language rather than generated at render time.
  - 8. The template version is stored with the card, so a card rendered under an older template can be re-rendered and compared (NTP-003).
  - 9. A test saves a template with a script, a bad conditional and an empty front, and asserts three refusals with positions.
  - 10. A test renders a fixed note with a fixed template twice and asserts identical output.
- **Data:** `card_templates.front`, `back` (`new`).
- **API and events:** part of the note-type routes. Events none.
- **UI:** the template editor with a live preview.
- **Repo placement:** core `packages/core/src/cards/template.ts` (`new`), `packages/core/src/html-scan.ts` (`[~]`), tests (`new`).
- **Dependencies:** NTP-001, CRD-001, PRX-001.
- **Acceptance:**
  - [ ] Only field references, conditionals and literal text are allowed.
  - [ ] A script or expression is refused at save with a position.
  - [ ] Rendered output is HTML-scanned before storage.
  - [ ] An unknown field in a conditional is refused.
  - [ ] Rendering is deterministic.
- **Test plan:** three refusal tests; a determinism test; an HTML-injection test.
- **Sources:** our design; `html-scan.ts` is the existing scanner.
- **Baseline:** `[ ]` no template exists.
- **Arabic and RTL:** Template literals are translated per language; a conditional on an Arabic field renders in the field's direction.

### NTP-003 Changing a note type shows what it does to existing cards

- **Parent / sub-features:** NTP-001. Children NTP-003.1 (preview), NTP-003.2 (apply).
- **What it does:** Adding a field, removing one, or changing a template shows how many cards change, how many would render an empty side, and how many would lose content, before anything is applied.
- **Rules and edge cases:**
  - 1. The preview renders every affected card under the new template and counts the ones whose front or back becomes empty.
  - 2. Removing a field is shown with the count of cards that have text in it, and the text is not deleted until the owner confirms.
  - 3. A card whose scheduling state exists is never rescheduled by a note-type change; only its rendered text changes (SCH-009 has the same rule for weights).
  - 4. The change is applied in one transaction with a stored template version, and the previous version is kept so a re-render can be compared.
  - 5. A change that would empty more than a stated share of cards is refused unless the owner forces it with a typed confirmation.
  - 6. A field removal keeps the field's data in a detached store for a stated period, so a mistaken removal is recoverable.
  - 7. An imported deck's note type can be changed only after import completes, never during it (IMP-006).
  - 8. The change is audited with the counts from the preview and the actual result, and a mismatch is reported.
  - 9. A test changes a template on a fixture of 100 cards and asserts the preview counts, the applied result and the retained detached data.
  - 10. A test asserts no `revlog` row is written and no due date moves because of a note-type change.
- **Data:** `note_type_versions(id, note_type_id, fields JSON, templates JSON, created_at)` and a detached field store (`new`).
- **API and events:** `POST /api/note-types/:id/change` (`new`). Events `note-type.changed`.
- **Repo placement:** core `packages/core/src/cards/note-type-change.ts` (`new`), tests (`new`).
- **Dependencies:** NTP-001, NTP-002, SCH-009, PRM-040.
- **Acceptance:**
  - [ ] The preview counts cards that would render empty.
  - [ ] Removing a field keeps its data for the stated period.
  - [ ] No card is rescheduled by a note-type change.
  - [ ] A large emptying requires a typed confirmation.
  - [ ] Preview counts and the actual result are both recorded.
- **Test plan:** a 100-card fixture change test; a scheduling-unchanged test; a detached-data test; a forced-confirmation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note-type change path exists.
- **Arabic and RTL:** The preview shows rendered cards in their own direction; the counts use the reader's locale.

### NTP-004 Note types travel with a deck and never merge into the receiver's

- **Parent / sub-features:** NTP-001. Related IMP-006, IMP-012, SCH-011.
- **What it does:** An imported or subscribed deck brings its note types and templates with it under its own identity, so a name collision with the receiver's note types creates a second type rather than merging two different field sets.
- **Rules and edge cases:**
  - 1. A note type in an incoming deck is matched by identity, not by name, and a name collision produces a new type with the same name and a distinguishing marker in the editor.
  - 2. A template in an incoming deck is stored as authored, with its literal text in the author's language, and a translation is offered but never invented.
  - 3. The importer's per-type supported set (IMP-006 rule 1) is read from the note type's own declaration, so a type we cannot fully render is reported at import rather than at review.
  - 4. An export carries the note types a deck uses and nothing else, so an export does not leak the workspace's whole type library.
  - 5. A subscribed deck's note-type update arrives as a new template version and is applied only if the learner accepted settings from that channel (SCH-011 rule 5).
  - 6. A card from an incoming deck that references a missing field is reported and rendered with the field empty, not dropped.
  - 7. A note type with no cards is not exported, because it carries nothing a receiver can use.
  - 8. A test imports a deck whose note type name matches an existing one and asserts two types and no merged fields.
  - 9. A test exports a deck and asserts only its used types are present.
  - 10. The import report lists the note types added, with the marker, so the owner can see why there are two.
- **Data:** note-type identity on import (`new`).
- **API and events:** the import and export paths. Events `note-type.imported`.
- **UI:** the import report's note-type section and the editor's collision marker.
- **Repo placement:** core `packages/core/src/cards/note-type-transfer.ts` (`new`), tests (`new`).
- **Dependencies:** NTP-001, IMP-006, IMP-012, SCH-011, XAR-002.
- **Acceptance:**
  - [ ] Matching is by identity, not name.
  - [ ] A name collision produces two types and the report says so.
  - [ ] An export carries only the types the deck uses.
  - [ ] A missing field renders empty and is reported.
  - [ ] A channel update applies only with accepted settings.
- **Test plan:** a name-collision test; an export-scope test; a missing-field test; a channel-update test.
- **Sources:** our design; IMP-006 and IMP-012 depend on this definition.
- **Baseline:** `[ ]` no note-type transfer exists.
- **Arabic and RTL:** An incoming type's Arabic literals are kept as authored; the report shows the type names as they arrive.
