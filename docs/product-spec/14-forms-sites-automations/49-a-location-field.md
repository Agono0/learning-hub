# 14.49 A location field

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the question type that collects a place: a point on a map, an address, or a current-position reading. Field types and their shared rules are `02-form-builder-and-fields.md` (FFM-002's family); validation is FFM-003; accessibility is FFM-007; the respondent's data rights are `32-a-respondents-data-request.md`.

Read in the tree before writing:

- FFM-002's field-type contract applies: one value with a stated shape, validated twice from one schema (FFM-003).
- A location is personal data with unusual precision; FRS-006's what-the-submitter-is-told discipline applies, and the field states its precision before it collects.
- No paid services: the map shown to the respondent uses the app's existing map surface, and the field works fully with typed text when no map is available.

### LCF-001 A location field collects a point or an address as one value, with its precision stated up front

- **Parent / sub-features:** root of 14.49. Children LCF-002 (the three ways to answer), LCF-003 (what is stored and what the owner sees).
- **What it does:** The owner adds a location question; the respondent answers with a typed address, a pin on a map, or their current position; the stored value is one of those, with its kind and precision marked.
- **Rules and edge cases:**
  - 1. The field states, before any collection, which kinds the owner allows (typed address, map pin, current position) and what precision current position carries, per FRS-006's tell-the-submitter discipline, because a location collected under vague words is consent collected badly.
  - 2. The stored value is one kind with its coordinates or text, its precision and its source, because a location without its precision is a number pretending to certainty it does not have.
  - 3. Current position is requested only after the respondent taps the field's own control, never on form open, and a refused permission falls back to typed text without a scolding, because a form that asks for position uninvited trains refusals.
  - 4. The field works with no map at all: typed address is always available, and the map is an aid, never a requirement, per the no-paid-services rule and FFM-007's accessibility rules.
  - 5. Required and optional follow the ordinary field rules; an optional location left empty stores nothing, never a guessed default, because a default location is a fabricated fact.
  - 6. A test submits each kind and asserts the stored kind, precision and source.
  - 7. A test refuses the position permission and asserts the typed fallback without nagging.
  - 8. A test leaves an optional field empty and asserts nothing is stored.
- **Data:** the answer is stored in the response's field payload (FFM-001's write path) as a structured value: kind, text or coordinates, precision, source.
- **API and events:** the form submit path (FRS-004's family). No new events.
- **UI:** the builder's field picker gains the location type with its allowed-kinds settings and its up-front notice text.
- **Repo placement:** core `packages/core/src/forms/fields/location.ts` (`new`), `apps/flutter` builder and submitter widgets (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-006, FFM-007.
- **Acceptance:**
  - [ ] Kinds and precision are stated before collection.
  - [ ] The stored value carries kind, precision and source.
  - [ ] Position is asked only on the respondent's action.
  - [ ] Typed text always works.
- **Test plan:** a per-kind test; a refusal test; an optional test.
- **Sources:** our design.
- **Baseline:** `[ ]` no location type exists in FFM-002's list.
- **Arabic and RTL:** The notice and labels are translated; the map mirrors.

### LCF-002 The map pin and the typed address resolve to each other honestly, and never silently

- **Parent / sub-features:** LCF-001. Children LCF-002.1 (pin to text), LCF-002.2 (text to pin).
- **What it does:** When a map is available, dropping a pin fills the address text with the map's best reading, and typing an address offers a pin position; both are labeled as the map's reading and can be corrected by hand.
- **Rules and edge cases:**
  - 1. A pin's resolved address is shown as the map's reading, marked as approximate, and the respondent can edit the text after, because geocoding is a guess with good manners, not a fact.
  - 2. A typed address that resolves to a position offers the pin at that spot, and the respondent confirms or moves it, because the map's reading of "Cairo" is a country-sized shrug until a human agrees.
  - 3. The stored value keeps both the coordinates and the final text as the respondent left them, with the edited-by-hand flag when the text was changed after a resolution, because the owner's downstream use (delivery, visit) reads the words, not the pin.
  - 4. Resolution that fails says so and keeps what the respondent entered, never substituting a nearby guess, because a silent substitution is a wrong address wearing confidence.
  - 5. A test resolves a pin and asserts the approximate mark and the editable text.
  - 6. A test edits the resolved text and asserts the edited flag stores.
  - 7. A test fails a resolution and asserts the original entry survives.
- **Data:** the structured value gains `resolved_by` and `edited` flags (`new` keys in the field payload).
- **API and events:** none beyond LCF-001.
- **UI:** the pin-text pair with its marks.
- **Repo placement:** `apps/flutter` submitter widgets (`new`), tests (`new`).
- **Dependencies:** LCF-001.
- **Acceptance:**
  - [ ] Resolutions are marked approximate.
  - [ ] Hand edits are flagged and kept.
  - [ ] Failed resolution keeps the entry.
- **Test plan:** a pin test; an edit test; a failure test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resolution behavior exists.
- **Arabic and RTL:** The marks are translated.

### LCF-003 The owner sees locations as text first, on a map second, and exports carry the precision

- **Parent / sub-features:** LCF-001. Children LCF-003.1 (the inbox view), LCF-003.2 (the export).
- **What it does:** The response inbox shows each location answer as its text with its kind and precision; an optional map view plots the answers that have coordinates; exports carry the full structured value.
- **Rules and edge cases:**
  - 1. The inbox's default reading is the answer's text, because words are what the owner acts on, and the map is a lens, not the record.
  - 2. The map view plots only answers with coordinates, says how many answers have none, and never interpolates, per FAN-002's honesty about what a view cannot show.
  - 3. The export (FRS-007's family) carries kind, text, coordinates, precision, source and the edited flag, documented in the format notes, because a coordinate without its precision misleads every tool that reads it.
  - 4. Location answers join the respondent's data request (32's file) like any other answer, because a place a person gave is their data like their name is.
  - 5. Aggregate views never cluster or heat-map locations, because a density of people is a different product than a form, and it is out of scope here.
  - 6. A test exports and asserts the structured fields and their documentation.
  - 7. A test opens the map view and asserts the no-coordinates count.
  - 8. A test runs a respondent data request and asserts the location answer appears.
- **Data:** none beyond LCF-001 and LCF-002.
- **API and events:** the inbox read path and the export path. No new events.
- **UI:** the inbox answer view, the optional map, the export notes.
- **Repo placement:** core `packages/core/src/forms/fields/location.ts` (`new`), tests (`new`).
- **Dependencies:** LCF-001, FRS-007, FAN-002.
- **Acceptance:**
  - [ ] Text first, map second, with the missing count.
  - [ ] Exports carry precision and source.
  - [ ] Data requests include the answer.
  - [ ] No clustering views.
- **Test plan:** an export test; a map-count test; a data-request test.
- **Sources:** our design.
- **Baseline:** `[ ]` no location presentation exists.
- **Arabic and RTL:** The views are translated; coordinates are direction-neutral.
