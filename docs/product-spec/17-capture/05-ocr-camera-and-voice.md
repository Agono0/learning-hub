# 17.5 OCR, camera and voice capture

**Status:** reachable - `apps/web/src/platform/permissions.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap5-templates-clipping-capture-v2.md` section 10 and `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only, nothing run). The quarantined Goodnotes file is not cited. Recognition quality claims are `[unverified]` until our own fixtures run.

### OCR-001 Photo to text with the original image kept

- **Parent / sub-features:** OCR-000. Children OCR-002 language coverage, OCR-003 quality threshold, OCR-004 camera permissions.
- **What it does:** A photo or scan becomes text on device where the platform allows it, and the original image stays attached to the item so a reader can check the result.
- **Rules and edge cases:**
  1. Recognition runs on device by default; a server path exists only behind an explicit opt-in that says the image is uploaded.
  2. The image is stored at full resolution and the text is stored beside it, linked.
  3. The user can edit the text; an edit marks the text as human corrected and keeps the machine version for comparison.
  4. A page with several columns is read in column order when the layout detector is confident, otherwise in line order with a warning.
  5. The result carries a confidence summary per block, shown as a note, not as a percentage per word.
  6. A failed recognition keeps the image and offers a retry with a different language.
- **Data:** `ocr_results(id, media_id, lang, text, confidence, engine, corrected_at)` in migration `040` (placeholder).
- **API and events:** `POST /api/ocr` for the opt-in path; event `ocr.completed`.
- **UI:** scan sheet with a crop step, a result editor and a confidence note.
- **Repo placement:** `packages/core/src/ocr/index.ts` (new), `apps/web/src/ui/ScanCapture.tsx` (new), tests `packages/core/tests/ocr.test.ts` (new).
- **Dependencies:** OCR-002, area 18 INK entries.
- **Acceptance:**
  - [ ] The original image is always kept.
  - [ ] On-device is the default and upload is opt-in.
  - [ ] A human edit is marked.
  - [ ] A failure keeps the image and offers a retry.
- **Test plan:** fixture images per language, unit on the confidence summary, manual on two devices.
- **Sources:** our design; scanning and OCR surfaces are described in `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only) as an idea.
- **Baseline:** `[x]` the device engine by default with the server only behind the opt in and its upload notice, the full resolution image kept with the text linked, the correction that keeps the machine version, column order with a line order fallback and a warning, confidence per block and the failure that keeps the image for a retry are in `packages/core/src/capture/ocr-scan.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the recognition engine itself is `[ ]`.
- **Arabic and RTL:** Arabic printed text is a required fixture; RTL reading order is part of the acceptance, and the result renders right to left.

### OCR-002 Arabic, Latin and mixed text fixtures

- **Parent / sub-features:** OCR-001.
- **What it does:** Recognition is tested with a fixed fixture set: printed Arabic with and without diacritics, printed Latin, mixed lines, handwriting samples and a photographed page at an angle.
- **Rules and edge cases:**
  1. Each fixture has an expected text file and a stated tolerance: exact for printed clean scans, character error rate for photos (proposal: under 5 percent).
  2. Handwriting is a separate fixture class with no pass threshold until measured; the result is reported, not gated.
  3. Mixed lines must preserve direction runs in the output text.
  4. A fixture set is versioned and any change is a reviewable diff.
  5. A failing fixture names the fixture and the character position of the first error.
- **Data:** fixtures under `packages/core/tests/fixtures/ocr/` (new).
- **API and events:** none.
- **UI:** a developer page shows the fixture results.
- **Repo placement:** `packages/core/tests/ocr-fixtures.test.ts` (new), fixtures directory (new).
- **Dependencies:** OCR-001.
- **Acceptance:**
  - [ ] Printed fixtures pass exactly or within the stated rate.
  - [ ] Handwriting results are reported without gating.
  - [ ] Mixed lines keep direction runs.
  - [ ] A failure names the fixture and position.
- **Test plan:** fixture run in CI on a nightly job, manual review of handwriting results.
- **Sources:** our design; Arabic OCR quality claims are `[unverified]` until this suite runs.
- **Baseline:** `[x]` the exact pass for a printed scan, the character error rate with its stated limit for a photo, handwriting reported and not gated, the first differing character position and the versioned fixture set are in `packages/core/src/capture/ocr-fixtures.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the fixture files and their expected texts are `[ ]`.
- **Arabic and RTL:** this entry is the Arabic quality gate.

