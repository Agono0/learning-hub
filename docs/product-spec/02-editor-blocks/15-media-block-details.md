# 02.15 Media block details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (media block concepts, verified where cited).

These entries cover media block runtime behavior beyond their settings panels (BLK-140 to BLK-149 own settings and states; BLK-053 family owns the short entries). Upload mechanics are shared with database files (DBS-225, DBS-226) and paste (BLK-216).

### BLK-258 Image block flows

- **Parent / sub-features:** BLK-053, BLK-140. Children: BLK-216 (paste path), BLK-265 (upload).
- **What it does:** images in pages: insert, resize, align, caption, replace.
- **Rules and edge cases:**
  1. Insert paths: upload, paste (BLK-216), drag onto the page, or remote URL (BLK-213 rule 2) (proposal; all four end at the same block).
  2. Resize by edge handles in preset steps (25%, 50%, 75%, 100% of content width) with free drag snapping to the steps (proposal).
  3. Alignment: inline-start, center, inline-end at widths under 100% (proposal).
  4. Replace keeps the block, caption, alt text and size, swapping only the image (proposal; replace is not delete-plus-insert).
  5. Click opens the lightbox with the caption and alt text visible (proposal).
- **Data:** image block `{ assetId | url, widthPct, align, caption?, alt? }` (proposal shape).
- **API and events:** upload per BLK-265.
- **UI:** handles, alignment controls, lightbox.
- **Repo placement:** web `apps/web/src/components/editor/ImageBlock.tsx` (new), core block module (new), tests (new).
- **Dependencies:** BLK-053, BLK-140, BLK-213, BLK-216, BLK-265.
- **Acceptance:**
  - [ ] Replace-preserves-settings tested.
  - [ ] Resize steps and snap tested (visual).
- **Test plan:** UI; visual.
- **Sources:** image block per BLK-034 and BLK-053 (short entries, authority LANES and parent); flow details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** alignment names follow direction (inline-start is right in RTL); the lightbox mirrors.

### BLK-259 Image load states and failures

- **Parent / sub-features:** BLK-258. Children: none.
- **What it does:** loading, error and offline states for images.
- **Rules and edge cases:**
  1. Loading: a placeholder with the image's aspect ratio (stored at upload) prevents layout shift (proposal).
  2. Failure: a broken-image state with retry; the caption and alt text remain visible (proposal; the text is the accessible fallback, BLK-264).
  3. Remote images that fail are offered "download a copy into the workspace" (proposal; fixes link rot for important images, user-initiated only).
  4. Offline: cached images show; uncached show the offline variant of the failure state (08-sync lane cache, coordinate).
  5. Failure telemetry records the URL host only, never the full URL (proposal; URLs can carry tokens).
- **Data:** aspect ratio on the block (proposal).
- **API and events:** none.
- **UI:** placeholder, error, retry, download-copy action.
- **Repo placement:** as BLK-258.
- **Dependencies:** BLK-258, BLK-264, 08-lane cache entries.
- **Acceptance:**
  - [ ] No-layout-shift placeholder tested (aspect fixture).
  - [ ] Telemetry host-only rule tested.
- **Test plan:** UI; unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** error text localizes.

### BLK-260 Video block flows

- **Parent / sub-features:** BLK-055, BLK-145. Children: BLK-147 (embed variant).
- **What it does:** uploaded video and embedded video in pages.
- **Rules and edge cases:**
  1. Uploaded video plays in an inline player with standard controls; no autoplay, ever (proposal).
  2. Embed URLs (video platforms) render through the embed sandbox (BLK-267); a URL that is both a known embed and a direct file prefers the embed (proposal).
  3. Poster frame: first frame by default, replaceable with an image upload (proposal).
  4. Size limits per BLK-145's settings; oversize refusal happens at upload start (pre-check by file size, proposal).
  5. Playback position is not persisted in v1 (proposal, recorded).
- **Data:** video block `{ assetId | url, posterAssetId? }`.
- **API and events:** upload per BLK-265.
- **UI:** inline player, poster picker.
- **Repo placement:** web `apps/web/src/components/editor/VideoBlock.tsx` (new), tests (new).
- **Dependencies:** BLK-055, BLK-145, BLK-147, BLK-265, BLK-267.
- **Acceptance:**
  - [ ] No-autoplay asserted.
  - [ ] Pre-upload size refusal tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** player controls follow the platform; block layout mirrors.

### BLK-261 Audio block flows

- **Parent / sub-features:** BLK-145, BLK-180 (recording source). Children: none.
- **What it does:** audio files and recordings in pages.
- **Rules and edge cases:**
  1. Sources: upload, the recording block (BLK-180), or remote URL (proposal).
  2. The player shows waveform when the asset has one computed, else a plain progress bar (proposal; waveform computation is a background job, `unknown` infra, coordinate).
  3. Playback speed control (0.5x to 2x) is built in (proposal; lectures are a core use).
  4. Position persists per user per asset for uploads (proposal; lectures resume; remote URLs do not persist).
  5. Transcription is an LRN/AI lane concern (09 lane, opt-in); the block shows a transcript slot when one exists (proposal, coordinate).
