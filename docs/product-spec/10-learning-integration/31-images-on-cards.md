# 10.31 Images on cards

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the image lifecycle for cards: how an image gets onto a card, what happens to its size, what happens when it is missing, and how images travel with sync and export. Image occlusion as a card type is `05-card-formats-and-authoring.md` (CRD-005); attempt photos are `04-review-session-and-card-state.md`; sync is `20-review-log-sync.md` (RVS entries).

Read in the tree before writing:

- `packages/db/src/schema.ts` has an `images` registry (id, filename, mime, data as base64) and `cardAttemptImages` (`cardId`, `reviewId`, `imageData`, `createdAt`). Card content references images by id. No attribution, size-class or missing-state field exists, so those rows here are `[ ]` new.
- `05-card-formats-and-authoring.md` CRD-005 covers occlusion rectangles only; nothing there covers image storage, size or missing states, which is what this file owns.
- Base64 in a row makes images part of every sync payload and export; the size rules below exist because of that, and they state their numbers plainly.

### IMG-001 An image is stored once, resized into stated classes, and referenced by id

- **Parent / sub-features:** root of 10.31. Children IMG-002 (missing and broken images), IMG-003 (sync, export and storage cost).
- **What it does:** Pasting or picking an image stores it once in the registry, derives the stated size classes, and the card content references the image by id, so a rename or reuse never copies bytes.
- **Rules and edge cases:**
  - 1. The stored original is kept, and the size classes served to screens are derived at upload with their pixel bounds stated in the entry; cards always render a class, never the raw original.
  - 2. One image used on many cards is stored once; the registry counts references, and the count is visible on the image's row, so deleting is an informed act.
  - 3. Formats that cannot be rendered in the app are converted at upload to one that can, and the conversion is noted on the row; an upload that cannot be converted is refused with a stated reason.
  - 4. An image carries an optional attribution line that renders with it wherever the card renders, because study material has sources and they should travel with the image.
  - 5. Uploading the same bytes twice reuses the existing row, so duplicates cannot accumulate by accident.
  - 6. A test uploads an image, uses it on two cards, and asserts one registry row exists with a reference count of two.
  - 7. A test uploads an unrenderable format and asserts conversion or a stated refusal.
  - 8. A test uploads identical bytes twice and asserts one row exists.
  - 9. A test renders a card and asserts the served class is within its stated bounds, not the original.
- **Data:** `images` gains `attribution`, `classes JSON` and `ref_count` (`new` columns), migration number placeholder.
- **API and events:** `POST /api/images` (`new`). Events `image.stored`, `image.reused`.
- **UI:** the image row with its count and attribution.
- **Repo placement:** core `packages/core/src/cards/images.ts` (`new`), tests (`new`).
- **Dependencies:** CRD-001, CRD-005.
- **Acceptance:**
  - [ ] The original is kept; screens get a stated class.
  - [ ] One store, a visible reference count.
  - [ ] Unrenderable formats are converted or refused with a reason.
  - [ ] Attribution travels with the render.
  - [ ] Identical bytes dedupe.
- **Test plan:** a dedupe test; a reference-count test; a conversion test; a served-class test.
- **Sources:** `packages/db/src/schema.ts` read for the `images` registry shape.
- **Baseline:** `[~]` the registry exists; classes, attribution, counts and dedupe are `[ ]` new.
- **Arabic and RTL:** The attribution line keeps its own script and direction.

### IMG-002 A missing image is a stated placeholder, never a broken card

