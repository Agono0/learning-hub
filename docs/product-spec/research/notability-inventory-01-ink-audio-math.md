> EVIDENCE: Notability, docs only. Arabic and Hebrew appear in the transcription list, not in handwriting recognition. Other RTL unknown. Vendor no-training is policy, not verified privacy. Overlap with Goodnotes earns zero credit. Terms are not an open license, and no source-code license is claimed. Goodnotes terms observed: https://www.goodnotes.com/terms-and-conditions

# Learning Hub research: Notability chunk 1 — Ink model, audio-anchored notes, transcription, math conversion, import/export, organization

Family (b) ink/OCR/PDF-annotation wave, product 2. Format per the 1:26:03 rule: source-stated behavior only (nothing tested by me), parameters/limits/edge cases per feature, design and acceptance criteria separated and non-authoritative. First Notability chunk in my holdings; distinctness against other workers' files is unverified (no ink-family chunks named in the peer index I saw).

## 1. Provenance and source state

- License check: Notability is proprietary commercial software by Ginger Labs (free Starter plan, Lite/Plus/Pro subscriptions, Classic one-time purchase, per the official FAQ). No open-source license found. Docs-only research. [V]
- Sources: 10 official pages (support.gingerlabs.com help center, notability.com FAQ). No version pin available; retrieved 2026-11-29. Several help articles display "Updated this week" at fetch time. No page returned an error. [V][D]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (audio, transcripts, conversion, getting-started, FAQ): 01:26:52.964–01:26:53.135 (0.17 s, 5p). Batch 2 (sharing, folders, shapes, importing, eraser): 01:27:02.450–01:27:02.567 (0.12 s, 5p). [V]
- Nothing was tested in a running app.

## 2. Audio recording anchored to annotations (Notability's signature mechanic)

Source-stated behavior:

- Bidirectional anchoring: recordings are linked to annotations; during playback, tapping any word, sketch, or photo in the note jumps to the moment in the recording when it was created. Annotations added while playing back are also synced into the recording. This is the inverse interaction of Goodnotes' Note Replay (which replays strokes along the timeline); Notability's tap-to-jump works from any annotation object, not only ink. [V — audio article]
- Recording: toolbar record button starts with an input meter and timer; the Library record button creates a new note and starts recording instantly. Recommended to start a new recording after 1 hour because recordings "may split into 1-hour segments". [V]
- Playback: dedicated playback mode; Hand tool tap-to-jump; a scrub circle that slows scrolling speed as it drags; 10-second rewind/fast-forward; playback speeds 0.7x, 1x, 1.25x, 1.5x, 2x. [V]
- Editing: per-clip trim (drag black bars), Split into separately editable portions, Merge multiple recordings into one (not available on Notability Cloud; imported audio cannot be merged), rename (rename available on Notability Cloud only per the article), delete. [V]
- Fine-tuning: frequency adjustment plus a Voice Boost slider to amplify voices recorded from a distance. [V]
- Importing audio: MP4s and voice memos can be imported (share from the source iOS app into Notability); content added to the note while playing imported audio syncs to that recording. [V]
- Exporting audio: two routes — PDF format with the Recordings toggle on (produces a .zip containing the recordings), or Note format (.note includes recordings). [V]

Edge cases:

- The 1-hour split is a recommendation, not a hard cap; behavior of auto-split segments is not further specified [U].
- Merge/rename feature availability differs between classic sync and Notability Cloud, per-article. [V]

## 3. Audio Transcripts

Source-stated behavior:

- Timestamped transcript text of recordings; view per recording; Copy All Transcripts then paste inside or outside Notability. Live Transcripts (Pro) generate in real time while recording. [V — transcripts article]
- Access model: unlimited transcripts are a Notability Plus (subscription) feature; processing requires an internet connection; a stuck "Processing" state is remedied by disabling Safe Mode; transcription can be toggled off in Settings > AI Customization. [V]
- Privacy commitments stated on the page: no human access/listening beyond automated transcription, no sharing with third parties without consent except legal obligation, no use of data to train AI models. [V]
- Quality guidance stated: transcribes well for high-quality audio, lectures, single-speaker, single-language; poorly for low-quality audio, movie/theater audio, multi-speaker, mixed-language. [V]
- Regional unavailability: China Mainland, Hong Kong, Macau. [V]
- Transcription language list on the page (~100 languages) includes Arabic and Hebrew. [V — observed on page]

## 4. Handwriting search and conversion (text and math)

Source-stated behavior:

