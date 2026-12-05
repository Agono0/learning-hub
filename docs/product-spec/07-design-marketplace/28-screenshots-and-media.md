# 07.28 Design marketplace: screenshots and media

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `packages/core/src/plugin.ts` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### MKT-2700 What a listing must show

- **Parent / sub-features:** child of MKT-200, children MKT-2700.1 (required), MKT-2700.2 (kinds), MKT-2700.3 (limits)
- **What it does:** Requires a listing to carry real views of the item rather than a logo, so a user sees what they are getting before installing.
- **Rules and edge cases:**
  - 1. A listing requires at least one screenshot and at most six, plus an optional cover image.
  - 2. A screenshot must be a render of the item itself, not a marketing composition, and the review checks that the content matches the item.
  - 3. Kinds allowed are: still image, short screen recording without audio, and a live preview link that opens the preview flow (MKT-2300).
  - 4. Every screenshot carries a one line caption describing what is shown, and the caption is required.
  - 5. A listing with only a logo and no screenshot is refused at submission.
  - 6. Images are stored with the item, never hot linked from a publisher's site, so a listing cannot change under the user.
  - 7. The cover image is used in browse cards and must be legible at 320 pixels wide, which the submission check verifies.
- **Data:** media records per item with captions and order.
- **API and events:** none.
- **UI:** a media strip on the listing and a cover in browse cards.
- **Repo placement:** marketplace media, listing page.
- **Dependencies:** MKT-200, MKT-1200.
- **Acceptance:**
  - [ ] One to six screenshots required.
  - [ ] Caption required per image.
  - [ ] Files stored, not hot linked.
  - [ ] Cover legible at 320 pixels.
- **Test plan:** unit (submission validation), review (screenshot matches item), visual check of a browse card at 320 pixels.
- **Sources:** our design.
- **Baseline:** `[ ]` no media model.
- **Arabic and RTL:** Captions translated; a screenshot showing an RTL layout is kept as captured, not mirrored.

### MKT-2701 Screenshots that show Arabic and RTL

- **Parent / sub-features:** child of MKT-2700, children MKT-2701.1 (requirement), MKT-2701.2 (coverage), MKT-2701.3 (limits)
- **What it does:** Requires an item that declares Arabic support to show at least one screenshot in Arabic, so the claim is visible rather than asserted.
- **Rules and edge cases:**
  - 1. An item declaring Arabic coverage (MKT-2603) must include one screenshot in Arabic with an RTL layout.
  - 2. An item declaring RTL support without Arabic must show one screenshot in an RTL layout, with the language named in the caption.
  - 3. The review checks that the screenshot's text is genuinely translated, not Latin text in a mirrored frame.
  - 4. The Arabic screenshot counts toward the six image limit and is placed after the first screenshot by default.
  - 5. A listing that later removes its Arabic coverage declaration may drop the screenshot in the same reviewed change.
  - 6. The caption for that screenshot names the language, so a reader knows what they are looking at.
  - 7. A publisher who cannot produce the screenshot must drop the coverage declaration rather than publish the claim alone.
- **Data:** language tag per media record.
- **API and events:** none.
- **UI:** the language tag shown as a small label on the media strip.
- **Repo placement:** marketplace media, review.
- **Dependencies:** MKT-2700, MKT-2603.
- **Acceptance:**
  - [ ] Arabic coverage requires an Arabic screenshot.
  - [ ] Real translation, not mirrored Latin text.
  - [ ] Language named in the caption.
  - [ ] Claim and evidence dropped together.
- **Test plan:** review (screenshot check), unit (coverage and media consistency).
- **Sources:** our design.
- **Baseline:** `[ ]` no language tagging.
- **Arabic and RTL:** The label is written in the language it names; the media strip mirrors.

### MKT-2702 Media size, weight and format