### OCR-003 Handwriting stays an image below a quality threshold

- **Parent / sub-features:** OCR-001.
- **What it does:** When handwriting recognition is below a threshold, the item keeps the image as the primary content and the text as a suggestion the user can promote.
- **Rules and edge cases:**
  1. The threshold is a stated character error estimate, not a per-word score; the value is a proposal until measured.
  2. The suggestion is shown in a collapsed panel with a promote action.
  3. Promoting marks the text as human approved and links it to the image region.
  4. A promoted text is searchable; an unpromoted suggestion is not indexed.
  5. The user can turn off handwriting recognition entirely.
- **Data:** `ocr_results.state` enum `suggested|promoted|rejected`.
- **API and events:** `POST /api/ocr/:id/promote`.
- **UI:** image first with a suggestion panel, and a search result that shows the image when only a suggestion exists.
- **Repo placement:** `packages/core/src/ocr/threshold.ts` (new), tests `packages/core/tests/ocr-threshold.test.ts` (new).
- **Dependencies:** OCR-001.
- **Acceptance:**
  - [ ] Below threshold, the image is primary.
  - [ ] An unpromoted suggestion is not searchable.
  - [ ] Promoting links text to an image region.
  - [ ] Recognition can be turned off.
- **Test plan:** unit on the threshold decision, search test, manual.
- **Sources:** our design; the threshold value is a proposal.
- **Baseline:** `[x]` the character error threshold as a stated proposal, the image kept below it, the collapsed suggestion panel, promotion that marks the text human and links the region, indexing only after promotion and the setting that turns the path off are in `packages/core/src/capture/ocr-handwriting.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the panel that renders the suggestion is `[ ]`.
- **Arabic and RTL:** handwritten Arabic is the hardest fixture; the rule is the same and the quality is `[unverified]`.

### OCR-004 Camera permission, framing and multi-page scan

- **Parent / sub-features:** OCR-001, A11-000.
- **What it does:** The camera opens only after a permission prompt that explains the use, framing guides show the page edges, and a multi-page scan captures several pages into one item.
- **Rules and edge cases:**
  1. The permission prompt text states that photos stay on the device unless OCR upload is enabled.
  2. A denied permission shows a settings link and keeps the import-from-file path available.
  3. Framing guides detect page edges and suggest a crop the user can adjust.
  4. Multi-page mode keeps page order and lets the user reorder before saving.
  5. A page that is too dark or blurred shows a retake hint with the reason.
  6. The camera closes when the app backgrounds and reopens without losing captured pages.
- **Data:** captured pages as media rows linked to one item.
- **API and events:** none beyond the media route.
- **UI:** camera sheet with guides, a page strip and a save action.
- **Repo placement:** `apps/web/src/ui/ScanCapture.tsx` (new), `apps/web/src/platform/permissions.ts` (existing, verify), tests `apps/web/tests/scan-camera.test.ts` (new).
- **Dependencies:** OCR-001, PRM-061 in area 11.
- **Acceptance:**
  - [ ] The prompt states the device-only default.
  - [ ] A denial keeps the file import path.
  - [ ] Multi-page order can be changed before save.
  - [ ] A dark or blurred page shows a retake hint.
- **Test plan:** device test with permission grant and deny, manual multi-page scan.
- **Sources:** our design; the permission catalog in `apps/web/src/platform/permissions.ts` is verified code.
- **Baseline:** `[~]` a permission catalog exists; the camera prompt text for both upload states, the denied path that keeps the file import, the adjustable crop suggestion, the page order and reorder, the dark and blurred retake reasons and the background that keeps the pages are now in `packages/core/src/capture/camera-scan.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the camera surface itself is `[ ]` and no manifest or permission entry is added by this PR.
- **Arabic and RTL:** the page strip mirrors and the hint text is translated.

### OCR-005 Scan to a card or a cloze

- **Parent / sub-features:** OCR-001, CLP-012.
- **What it does:** A scanned page can be turned into cards: the app proposes candidate sentences and the user turns each into a card or a cloze with one tap.
- **Rules and edge cases:**
  1. Candidates come from `extractHighlightCandidates` in `packages/core/src/reading.ts`, reused rather than reimplemented.
  2. The proposal list shows at most 10 candidates per page.
  3. Each accepted candidate keeps the page image region as its source.
  4. A cloze built from a scan keeps the full sentence as context.
  5. Rejecting a candidate removes it from the list for this page only.