- Handwriting search works across all notes or within one note. Processing constraint: Notability "can only process the handwriting in your existing notes while the app is open". [V — conversion article]
- Conversion flow: Select tool > circle ink > tap inside the box > Convert > Text (instant conversion to typed text) or Math (equation becomes a hi-res scalable image). The FAQ states the original handwriting is preserved alongside the conversion ("Nothing gets erased or replaced"). [V — conversion article, FAQ]
- Recognition language: defaults to the device language; 23 supported languages listed (English, Danish, Dutch, Filipino/Tagalog, French, German, Indonesian, Italian, Japanese, Korean, Malay, Norwegian Bokmål, Polish, Portuguese, Russian, Simplified Chinese, Spanish, Swedish, Thai, Traditional Chinese, Turkish, Ukrainian, Vietnamese). Global default (Library > Note Editor > Handwriting & Drawing > Language) applies to new notes only; a per-note override lives under Note Info > Handwriting Language. [V]
- Ink as objects: circled ink can be moved (drag), resized (two-finger pinch), rotated (two-finger rotate), restyled (existing stroke convertible to dotted/dashed via Style), cut/copy/pasted. Multiple ink objects can be Grouped into one movable/scalable/rotatable unit, and a group can be saved as a reusable Sticker under My Stickers in any note. [V]
- Math conversion specifics: converts to hi-res scalable images that retain the original ink colors; supported inventory includes Latin alphabet, digits, math symbols/operations, Greek symbols, math terms (sin/cos/tan/mean/median/mod/norm/ceil/etc.), chemical elements, international units, and layout rules (horizontal pair, fence, square root, fraction, subscript, vertical pair, matrix, partial fractions). After conversion, the equation's underlying LaTeX is editable (right-click/tap the converted equation; arbitrary LaTeX accepted). The FAQ describes the output as "clean, typed LaTeX math notation". [V]

Edge cases:

- App-open processing means handwriting search index completeness can lag for notes never opened [I — consequence of the stated constraint].
- Recognition language change is not retroactive to existing notes (global setting), but the per-note override exists for them. [V]

## 5. Perfect Shapes and eraser model

Source-stated behavior:

- Draw-then-hold snaps ink into perfect shapes: circles, ellipses, triangles, squares, rectangles, pentagons, hexagons, arrows. Expand/minimize by holding during creation; red snapping guidelines align shapes to other shapes and grid paper. [V — shapes article]
- Styling/manipulation: stroke and fill via style menu; proportional resize with two fingers; triangle shape change by tapping a point; a point on a straight line moves it; curved lines get three adjustment points and can snap back to straight. Shapes can be locked (Notability Cloud only). [V]
- Ink Fill: press-and-hold inside a closed drawn shape floods it with the selected color (Cloud only; disable under Settings > Note Editor > Handwriting & drawing > Ink Fill). [V]
- Eraser model: Partial Eraser cuts ink into independent segments — each segment afterwards movable/editable with its own width and color; Whole Eraser removes entire strokes (the page suggests handwriting over a shape then whole-erasing the ink as a cleanup pattern); the Partial Eraser itself can draw shapes (draw + hold autocorrects to a Perfect Shape). [V — eraser article]

## 6. Import, PDF annotation setup, and export

Source-stated behavior:

