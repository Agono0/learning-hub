# 07.96 Design marketplace: an item with no screenshot

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Screenshots on a listing are MKT-8400; a publisher removing one is MKT-8700.

### MKT-9600 A listing published without a screenshot

- **Parent / sub-features:** child of MKT-8400, children MKT-9600.1 (the listing), MKT-9600.2 (the preview), MKT-9600.3 (limits)
- **What it does:** Lets a publisher list an item with no picture, and shows a reader something honest in its place.
- **Rules and edge cases:**
  - 1. A listing may be published with no screenshot, and the app never blocks a publish for want of a picture.
  - 2. Where a listing has no screenshot, its first screen shows the design's preview drawn from its blocks, as MKT-8902 draws it.
  - 3. The app never draws a placeholder picture, a grey box or another item's screenshot in the gap.
  - 4. A listing with no screenshot shows no gallery and no control to page through pictures.
  - 5. The app never asks the publisher for a screenshot again after they publish without one.
  - 6. A listing whose screenshots were all removed by the publisher shows the preview, on the same rule as a listing that never had one.
  - 7. The app never counts how many listings have no screenshot and never reports it to a publisher.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8400.
- **Acceptance:**
  - [ ] Publish without a picture.
  - [ ] Preview drawn instead.
  - [ ] No placeholder picture.
  - [ ] No gallery.
  - [ ] Removed screenshots fall back.
- **Test plan:** unit (publish without a screenshot, remove the last one), visual check of both listings.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The preview follows the reader's direction.

### MKT-9601 A screenshot that will not load

- **Parent / sub-features:** child of MKT-9600, children MKT-9601.1 (the gap), MKT-9601.2 (the rest), MKT-9601.3 (limits)
- **What it does:** Keeps one broken picture from spoiling a listing that has others.
- **Rules and edge cases:**
  - 1. A screenshot that will not load leaves its place in the gallery and the gallery draws the next one in that place.
  - 2. The app never draws a broken picture mark and never says that a picture failed.
  - 3. Where every screenshot fails to load, the listing shows the preview, on the rule in MKT-9600.
  - 4. The app never retries a failed screenshot in the same visit and never fetches it again on scroll.
  - 5. A screenshot that fails leaves the listing's words and its install control as they were.
  - 6. The app never tells the publisher that a reader could not load a screenshot.
  - 7. A gallery of one failed screenshot shows no gallery at all, and the app does not draw an empty frame.
- **Data:** listing, screenshots.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9600.
- **Acceptance:**
  - [ ] Failed picture leaves its place.
  - [ ] No broken mark.
  - [ ] All failed means the preview.
  - [ ] No retry in the visit.
  - [ ] No notice to the publisher.
- **Test plan:** unit (one and all screenshots failing), visual check of the gallery.
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot path exists.
- **Arabic and RTL:** Direction independent.

### MKT-9602 A listing with one screenshot

- **Parent / sub-features:** child of MKT-9600, children MKT-9602.1 (the frame), MKT-9602.2 (pressing), MKT-9602.3 (limits)
- **What it does:** Keeps a single picture from looking like a gallery a reader can page through.
- **Rules and edge cases:**
  - 1. A listing with one screenshot draws it at the top of the listing with no page marks and no arrows.
  - 2. Pressing a single screenshot opens it at the screen's width, and the app never opens a gallery of one.
  - 3. The app never shows a count of screenshots on a listing.
  - 4. A single screenshot keeps the shape the publisher gave it, and the app never crops it to a fixed frame.
  - 5. A listing's screenshot never covers the item's name, and the name stays readable above it.
  - 6. The app never enlarges a screenshot beyond the device's screen width.
  - 7. A publisher's one screenshot carries no order number and no mark that others may follow.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9600.
- **Acceptance:**
  - [ ] No page marks or arrows.
  - [ ] Opens at screen width.
  - [ ] No count.
  - [ ] Shape kept, no crop.
  - [ ] Name readable above.
- **Test plan:** visual check of a one screenshot listing on a phone and a desktop.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** The picture sits at the start of the listing's column.

### MKT-9603 What a reader learns without a screenshot

- **Parent / sub-features:** child of MKT-9600, children MKT-9603.1 (the words), MKT-9603.2 (the blocks), MKT-9603.3 (limits)
- **What it does:** Puts the facts a picture would have carried into the listing's own lines.
- **Rules and edge cases:**
  - 1. A listing with no screenshot states the design's block count and the surfaces it uses, on the rule in MKT-8900.
  - 2. The preview shows the design's first ten blocks, so a reader sees the shapes without a picture.
  - 3. The app never writes a description on the publisher's behalf and never fills a listing's words from its blocks.
  - 4. A listing's licence line stands as it does on any listing, as MKT-9100 sets out.
  - 5. The app never shows a reader a warning that a listing has no picture.
  - 6. The app never ranks a listing with no screenshot lower in results, on the rule in MKT-9400.
  - 7. The app never uses a reader's own pages to draw a picture of what the design would look like.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9600.
- **Acceptance:**
  - [ ] Block count and surfaces stated.
  - [ ] Preview of the first ten blocks.
  - [ ] No words written for the publisher.
  - [ ] No warning about a missing picture.
  - [ ] No ranking penalty.
- **Test plan:** copy review, check a listing with no screenshot in results.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing and no preview exist.
- **Arabic and RTL:** Direction follows the reader's language.

### MKT-9604 What a missing screenshot does not excuse

- **Parent / sub-features:** child of MKT-9600, children MKT-9604.1 (no fake picture), MKT-9604.2 (no borrowing), MKT-9604.3 (limits)
- **What it does:** Keeps the app and publishers from filling a gap with a picture that is not the design.
- **Rules and edge cases:**
  - 1. The app never draws a picture of its own to stand for a design and never uses the app's own screens in a listing.
  - 2. A publisher cannot use another item's screenshot, and the app never offers one.
  - 3. The app never generates a picture from a design's blocks for a listing's gallery, though the preview draws them.
  - 4. No copy says a listing shows what the design looks like when it carries no picture, and the preview is called a preview.
  - 5. The app never takes a screenshot of a reader's own page to show them a design.
  - 6. A listing's words never describe a picture that is not there.
  - 7. The help states in one sentence that a listing may have no picture and its preview shows its blocks.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9600.
- **Acceptance:**
  - [ ] No picture drawn by the app.
  - [ ] No borrowed screenshot.
  - [ ] No generated gallery picture.
  - [ ] Preview called a preview.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no image generation path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** The sentence is translated.