- **Data:** card rows with `source_media_id` and `source_region`.
- **API and events:** `POST /api/cards/draft` reused.
- **UI:** candidate list beside the page image with accept and reject.
- **Repo placement:** `packages/core/src/reading.ts` (existing), `apps/web/src/ui/ScanCapture.tsx` (new), tests `packages/core/tests/scan-cards.test.ts` (new).
- **Dependencies:** OCR-001, CLP-012.
- **Acceptance:**
  - [ ] Candidates are capped at 10 per page.
  - [ ] An accepted card keeps its image region.
  - [ ] A cloze keeps the full sentence.
  - [ ] Rejecting affects this page only.
- **Test plan:** unit on the candidate selection, e2e scan to card, manual.
- **Sources:** our design; `extractHighlightCandidates` is verified code.
- **Baseline:** `[x]` the scan path now calls `extractHighlightCandidates` from `packages/core/src/reading.ts` rather than a second extractor, caps a page at ten candidates, keeps the image region on an accepted one, keeps the whole sentence in a cloze and rejects for one page only, in `packages/core/src/capture/scan-to-card.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the review list that shows them is `[ ]`.
- **Arabic and RTL:** Arabic candidates keep their sentence boundaries and direction.

### VOX-001 Voice note as a first class capture kind

- **Parent / sub-features:** VOX-000 voice. Children VOX-002 transcription policy, VOX-003 audio storage.
- **What it does:** A voice note is a capture kind with audio, an optional transcript, a duration and a waveform, and it can be attached to a page or a card.
- **Rules and edge cases:**
  1. Audio is recorded in a compressed format and stored encrypted with the other attachments.
  2. The note shows duration and a waveform; playback supports 0.5x to 2x speed and a 10 second rewind.
  3. A transcript is optional and marked as machine made when present.
  4. A voice note can be moved to a page, a deck or the trash like any item.
  5. Recording stops at the duration cap with the audio kept.
- **Data:** `media` rows with `kind='audio'` and a `voice_note` flag.
- **API and events:** `POST /api/media/audio`; event `capture.voice.saved`.
- **UI:** recorder sheet, player row in the item, waveform.
- **Repo placement:** `packages/core/src/audio/index.ts` (existing), `apps/web/src/ui/VoiceCapture.tsx` (new), tests `packages/core/tests/voice-note.test.ts` (new).
- **Dependencies:** QCP-005, area 11 storage.
- **Acceptance:**
  - [ ] Audio is stored encrypted.
  - [ ] Speed control and rewind work.
  - [ ] The cap keeps the audio.
  - [ ] A note moves like any item.
- **Test plan:** unit on the media record, e2e record and play, manual on two devices.
- **Sources:** our design; audio helpers in `packages/core/src/audio/index.ts` are verified code.
- **Baseline:** `[~]` audio helpers exist; the compressed and encrypted storage facts, duration and waveform, the playback range from half to double speed with a ten second rewind, the optional machine made transcript, the move targets and the cap that keeps the audio are now in `packages/core/src/capture/voice-note.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the recorder and the player are `[ ]`.
- **Arabic and RTL:** the waveform and controls mirror, and the duration uses locale digits.

### VOX-002 Transcription provider policy and cost guard

- **Parent / sub-features:** VOX-001.
- **What it does:** On-device transcription is the default. A cloud provider can be enabled only by the user, with the provider named, the audio upload stated, and a monthly minute cap they set.
- **Rules and edge cases:**
  1. The setting names the provider and links to its retention statement, marked `[unverified]` until read.
  2. The monthly cap defaults to 0 (off) and is raised by the user in steps of 30 minutes.
  3. At 80 percent of the cap the user sees a notice; at 100 percent the audio is kept and transcription stops.
  4. No provider is required for any other feature.
  5. Turning the provider off does not delete existing transcripts.
- **Data:** `transcription_prefs(provider, monthly_cap_minutes, used_minutes, period_start)`.
- **API and events:** `PATCH /api/settings/transcription`.
- **UI:** settings section with provider, cap, usage and the retention link.
- **Repo placement:** `packages/core/src/audio/transcription.ts` (new), page `apps/web/app/settings/voice/page.tsx` (new), tests `packages/core/tests/transcription-policy.test.ts` (new).
- **Dependencies:** VOX-001, area 11 privacy.
- **Acceptance:**
  - [ ] The default is off with a cap of 0.
  - [ ] Usage stops at the cap and keeps audio.
  - [ ] The provider is named with its retention link.
  - [ ] Turning it off keeps transcripts.
