# 14.63 An address field

Header: repo read at branch head `0f17ddb2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the address answer type: one field with structured parts, per-country layout, and honest limits (no geocoding, no lookup). The field model is FFM-001's family; type declarations are FFM-002; responses are FRS-001's family.

Read in the tree before writing:

- FFM-002's list has no address type; an address today would be five loose text fields, which breaks layout, validation and export, so the type earns its place.
- No paid services: no address autocomplete, no geocoding, no postal lookup. The field structures what the respondent types and never calls out.

### ADR-001 An address is one field with structured parts, and the country chooses the layout

- **Parent / sub-features:** root of 14.63, in FFM-002's field-picker family. Children ADR-002 (display and export), ADR-003 (search and privacy).
- **What it does:** The respondent picks a country and fills the parts that country's layout declares (lines, city, region, postal code); the answer stores the parts as structure, not one blob.
- **Rules and edge cases:**
  - 1. The parts are defined per country from a small bundled layout table in the repo, with a generic fallback layout (two lines, city, region, postal code) for countries the table does not name, because postal conventions differ and a fallback beats a wrong layout (`proposal`).
  - 2. The country is chosen first and re-renders the parts with that country's labels and order, because "state" means something in one country and nothing in another, and the labels must follow the choice.
  - 3. Requiredness is per part: the owner marks the field required, and the layout declares which of its parts that covers, because requiring "region" in a country without regions strands every respondent.
  - 4. Validation is presence and character sanity only: postal codes are checked against a per-country pattern where the table has one, and left free-form where it does not, with the field saying so, because a pattern we invented rejects real addresses.
  - 5. No autocomplete or lookup: the respondent types every part, stated in the field help, because the suggestion services that make addresses easy are paid third-party calls on personal data.
  - 6. A test renders two countries and asserts the different part sets and labels.
  - 7. A test submits with a required part empty and asserts the inline error on that part, per FFM-002's own-words error rule.
  - 8. A test checks a postal code against a tabled pattern and a free-form country.
- **Data:** the response value stores a `country` plus named parts inside the existing response value payload; the layout table ships in the repo; no new table.
- **API and events:** the response submit path (FRS-001's family) with per-part error codes.
- **UI:** a country picker, then the part inputs in the layout's order and labels.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), layout table `packages/core/src/forms/address-layouts.ts` (`new`), builder `apps/web/src/components/forms/FieldEditor.tsx` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-002, FRS-001.
- **Acceptance:**
  - [ ] Country-first with a bundled layout table and fallback.
  - [ ] Per-part requiredness from the layout.
  - [ ] Postal patterns only where tabled.
  - [ ] No autocomplete or lookup.
- **Test plan:** a two-country render test; a required-part test; a pattern test.
- **Sources:** our design.
- **Baseline:** `[ ]` no address type exists in FFM-002's list.
- **Arabic and RTL:** Part labels come from the translated layout table, the parts stack in reading order, and mixed-script addresses are stored exactly as typed.

### ADR-002 Display and export keep the parts structured, and the formatted block is derived

- **Parent / sub-features:** ADR-001. Children ADR-002.1 (display), ADR-002.2 (export shape).
- **What it does:** The response table shows a formatted postal block derived from the parts by the country's layout, and export writes one column per part plus the country.
- **Rules and edge cases:**
  - 1. The formatted block is a pure function of the parts and the layout, rendered at view time, because storing a formatted copy beside the parts guarantees the two eventually disagree.
  - 2. Export writes country plus one column per part with the layout's English part names as stable headers, per the export family's shape rules, because per-country header languages make every downstream merge a translation project.
  - 3. A missing optional part renders as nothing, never as "N/A" or a blank line in the middle of the block, because postal blocks have conventions and a placeholder inside one reads as junk mail.
  - 4. The map question is answered plainly: no map, no pin, no coordinates, because geocoding is a paid lookup and the parts alone answer what a form needs (`proposal`).
  - 5. A test renders the block for two countries and asserts part order and omitted-part behavior.
  - 6. A test exports and asserts the part columns.
- **Data:** no new storage; derivation at render and export.
- **API and events:** the responses and export read paths.
- **UI:** the response table cell and the export column headers.
- **Repo placement:** core `packages/core/src/forms/address-layouts.ts` (`new`), export shaping beside FRS-001's family, tests (`new`).
- **Dependencies:** ADR-001, FRS-001.
- **Acceptance:**
  - [ ] Block derived, never stored.
  - [ ] Part columns with stable headers.
  - [ ] No geocoding anywhere.
- **Test plan:** a render test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no address display or export behavior exists.
- **Arabic and RTL:** The block mirrors line order for RTL countries, and part values keep their typed direction inside each line.

### ADR-003 Address answers are searchable per part and treated as personal data everywhere they travel

- **Parent / sub-features:** ADR-001. Children ADR-003.1 (search), ADR-003.2 (data handling).
- **What it does:** The owner filters responses on any single part (city, postal code, country), and every surface that carries addresses names them as personal data under the workspace's data rules.
- **Rules and edge cases:**
  - 1. Filtering targets one named part at a time with exact or prefix match, because "who answered from this city" is the real question and full-text-over-the-blob answers it badly.
  - 2. Country filtering is a picker, not typed text, because the stored country is structured and a typed "Deutschland" should not have to match anyone's spelling.
  - 3. The response export that carries addresses says so on the export screen, per the export family's content-statement rule, because addresses are home locations and the person exporting should be told plainly what the file contains.
  - 4. Member-data requests that cover form responses include address answers (folder 15's data-request lane), stated here so the two lanes agree, because an address is exactly what such a request asks about.
  - 5. A test filters by city prefix and by country picker and asserts the matches.
  - 6. A test asserts the export screen's content statement names addresses.
- **Data:** no new storage.
- **API and events:** the responses read path with part filters.
- **UI:** the filter row with its part picker, and the export screen's content statement.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** ADR-001, ADR-002, FRS-001.
- **Acceptance:**
  - [ ] Per-part filtering.
  - [ ] Country as a picker.
  - [ ] The export statement names addresses.
- **Test plan:** a filter test; an export-statement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no address search or handling rule exists.
- **Arabic and RTL:** The part picker mirrors and part names are translated in the filter row while export headers stay stable per ADR-002.