- **Data:** audio block `{ assetId | url }`; position stored per user (local or sync lane storage, `unknown`).
- **API and events:** none new.
- **UI:** player with speed control, transcript slot.
- **Repo placement:** web `apps/web/src/components/editor/AudioBlock.tsx` (new), tests (new).
- **Dependencies:** BLK-145, BLK-180, BLK-265, 09-lane AI entries.
- **Acceptance:**
  - [ ] Speed control and position persistence tested.
  - [ ] Transcript slot presence tested with and without transcript.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** player mirrors; speed labels localize.

### BLK-262 File attachment flows

- **Parent / sub-features:** BLK-148. Children: BLK-265.
- **What it does:** generic file blocks: download, preview where possible, replace.
- **Rules and edge cases:**
  1. The block shows name, size, type icon and a download action (proposal).
  2. Preview exists for PDF (BLK-263), images (becomes an image block instead, BLK-216 rule 3 pattern), and plain text (first 100 lines inline, proposal); other types download only.
  3. Replace keeps the block and its caption, swaps the file (BLK-258 rule 4 pattern).
  4. Download uses the original filename (proposal); duplicate names get a suffix from the platform, not from us.
  5. Dangerous types (executables and script-like types, list as data) download with a confirm naming the type (proposal).
- **Data:** file block `{ assetId, filename, size, contentType }`.
- **API and events:** download through the asset route (BLK-265).
- **UI:** file card, confirm dialog.
- **Repo placement:** web `apps/web/src/components/editor/FileBlock.tsx` (new), core type list (new), tests (new).
- **Dependencies:** BLK-148, BLK-216, BLK-263, BLK-265.
- **Acceptance:**
  - [ ] Preview matrix per type tested.
  - [ ] Dangerous-type confirm tested.
- **Test plan:** UI; unit for the type list.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** filenames `dir="auto"`; the card mirrors.

### BLK-263 PDF block flows

- **Parent / sub-features:** BLK-146. Children: BLK-114 (print).
- **What it does:** inline PDF viewing with page navigation.
- **Rules and edge cases:**
  1. The viewer paginates with continuous scroll and a page indicator; jumping to a page by number is supported (proposal).
  2. Text selection and copy work inside the viewer (proposal; a PDF you cannot quote is a picture).
  3. The viewer lazy-renders pages near the viewport (proposal; large PDFs must not freeze the page, BLK-115 budget).
  4. Print of the page prints the PDF's current page as an image placeholder with a "PDF attached: <name>" note; the full PDF prints from its own viewer print action (proposal; BLK-114 coordinate).
  5. A corrupt or encrypted PDF shows the file-block fallback with the reason (BLK-262, proposal).
- **Data:** as BLK-262 with content type PDF.
- **API and events:** none.
- **UI:** viewer toolbar (page, zoom, print, download).
- **Repo placement:** web `apps/web/src/components/editor/PdfBlock.tsx` (new), tests (new).
- **Dependencies:** BLK-114, BLK-115, BLK-146, BLK-262.
- **Acceptance:**
  - [ ] Large-PDF lazy render performance test.
  - [ ] Encrypted-PDF fallback tested.