- **Parent / sub-features:** child of MKT-2700, children MKT-2702.1 (limits), MKT-2702.2 (formats), MKT-2702.3 (processing)
- **What it does:** Caps what a listing can carry so a marketplace page stays fast on a phone and a slow connection.
- **Rules and edge cases:**
  - 1. Each still image is at most 1 MB and 2400 pixels on the long edge.
  - 2. A screen recording is at most 10 MB and 30 seconds, without audio, and plays muted by default.
  - 3. Accepted formats are WebP and PNG for stills, and MP4 for recordings; anything else is converted on upload.
  - 4. The total media weight for one listing is capped at 15 MB, and the submission check reports the total.
  - 5. Browse cards load a derived thumbnail no larger than 40 KB, never the full image.
  - 6. Media is served from the marketplace's own storage with a long cache lifetime, and the URL changes when the file changes.
  - 7. An upload that fails the limits is refused with the number that failed, not silently resized beyond recognition.
- **Data:** media files and derived thumbnails.
- **API and events:** none.
- **UI:** none; limits shown in the upload form.
- **Repo placement:** marketplace media pipeline.
- **Dependencies:** MKT-2700.
- **Acceptance:**
  - [ ] Per file and total caps.
  - [ ] Recordings muted, 30 seconds.
  - [ ] Thumbnail under 40 KB in cards.
  - [ ] Refusals name the failed number.
- **Test plan:** unit (limit checks), performance test (browse page weight on a throttled connection).
- **Sources:** our design.
- **Baseline:** `[ ]` no media pipeline.
- **Arabic and RTL:** Limits shown with locale digits; upload labels translated.

### MKT-2703 Alt text and captions

- **Parent / sub-features:** child of MKT-2700, children MKT-2703.1 (alt), MKT-2703.2 (recording), MKT-2703.3 (limits)
- **What it does:** Makes every image and recording usable without sight, by requiring alt text that describes the layout shown rather than repeating the caption.
- **Rules and edge cases:**
  - 1. Every still image requires alt text of up to 200 characters, separate from its caption.
  - 2. Alt text describes what is visible: layout, elements, colours where they carry meaning. It never repeats the caption word for word.
  - 3. A screen recording requires a short text description of the interaction it shows, at most 300 characters, and the video has no audio to transcribe.
  - 4. Alt text is checked at review for being non empty and not a duplicate of the caption.
  - 5. A screenshot of text heavy content gets alt text naming the sections shown, not a full transcription.
  - 6. Alt text is translated alongside the caption, and a listing without translated alt text shows the original rather than nothing.
  - 7. The media strip exposes images as figures with captions to assistive technology, and recordings as a labelled player with the description.
- **Data:** alt text per media record.
- **API and events:** none.
- **UI:** media strip figures with captions and a labelled player.
- **Repo placement:** marketplace media, listing page.
- **Dependencies:** MKT-2700, MKT-1300.
- **Acceptance:**
  - [ ] Alt text required and distinct from the caption.
  - [ ] Recording description required.
  - [ ] Duplicate alt text caught at review.
  - [ ] Figures and labelled player in the markup.
- **Test plan:** a11y pass on a listing, review (alt text check).
- **Sources:** our design.
- **Baseline:** `[ ]` no alt text.
- **Arabic and RTL:** Alt text translated; descriptions avoid directional wording that would mirror incorrectly.

### MKT-2704 Media that misrepresents an item

- **Parent / sub-features:** child of MKT-2700, children MKT-2704.1 (report), MKT-2704.2 (outcome), MKT-2704.3 (limits)
- **What it does:** Lets a user report a screenshot that does not match the item, and defines what happens when the report is upheld.
- **Rules and edge cases:**
  - 1. A misrepresentation report uses the existing item report path with a "looks wrong" reason (MKT-2101), so there is one process.
  - 2. The report can name which screenshot is wrong, and the count of reports per screenshot is visible to the publisher only.
  - 3. When upheld, the listing is paused for new installs until the media is corrected, because the description is the product here.
  - 4. Existing installs are unaffected.
  - 5. A corrected listing returns to review and comes back with the corrected media, with the change recorded in the update history.
  - 6. The reporter is told the outcome through the existing report status, without seeing the publisher's explanation.
  - 7. Repeated upheld misrepresentation reports count toward the publisher standing rules (MKT-200).
