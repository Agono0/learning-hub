# 14.54 An image choice field

Header: repo read at branch head `973cdd27` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the choice question whose options are pictures: pick the design, the dish, the face. Choice fields are FFM-002's family in `02-form-builder-and-fields.md`; uploads and their scanning are FUL-001's family in `43-a-file-upload-field.md`; accessibility is FFM-007; the write-in option is `53-an-other-option-with-free-text.md` (OTH-001's family), which composes with this field.

Read in the tree before writing:

- FFM-002's choice-field contract applies: one answer per the field's cardinality, stored as option ids, validated twice from one schema (FFM-003). The pictures change the option's face, never the answer's shape.
- The images live on the form, uploaded by the owner through the same path and limits as form uploads (FUL-001's family), and are served as published assets under SIT-001's family rules when the form is public.
- FFM-007's accessibility rules are load-bearing here: a picture that cannot speak its name is an option that does not exist for some respondents.

### IMC-001 A choice field can carry images as its options, with a required text alternative for each

- **Parent / sub-features:** root of 14.54. Children IMC-002 (the owner's upload flow), IMC-003 (what the respondent and the owner see).
- **What it does:** The owner adds an image choice field; each option is an image plus a required short text alternative; the respondent picks by picture and the answer stores the option id like any choice field.
- **Rules and edge cases:**
  - 1. Every image option carries a required text alternative, shown on hover or focus and read by assistive technology, per FFM-007's rules, because a picture without words excludes exactly the respondents accessibility exists for.
  - 2. The stored answer is the option id, identical in shape to a text choice field's, so the inbox, exports, scoring (QZK-001's family) and aggregates need no special case, because a second answer shape is a bug farm.
  - 3. Single- and multiple-choice both support image options, with the ordinary cardinality rules (FFM-002's family), and the "Other" write-in (OTH-001's family) can be added, carrying its own rules unchanged.
  - 4. Option order follows the choice field's rules, including the shuffle setting, and a shuffled image option is marked in metadata exactly as RNK-002's family marks shuffled orders, because initial order bias does not stop being bias when the options are pretty.
  - 5. Scored forms can mark an image option as the key (QZK-001's family), because a picture-keyed question is a legitimate quiz shape.
  - 6. A test builds the field, submits single and multiple answers and asserts the stored ids.
  - 7. A test asserts the text alternative is required at build time.
  - 8. A test scores an image-keyed answer and asserts the key works.
- **Data:** options carry `image_asset_id` and `alt_text` in the field schema (`new` keys); the answer shape is unchanged.
- **API and events:** the form submit path (FRS-004's family). No new events.
- **UI:** the builder's image-option editor with its alt-text field marked required.
- **Repo placement:** core `packages/core/src/forms/fields/image-choice.ts` (`new`), `apps/flutter` widgets (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FFM-007, QZK-001, OTH-001.
- **Acceptance:**
  - [ ] Alt text is required per option.
  - [ ] The answer shape is the ordinary choice shape.
  - [ ] Shuffle and Other compose unchanged.
  - [ ] Scoring works on image options.
- **Test plan:** a shape test; an alt-required test; a scoring test.
- **Sources:** our design.
- **Baseline:** `[ ]` no image options exist on choice fields.
- **Arabic and RTL:** Alt texts and labels are translated; the option grid mirrors.

### IMC-002 Option images upload through the form's own asset path, bounded, and served as published assets

- **Parent / sub-features:** IMC-001. Children IMC-002.1 (the upload rules), IMC-002.2 (the serving rules).
- **What it does:** Option images upload where the owner builds the field, bounded in count and size, validated with reasons, and served to respondents as published form assets.
- **Rules and edge cases:**
  - 1. Per-field image count and per-image size follow stated bounds, shown in the editor, following FUL-001's stated-limits discipline, because a choice question with thirty heavy pictures is a page that never loads.
  - 2. Uploads validate format and content with the reason shown on failure, per FUL-001's family, because a silent rejection at publish time is a trap the builder should have sprung at upload.
  - 3. On a published form, the images serve as published assets under SIT-001's family rules; on a draft, they are visible to the owner only, because a draft's pictures leaking through a guessable address is a pre-launch leak (DRX-001's family owns the draft boundary).
  - 4. Replacing an option's image after responses exist follows the versioning discipline (FFM-008's family): old answers keep the option id and the image's identity at answer time is reconstructable, because an answer to picture B must never read as an answer to picture A.
  - 5. Removing an image option entirely follows the same versioning rule and the builder warns with the affected response count, per FFM-008's discipline.
  - 6. A test uploads valid and invalid images and asserts the bounds and reasons.
  - 7. A test asserts draft images are owner-only and published ones serve.
  - 8. A test replaces an image and asserts old answers keep their meaning.
- **Data:** the form's asset registry (`new` table `form_assets (form_id, asset_id, kind, created_at)`), migration number placeholder.
- **API and events:** the asset upload path. No new events.
- **UI:** the editor's per-option image picker with the bounds shown.
- **Repo placement:** core `packages/core/src/forms/fields/image-choice.ts` (`new`), tests (`new`).
- **Dependencies:** IMC-001, FUL-001, SIT-001, DRX-001, FFM-008.
- **Acceptance:**
  - [ ] Stated count and size bounds in the editor.
  - [ ] Failures name their reasons.
  - [ ] Draft images stay owner-only.
  - [ ] Replacements preserve old answers' meaning.
- **Test plan:** an upload test; a visibility test; a versioning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no form image assets exist.
- **Arabic and RTL:** The editor labels are translated.

### IMC-003 The respondent's grid, the inbox and the aggregates each show the image with its words, never one without the other

- **Parent / sub-features:** IMC-001. Children IMC-003.1 (the respondent's grid), IMC-003.2 (the owner's views).
- **What it does:** The respondent's options render as an image grid with the alt text visible on interaction; the inbox, exports and aggregates render each image option as its image reference plus its alt text, so no view is picture-only or words-only.
- **Rules and edge cases:**
  - 1. The respondent's grid shows images at a stated uniform size with the alt text available on hover, focus and to assistive technology, per FFM-007, because a uniform grid is what makes pictures comparable and a hidden label is what makes them exclusive.
  - 2. The inbox and the printed sheet (RPP-001's family) render the option as its alt text with the image reference, following the print rule that a record is words first, because a filing cabinet cannot hold a pixel.
  - 3. Aggregates (FAN's family and LRP-002's shapes) count by option id with the alt text as the label, because a public chart labeled "image 3" says nothing and one labeled with the picture says too much to render.
  - 4. An option whose image was removed under IMC-002's versioning renders everywhere as its alt text with a stated gone-image mark, because the answer's meaning survives the picture, and the mark says why the picture does not.
  - 5. A test renders the grid and asserts the uniform size and alt availability.
  - 6. A test prints an image answer and asserts the words-first rendering.
  - 7. A test removes an image and asserts the gone-image mark with the alt text.
- **Data:** none beyond IMC-002.
- **API and events:** none.
- **UI:** the grid, the inbox row, the aggregate label, the gone-image mark.
- **Repo placement:** `apps/flutter` widgets (`new`), tests (`new`).
- **Dependencies:** IMC-001, IMC-002, RPP-001, LRP-002, FAN-001.
- **Acceptance:**
  - [ ] Uniform grid, alt always available.
  - [ ] Records are words first.
  - [ ] Aggregates label with alt text.
  - [ ] Gone images leave a stated mark.
- **Test plan:** a grid test; a print test; a gone-image test.
- **Sources:** our design.
- **Baseline:** `[ ]` no image option rendering exists.
- **Arabic and RTL:** The grid mirrors; the mark is translated.