- **Test plan:** UI; performance.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic PDFs render as the PDF is (content direction is the document's); the toolbar mirrors.

### BLK-264 Captions and alt text rules

- **Parent / sub-features:** BLK-140 family. Children: BLK-107 (accessibility contract).
- **What it does:** every media block's text companions: caption for everyone, alt text for assistive tech.
- **Rules and edge cases:**
  1. Alt text is a first-class field on image and video blocks, editable from the block menu and shown in the lightbox (BLK-258 rule 5, pinned).
  2. Missing alt text marks the block with an accessibility hint in the block menu (not a banner; a hint, proposal) and lists in an accessibility audit surface (v2, recorded).
  3. Captions are rich text lite (marks and links, no mentions, proposal) and render under the block.
  4. Export writes captions as the Markdown caption convention (italic line after the image) and alt text as the image's alt attribute (BLK-160 mapping).
  5. Neither caption nor alt text is auto-generated in v1 (AI-generated alt text is 09 lane, opt-in, v2, recorded).
- **Data:** `caption`, `alt` fields on media blocks.
- **API and events:** none.
- **UI:** caption field, alt field, hint in block menu.
- **Repo placement:** core block modules (new), web fields (new), tests (new).
- **Dependencies:** BLK-107, BLK-140, BLK-160, BLK-258.
- **Acceptance:**
  - [ ] Alt presence in lightbox and export tested.
  - [ ] Hint-not-banner presentation tested.
- **Test plan:** unit; UI.
- **Sources:** proposal; grounded on BLK-107's contract.
- **Baseline:** [ ] new.
- **Arabic and RTL:** captions follow per-block direction; alt text is read by assistive tech in the page's language context.

### BLK-265 Media upload pipeline

- **Parent / sub-features:** BLK-053 family. Children: BLK-216, BLK-258 to BLK-263, DBS-225, DBS-226.
- **What it does:** one upload path for every media and file insert: validation, progress, resumability, storage.
- **Rules and edge cases:**
  1. Single pipeline shared by editor blocks and database file properties (proposal; the owner of the core upload module is the 03 lane's storage work, `unknown` until assigned; the editor consumes it).
  2. Validation at start: type allowlist and size limit (limits per settings, `unknown` until settings entries land; the pipeline takes them as config).
  3. Progress per file with cancel; parallel uploads cap at 3 (proposal).
  4. Interrupted uploads resume where the platform supports resumable uploads, else restart with a notice (proposal).
  5. Storage is the workspace's asset storage (self-host, `packages/db` anchor for records; blob storage backend is deployment config, proposal); assets are content-addressed so duplicates store once (proposal).
  6. Every asset record carries uploader, size, type, hash and creation time (proposal; the audit and quota surfaces build on it).
- **Data:** `assets` table (new migration, number assigned at implementation).
- **API and events:** upload and download routes (proposal `POST /api/assets`, `GET /api/assets/<id>`); progress events client-side.
- **UI:** progress indicators, cancel.
- **Repo placement:** web `apps/web/src/lib/upload.ts` (new), server route (new), db repo `packages/db/src/repos/assets.ts` (new), tests (new).
- **Dependencies:** BLK-053, BLK-216, DBS-225, DBS-226, `packages/db/src/schema.ts` (verified anchor).
- **Acceptance:**
  - [ ] Content-addressed dedupe tested.
  - [ ] Resume and cancel tested with a fake slow network.
  - [ ] Type and size refusal at start tested.
- **Test plan:** unit; integration with a fake network.
- **Sources:** proposal; grounded on the consuming entries.
- **Baseline:** [ ] new.
- **Arabic and RTL:** progress UI localizes.

### BLK-266 Media export and print behavior

- **Parent / sub-features:** BLK-053 family. Children: BLK-160, BLK-114, DBS-176.
- **What it does:** what media becomes in Markdown export, workspace export and print.
- **Rules and edge cases:**
  1. Markdown export writes standard image and link syntax with the asset file exported alongside (DBS-176 family bundle rules); remote URLs export as-is (proposal).
  2. Workspace export includes the asset files (DBS-176 family; the export is worthless without them, proposal pinned).
  3. Print renders images at their block width; video, audio and file blocks print as a card with name, type and size (BLK-114 stylesheet, proposal).
  4. Alt text and captions follow BLK-264's export rules in every format.
  5. An export where an asset fails to download marks the placeholder with "asset unavailable" and lists it in the export report (DBS-177 report pattern, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** export report entries.
- **Repo placement:** exporter cases in BLK-160's module and the DBS-176 exporter; print in BLK-114's stylesheet; fixtures (new).
- **Dependencies:** BLK-114, BLK-160, BLK-264, DBS-176, DBS-177.
- **Acceptance:**
  - [ ] Bundle completeness test (every referenced asset in the export).
  - [ ] Print cards tested visually.
- **Test plan:** fixtures; visual.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** print cards mirror.

### BLK-267 Embed block runtime

- **Parent / sub-features:** BLK-055, BLK-147. Children: BLK-260 rule 2.
- **What it does:** third-party embeds: sandboxing, lazy loading, fallbacks.
- **Rules and edge cases:**
  1. Embeds render in a sandboxed iframe (`sandbox` attribute with the minimal tokens per provider, as data, proposal) with no same-origin access.
  2. Embeds lazy-load: the iframe mounts when within one viewport of visibility, with a static placeholder before (proposal; BLK-115 budget).
  3. The allowlist of embed providers is data in core with per-provider URL patterns and sandbox tokens (proposal; unknown providers paste as bookmark cards, BLK-213 rule 3 pattern).
  4. A failed embed (blocked, 404, network) shows the bookmark-card fallback with the URL (proposal).
  5. Embeds never load on public shared pages without a click-to-load consent (proposal; third-party embeds phone home, and a public reader did not choose that).
- **Data:** embed block `{ url, provider }`; provider registry as core data.
- **API and events:** none.
- **UI:** placeholder, consent screen, fallback card.
- **Repo placement:** core provider registry `packages/core/src/blocks/embeds.ts` (new), web runtime (new), tests (new).
- **Acceptance:**
  - [ ] Sandbox attributes per provider tested.
  - [ ] Click-to-load on public pages tested.
  - [ ] Fallback path tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] partial. One provider list, `packages/core/src/embeds/hosts.ts` (KNW-350), decides what may be framed: https only, strict per-provider ids, sandbox tokens, and the `frame-src` origins; `blocks/embeds.ts` reads it and keeps no list of its own. The live preview draws an allowlisted address as a sandboxed, lazy, no-referrer frame (`renderers/EmbedBlock.tsx`), draws any other address as a link card, and asks for an address when the block has none. A public page prints a link and never a frame; print shows provider and address. Render tests, not run in a browser. Not built: viewport lazy-mount placeholder, failed-embed fallback, click-to-load consent, the real CSP header. Rule 1 differs: the player tokens include `allow-same-origin`, which the listed players need. No acceptance box ticked.
- **Arabic and RTL:** placeholders and consent text localize and mirror.