- **Data:** per media report counts and outcomes.
- **API and events:** none.
- **UI:** a report action on each media item.
- **Repo placement:** marketplace reports, media.
- **Dependencies:** MKT-2700, MKT-2101.
- **Acceptance:**
  - [ ] One report process.
  - [ ] Paused installs when upheld.
  - [ ] Existing installs untouched.
  - [ ] Correction goes back through review.
- **Test plan:** integration (report, uphold, correct), permission test (counts visible to publisher only).
- **Sources:** our design.
- **Baseline:** `[ ]` no media reporting.
- **Arabic and RTL:** Report labels translated; media keeps its own direction.

### MKT-2705 Media and the offline cache

- **Parent / sub-features:** child of MKT-2700, children MKT-2705.1 (cached), MKT-2705.2 (weight), MKT-2705.3 (limits)
- **What it does:** Decides which media a cached listing keeps, so browsing offline works without filling a device with images.
- **Rules and edge cases:**
  - 1. Caching a listing keeps the cover image and the first two screenshots, and drops recordings.
  - 2. Cached media is capped at 2 MB per item and 20 MB for the whole cached catalog.
  - 3. A dropped screenshot shows a placeholder in the offline listing naming the file that was not cached.
  - 4. The cache evicts the least recently viewed cached listing's media first when it reaches its cap.
  - 5. Media caching never blocks browsing; a listing renders with placeholders while images load.
  - 6. The cached media is served only to the same device that cached it, from local storage.
  - 7. A listing whose media changed is re-fetched on the next online visit, and the offline copy keeps its own cache date.
- **Data:** cache manifest per item.
- **API and events:** none.
- **UI:** placeholders in offline listings.
- **Repo placement:** offline cache, media.
- **Dependencies:** MKT-2700, MKT-900.
- **Acceptance:**
  - [ ] Cover and two screenshots cached, recordings dropped.
  - [ ] Per item and total caps.
  - [ ] Least recently viewed evicted first.
  - [ ] Placeholders name what is missing.
- **Test plan:** offline test (browse a cached listing), unit (eviction order).
- **Sources:** our design.
- **Baseline:** `[ ]` no media caching.
- **Arabic and RTL:** Placeholder text translated; the offline listing mirrors.

### MKT-2706 What a screenshot does not promise

- **Parent / sub-features:** child of MKT-2700, children MKT-2706.1 (scope), MKT-2706.2 (wording), MKT-2706.3 (review)
- **What it does:** States that a screenshot shows one view of an item, not every page, width or data set, so nobody installs expecting exactly that picture.
- **Rules and edge cases:**
  - 1. A one line note under the media strip says screenshots show the item on the publisher's own page and data.
  - 2. No caption claims a screenshot is a preview of the user's workspace.
  - 3. Where a screenshot was made with sample data, the caption says so.
  - 4. A recording's description says it was captured on one device width and does not imply behaviour at other widths.
  - 5. The note is never a modal and appears once per listing.
  - 6. Wording is checked against the prohibited claims list used in this folder, including performance claims.
  - 7. The note appears before the media strip in reading order, so a screen reader user hears it first.
- **Data:** note text.
- **API and events:** none.
- **UI:** one line above the media strip.
- **Repo placement:** listing page, strings file.
- **Dependencies:** MKT-2700.
- **Acceptance:**
  - [ ] Note above the media strip.
  - [ ] Sample data stated when used.
  - [ ] No preview or performance claim.
  - [ ] Appears once.
- **Test plan:** copy review, a11y reading order check.
- **Sources:** our design.
- **Baseline:** `[ ]` no note.
- **Arabic and RTL:** Note translated with the same scope; no claim is strengthened in translation.