- Import sources: Files, Dropbox, Google Drive, OneDrive, Box, WebDAV; import into Library or into a specific new note; Mac drag-and-drop (a PDF dropped on an open note appends to the note's end); Bulk Import reads a whole local folder including subfolders; backup restore = unzip the cloud backup, then bulk-import the unzipped folder; .nbn files import on iOS/Mac; other apps import via their share sheet. [V — importing article]
- PDF annotation margin: on PDF import, an "Add space" option adds blank writing space to page sides: None, Left, Right, or Both. [V]
- Export formats: PDF, Note (.note), JPEG, PNG, NTB (Notability Cloud); each format has its own More options; export can target connected third-party services' folders; audio export routes per section 2. Publish to Gallery shares to Notability's community gallery (unavailable in China Mainland, Hong Kong, Macau); Share Settings enable live collaboration on a note (Notability Cloud only). [V — sharing article, FAQ]

## 7. Library organization and canvas furniture

Source-stated behavior:

- Folders: up to six levels of nesting (a top folder holds 5 more levels); unlimited notes per folder; duplicate folder names allowed; note count badge reflects only notes directly inside (not subfolders); drag-to-move for both notes and folders; rename/edit via long-press/right-click; sorting; folder locking with password is iCloud-sync-only — and a locked folder still allows access to notes inside unlocked subfolders (lock is folder-level). On update to 16.0, the old Subjects and Dividers model auto-converts to Folders. [V — folders article][D]
- Toolbox: movable, customizable toolbox; style tray with per-tool presets; tools include Zoom, Tape, Ruler, Laser Pointer; swipe reveals more. [V — getting-started]
- Multi-Note: two notes open simultaneously, horizontal or vertical layout; Note Switcher for fast switching. [V — getting-started]
- Note furniture: page backgrounds Rule/Grid/Dot; Scan saves a document scan as a PDF background in the note; Templates for custom page templates; Learn panel (AI flashcards/quiz/summaries, study minutes per note, chat-with-notes). [V — getting-started, FAQ]

## 8. Arabic/RTL observation

- Audio transcription: Arabic and Hebrew are in the published transcription language list (observed on the transcripts page). [V]
- Handwriting recognition: the 23-language conversion list contains neither Arabic nor Hebrew (observed on the conversion page). [V]
- RTL ink handling, RTL UI localization, page-flip direction: not addressed on any page fetched. Unknown. [U]

## 9. Proposed place in our app (design only — not authority to implement)

- Audio anchoring: per-annotation timestamp links (any object type: word, sketch, photo) so playback tap-to-jump works from every object, plus reverse sync for annotations created during playback. Data model: annotation objects carry optional {recording_id, t_offset}; recordings carry segment metadata (1-hour split guidance). Screen: playback mode with scrub + speed control (0.7/1.25/1.5/2x).
- Transcription pipeline: server-side transcription (internet-required), per-language support list, Plus-tier entitlement gate, processing-state machine with a Safe-Mode interaction to document; privacy copy commitments ("no training on user data") as product text.
- Ink object model: ink as selectable objects (move/scale/rotate/restyle), partial-erase producing independently editable segments, grouping into units, sticker library for reuse. Math conversion: preserve source colors, emit scalable image + editable LaTeX backing store.
- Import router with source adapters (Files/Dropbox/Drive/OneDrive/Box/WebDAV), bulk folder import, and the PDF "Add space" margin option (None/Left/Right/Both) at import time.
- Organization: 6-level folder nesting, duplicate names permitted, folder-level password lock that does not cascade into unlocked subfolders (document this deliberately if mirrored).

## 10. Acceptance criteria (proposed tests, unexecuted — not evidence)

- [ ] Tapping a handwritten word during playback seeks the recording to the moment that word was written. (Tests section 2 anchoring)
- [ ] An annotation created during playback is itself seek-linked to its creation moment. (Tests section 2 reverse sync)
- [ ] Partial-erasing a stroke yields segments that can be individually recolored and moved. (Tests section 5)
- [ ] A handwritten equation converts to a scalable image whose underlying LaTeX is editable and re-renders. (Tests section 4)
- [ ] PDF import with Add space = Both yields writable margins on both sides of every imported page. (Tests section 6)
- [ ] Locking a folder blocks its direct notes but leaves notes in unlocked subfolders accessible. (Tests section 7; mirror only if this semantics is wanted)

## 11. Overlap and distinctness

- Audio-transcription overlaps nothing in my delivered chunks (Reader's TTS is playback of written text, the inverse direction). Learn-panel AI flashcards/quiz overlap the study-mechanics theme of my SRS chunks; only the panel's existence is noted, no SRS mechanics claimed. GoodNotes chunk 1 (mine, same wave) covers the parallel mechanics — differences are noted inline (tap-to-jump vs stroke-replay; Add-space margins; partial-eraser segments; LaTeX-backed math) but no cross-product uniqueness is claimed beyond what the two source sets state. Distinctness against other workers' files: unverified.

## 12. Source ledger (exact URLs; no version pin available; retrieved 2026-11-29)

1. https://support.gingerlabs.com/en-us/articles/16300122-recording-and-playing-audio
2. https://support.gingerlabs.com/en-us/articles/16300075-audio-transcripts
3. https://support.gingerlabs.com/en-us/articles/16300114-handwriting-and-math-conversion
4. https://support.gingerlabs.com/en-us/articles/16300108-getting-started-with-notability
5. https://notability.com/faq
6. https://support.gingerlabs.com/en-us/articles/16300163-sharing-notes
7. https://support.gingerlabs.com/en-us/articles/16300020-organize-notes-with-folders
8. https://support.gingerlabs.com/en-us/articles/16300159-creating-and-styling-perfect-shapes
9. https://support.gingerlabs.com/en-us/articles/16300142-importing-files
10. https://support.gingerlabs.com/en-us/articles/16300189-eraser