- **Parent / sub-features:** IMG-001. Children IMG-002.1 (the placeholder), IMG-002.2 (the repair list).
- **What it does:** When a card references an image that is not there, the card still reviews, shows a stated placeholder, and the card joins a repair list the owner can work through.
- **Rules and edge cases:**
  - 1. A missing image renders as a stated placeholder with the image's filename and the card stays fully reviewable, because a missing picture must never hide the text of a question.
  - 2. An occlusion card (CRD-005) whose image is missing is skipped in review with a stated reason, since the image is the question; it is not auto-graded, and it stays due.
  - 3. Every card with a missing image appears on one repair list with the card, the missing filename and the choices: re-upload, pick another image, or remove the reference; each choice resolves the entry.
  - 4. Re-uploading a file with the same filename repairs every reference to it at once, and the repair list says how many cards were fixed.
  - 5. A removed reference is a normal card edit with the editor's audit trail (CRD-001), so a stripped card can be traced.
  - 6. The health check (CHK-001) counts missing images as one of its findings and links the repair list.
  - 7. A test renders a card with a missing image and asserts the placeholder shows the filename and the card reviews.
  - 8. A test reviews an occlusion card with a missing image and asserts the skip with a reason.
  - 9. A test re-uploads the missing file and asserts every reference repairs and the list reports the count.
- **Data:** no new rows; the missing state is derived by joining content to the registry.
- **API and events:** `GET /api/images/missing` (`new`). Events `image.repaired`.
- **UI:** the placeholder and the repair list.
- **Repo placement:** core `packages/core/src/cards/images.ts` (`new`), tests (`new`).
- **Dependencies:** IMG-001, CRD-001, CRD-005, CHK-001.
- **Acceptance:**
  - [ ] Text cards review with a named placeholder.
  - [ ] Occlusion cards skip with a reason and stay due.
  - [ ] One repair list with three resolutions.
  - [ ] Same-name re-upload repairs all references.
  - [ ] The health check links the list.
- **Test plan:** a placeholder test; an occlusion-skip test; a bulk-repair test.
- **Sources:** our design.
- **Baseline:** `[ ]` no missing-image handling exists.
- **Arabic and RTL:** The placeholder and repair list are translated; filenames keep their own script.

### IMG-003 Images follow the same sync and export rules as everything else, and their cost is visible

- **Parent / sub-features:** IMG-001. Children IMG-003.1 (sync), IMG-003.2 (storage cost).
- **What it does:** Images sync and export with the cards that use them, large images are handled as their own transfer, and the workspace can see what its images cost in storage.
- **Rules and edge cases:**
  - 1. An image syncs the first time any card referencing it syncs, and once only per device; later cards referencing it reuse the local copy.
  - 2. A sync session stays responsive while images transfer: card text syncs first and images follow, so reviews can start before every picture has landed, with the placeholder (IMG-002) standing in until they do.
  - 3. An export (21-review-history-export, XAR-001) includes the images the exported cards reference, and states the image byte total in the export manifest, so a restore has everything the cards need.
  - 4. Deleting a card never deletes an image another card uses; the reference count (IMG-001) governs, and an image at zero references joins a stated cleanup list before it is purged.
  - 5. The workspace settings show the total image bytes and the largest images, so the cost is visible before it becomes a limit problem (LMT-001).
  - 6. A test syncs two devices and asserts one image transfer per device for a shared image.
  - 7. A test exports cards and asserts the manifest's image byte total matches the payload.
  - 8. A test deletes the last referencing card and asserts the image lands on the cleanup list, not in a purge.
- **Data:** no new rows.
- **API and events:** part of the sync and export paths. Events `image.synced`.
- **UI:** the storage line in settings and the cleanup list.
- **Repo placement:** core `packages/core/src/cards/images.ts` (`new`), tests (`new`).
- **Dependencies:** IMG-001, IMG-002, RVS-001, XAR-001, LMT-001.
- **Acceptance:**
  - [ ] One transfer per device per image.
  - [ ] Text-first sync with placeholders standing in.
  - [ ] Exports carry referenced images with a stated byte total.
  - [ ] Zero-reference images go to a cleanup list, not a purge.
  - [ ] Storage cost is visible in settings.
- **Test plan:** a sync-once test; a text-first test; a manifest test; a cleanup-list test.
- **Sources:** our design.
- **Baseline:** `[ ]` no image sync or storage surface exists.
- **Arabic and RTL:** The settings line and cleanup list are translated; byte totals use the locale's units.
