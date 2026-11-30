# 10.41 Crop and annotate images in the editor

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small edits an image needs before it goes on a card: cropping to what matters and marking it up, done in the card editor without a detour through another app. Images on cards are `31-images-on-cards.md` (IMG-001); occlusion is `05-card-formats-and-authoring.md` (CRD-005); attempt photos are `04-review-session-and-card-state.md`.

Read in the tree before writing:

- `packages/db/src/schema.ts` has the `images` registry (id, filename, mime, data as base64); there is no edit-history or annotation row, so those here are `[ ]` new with a migration placeholder.
- IMG-001 owns storing an image once with derived size classes; this file owns changing what the image shows, and it states that an edit produces a new registry row rather than mutating the stored original.
- CRD-005's occlusion rectangles are question data, not annotations; this file states the boundary so the two never share a store.

### CRP-001 A crop or a markup makes a new image, and the original stays

- **Parent / sub-features:** root of 10.41. Children CRP-002 (the tools), CRP-003 (where the edits live).
- **What it does:** Cropping or annotating an image in the editor saves the result as a new registry row linked to its source; the original stays untouched and reachable.
- **Rules and edge cases:**
  - 1. An edit never mutates the stored original (IMG-001): the result is a new image row with a link to the source, so a card using the original is unaffected and the edit is traceable.
  - 2. The new row derives the stated size classes like any upload, and the reference counting treats it as its own image, so nothing about storage changes for an edited file.
  - 3. The card that was being edited points at the new image; other cards keep pointing where they did, and the editor says so in one line, because a crop should never silently reframe someone else's card.
  - 4. An edit of an edit chains the link to the nearest source, so the lineage stays readable, and the image row shows its lineage in one line.
  - 5. An undo in the editing session discards the unsaved result; a saved edit is reverted by re-pointing the card at the source, which is an ordinary card edit with its audit trail (CRD-001).
  - 6. A test crops an image and asserts a new row, the link, the untouched original and the re-pointed card only.
  - 7. A test edits an edit and asserts the lineage reads correctly.
  - 8. A test reverts and asserts the ordinary edit trail.
- **Data:** `images.source_id` (`new` column), migration number placeholder.
- **API and events:** `POST /api/images/:id/edit` (`new`). Events `image.edited`.
- **UI:** the editor's image tools and the lineage line.
- **Repo placement:** core `packages/core/src/cards/image-edit.ts` (`new`), tests (`new`).
- **Dependencies:** IMG-001, CRD-001.
- **Acceptance:**
  - [ ] Edits are new rows; originals never mutate.
  - [ ] Classes and reference counting behave as for uploads.
  - [ ] Only the edited card re-points, stated.
  - [ ] Lineage chains readably.
  - [ ] Revert is an ordinary audited edit.
- **Test plan:** a new-row test; a lineage test; an isolation test; a revert test.
- **Sources:** `packages/db/src/schema.ts` read for the `images` registry.
- **Baseline:** `[ ]` no edit link exists.
- **Arabic and RTL:** The tool labels and lineage line are translated.

### CRP-002 The tools are crop, arrow, box and blur, each with a stated use

- **Parent / sub-features:** CRP-001. Children CRP-002.1 (the set), CRP-002.2 (the blur rule).
- **What it does:** The editor offers a stated small set: crop, arrow, box and blur; no drawing program, and each tool exists for a stated study reason.
- **Rules and edge cases:**
  - 1. The set is closed at four: crop to frame the fact, arrow and box to point at it, and blur to hide what must not be on a card; the set is stated and the editor offers nothing more, because the tool is for study material, not art.
  - 2. Annotations render into the saved image, so a card renders identically on every device without carrying an annotation layer; the saved image is the whole truth.
  - 3. The blur is a real pixel transform, not a cover shape: the underlying pixels are destroyed in the saved image, and the tool's label says the blur is permanent in the copy, because a removable blur over private content is a leak with good manners.
  - 4. Arrow and box colors come from a stated small palette chosen for contrast on light and dark images, with no custom colors, so a card stays readable.
  - 5. The tools work with pointer and touch with stated minimum target sizes, and every tool's action is undoable within the session before saving.
  - 6. A test annotates and asserts the saved image contains the marks and no layer survives.
  - 7. A test blurs a region and asserts the source pixels are gone from the saved copy.
  - 8. A test uses each tool by touch and asserts the target sizes.
- **Data:** none beyond CRP-001.
- **API and events:** part of CRP-001's route. No new events.
- **UI:** the four tools with their labels.
- **Repo placement:** core `packages/core/src/cards/image-edit.ts` (`new`), tests (`new`).
- **Dependencies:** CRP-001.
- **Acceptance:**
  - [ ] A closed four-tool set with stated reasons.
  - [ ] Annotations render into the image; no layer.
  - [ ] Blur destroys pixels in the copy, labelled.
  - [ ] A stated contrast palette only.
  - [ ] Pointer and touch both work with undo-in-session.
- **Test plan:** a render-in test; a blur test; a palette test; a touch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tools exist.
- **Arabic and RTL:** The tool labels are translated; the tools' placement mirrors.

### CRP-003 Occlusion stays question data, and an annotated image can still carry rectangles

- **Parent / sub-features:** CRP-001. Children CRP-003.1 (the boundary), CRP-003.2 (the combination).
- **What it does:** Annotations from this file are part of the picture; occlusion rectangles (CRD-005) are question data stored on the card, and an annotated image can carry occlusion without the two ever mixing stores.
- **Rules and edge cases:**
  - 1. Blur and box from the editor bake into the image and are visible to anyone who can see the card; they are never the hiding mechanism for a question, and the editor says so where an occlusion card is being built.
  - 2. An occlusion card built on an annotated image stores its rectangles on the card per CRD-005, normalized to the image as always; cropping the image afterwards re-fits the rectangles by the crop's transform when the crop is the only change, and refuses with a stated reason when the geometry cannot be kept.
  - 3. Where an edit would break existing occlusion rectangles, the editor warns before saving with the affected cards listed, because a cropped diagram can silently empty a week's worth of cards.
  - 4. A test builds an occlusion card on an annotated image and asserts the rectangles stay on the card, not in the image.
  - 5. A test crops and asserts the re-fit on the pure-crop case and the refusal on the broken case.
  - 6. A test saves an edit that breaks rectangles and asserts the warning with the card list.
- **Data:** the card's occlusion data (CRD-005); no new rows.
- **API and events:** part of CRP-001's route. Events `image.edit.occlusion_warned`.
- **UI:** the warning with its card list.
- **Repo placement:** core `packages/core/src/cards/image-edit.ts` (`new`), tests (`new`).
- **Dependencies:** CRP-001, CRP-002, CRD-005.
- **Acceptance:**
  - [ ] Annotations are never the question's hiding mechanism, stated.
  - [ ] Rectangles re-fit on a pure crop and refuse otherwise.
  - [ ] A breaking edit warns with the affected cards listed.
- **Test plan:** a separation test; a re-fit test; a warning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no combination handling exists.
- **Arabic and RTL:** The warning is translated; card names keep their own script.