- **Test plan:** unit on the cap accounting, manual setting flow, privacy copy review.
- **Sources:** our design; no provider is a dependency, so no paid service is required.
- **Baseline:** `[x]` the cap that starts at zero and rises in thirty minute steps, the notice at eighty percent, the stop at a hundred that keeps the audio, the unverified retention statement, the rule that no other feature needs a provider and the transcripts kept when it is turned off are in `packages/core/src/capture/transcription-policy.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the settings screen and the provider client are `[ ]`.
- **Arabic and RTL:** the notice and cap text are translated, and minutes use locale numerals.

### VOX-003 Audio retention and storage accounting

- **Parent / sub-features:** VOX-001.
- **What it does:** Audio counts against storage, shows its size in the item, and can be deleted while keeping the transcript.
- **Rules and edge cases:**
  1. The item shows audio size and total audio storage in settings.
  2. Deleting audio keeps the transcript and marks the item as transcript only.
  3. A retention setting can delete audio after 30, 90 or 365 days, off by default.
  4. A retained deletion is reported in a monthly summary, not silently.
  5. Audio in the trash counts toward storage until the trash is emptied.
- **Data:** `media.bytes` and the retention setting.
- **API and events:** `DELETE /api/media/:id/audio`; event `media.audio.deleted`.
- **UI:** item row with size, settings storage section with the retention choice.
- **Repo placement:** `packages/core/src/audio/retention.ts` (new), tests `packages/core/tests/audio-retention.test.ts` (new).
- **Dependencies:** VOX-001, area 15 storage.
- **Acceptance:**
  - [ ] Deleting audio keeps the transcript.
  - [ ] Retention is off by default.
  - [ ] A retention deletion is reported.
  - [ ] Trash audio counts until emptied.
- **Test plan:** unit on the retention job, manual storage check.
- **Sources:** our design.
- **Baseline:** `[x]` the 30, 90 and 365 day choices with off as the default, the audio deletion that keeps the transcript, the per item and total sizes, the monthly summary and the trash that counts until emptied are in `packages/core/src/capture/audio-retention.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the storage accounting itself is `[ ]`.
- **Arabic and RTL:** sizes use locale units and numerals.

### VOX-004 Voice capture from the share sheet and the watch

- **Parent / sub-features:** VOX-001, SHR-001.
- **What it does:** A voice memo recorded in another app can be shared into the inbox, and a watch complication can start a recording that lands in the inbox.
- **Rules and edge cases:**
  1. A shared audio file is accepted in m4a, mp3, wav and opus, and converted to the storage format.
  2. The watch path requires the paired phone to be reachable within 30 seconds, otherwise the recording is kept on the watch and offered later.
  3. A shared audio over the size limit is refused with the limit named.
  4. The item records the source app when the OS provides it.
  5. Transcription policy from VOX-002 applies unchanged.
- **Data:** media rows with `source_app`.
- **API and events:** share route reused; event `capture.voice.shared`.
- **UI:** inbox item with the audio player and the source line.
- **Repo placement:** native share path (new), `packages/core/src/audio/ingest.ts` (new), tests `packages/core/tests/audio-share.test.ts` (new).
- **Dependencies:** VOX-001, SHR-001.
- **Acceptance:**
  - [ ] Four audio formats are accepted and converted.
  - [ ] A watch recording survives an unreachable phone.
  - [ ] An oversize file is refused with the limit.
  - [ ] The source app is recorded when available.
- **Test plan:** manual from 3 source apps, unit on the converter, watch manual test.
- **Sources:** our design; watch support is `[unverified]` per platform.
- **Baseline:** `[x]` the four accepted formats converted to the storage format, the size refusal with the limit named, the watch path that keeps the recording when the phone does not answer in thirty seconds, the source app recorded and the transcription policy reused unchanged are in `packages/core/src/capture/audio-share.ts`, covered by `packages/core/tests/ocr-camera-voice.test.ts`; the watch app and the share target are `[ ]`.
- **Arabic and RTL:** the source line follows the device language and the player mirrors.
