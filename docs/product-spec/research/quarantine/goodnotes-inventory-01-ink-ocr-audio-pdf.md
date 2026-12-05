> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept, no factual falsity implied, no further retrieval.

> EVIDENCE: Goodnotes, 13 official support sources, no app tested. Arabic and Hebrew absent from one observed Apple recognition list is not "no RTL". Editable versus flattened export does not prove a cross-viewer round trip. Organization and import primitives overlap earlier products. The licensing and EULA claim has no URL yet and is not cited.

# Learning Hub research: GoodNotes chunk 1 — Ink model, handwriting OCR, audio replay, PDF annotation, export fidelity, organization

Family (b) ink/OCR/PDF-annotation wave. Per the 1:26:03 format rule: each feature carries source URLs, source-stated behavior (nothing here was tested by me), parameters/limits/data fields, edge cases, and [U] on unverified behavior; design and acceptance criteria are in their own sections, clearly non-authoritative and unexecuted. First chunk for this product: no earlier GoodNotes file exists in my holdings, so within-file dedup only; distinctness against other workers' files is unverified (no ink-family chunks are named in the peer index I saw).

## 1. Provenance and source state

- License check: GoodNotes is proprietary commercial software (goodnotes.com terms/EULA; no open-source license found on official pages). Docs-only research; no accounts, installs, purchases, or code copying. [V]
- Sources: 13 official Goodnotes Support articles (support.goodnotes.com). No version pin available; retrieved 2026-11-29. No page returned an error; all rendered in full. [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (search-notes, recognition-languages, convert-to-text, audio-recordings, background-recording): 01:25:48.593–01:25:49.076 (0.48 s, 5p). Batch 2 (shapes, pen-tool, editable-vs-flattened, export, import): 01:25:59.479–01:25:59.676 (0.20 s, 5p). Batch 3 (organize, outlines, links): 01:26:10.197–01:26:10.391 (0.19 s, 3p). [V]
- Nothing was tested in a running app; all behavior below is source-stated only.

## 2. Ink model (Pen tool and shape creation)

Source-stated behavior:

- Three pen styles with distinct pressure models: Fountain Pen (pressure-sensitive, everyday), Ball Pen (consistent, non-pressure-sensitive), Brush Pen (highly pressure-sensitive, lettering/expressive strokes). A graphite effect is explicitly not a Pen-tool feature; it belongs to the Pencil tool. [V — pen-tool article]
- Stroke preset parameters: pattern (Solid, Dashed, Dotted), thickness slider, color slots that are user-reorderable by drag. [V]
- Ink-response parameters: Tip Sharpness (round-to-sharp stroke ends "where supported"), Pressure Sensitivity (a "Min" value that reduces but does not remove sensitivity), Tip Flatness (Fountain Pen, "on supported Apple devices" only — which devices is not enumerated [U]), Stroke Stabilization (smooths small shakes/jitters). [V]
- Draw and Hold: with the option enabled (Pen Settings > Draw and Hold, toggleable), drawing a rough line/curve/oval/polygon in one stroke and holding the stylus briefly at the end converts it to a regular shape. [V]
- Shape Tool proper: drawing converts to a cleaner shape; AutoShape mode corrects and smooths hand-drawn shapes; with Pen/Pencil/Highlighter, a one-stroke shape plus end-hold allows adjusting scale and angle while still holding before release. [V — shapes article]
- Shape editing data fields: stroke color, thickness, fill color, corner style, shape type. Manipulation handles: white corner circle = scale, blue rectangle = resize, protruding white circle = rotate. New shapes default to subtly rounded corners; existing diagrams keep their old appearance (default styling is versioned forward, not retroactive). [V]
- Connectors: attach to edge points of shapes, remain attached through move/resize, have adjustable control points for path bends. Quick Diagramming: select a shape's edge dot to spawn a connected shape or connect to a nearby shape, chaining diagram growth. Text can be added inside a shape and stays inside it. Shapes can be locked via the More menu. [V]

Edge cases stated by sources:

- On Mac or iPad-with-keyboard, the shape frame must be reselected before stroke/fill changes because text input takes focus after shape creation; on iPad without keyboard the shape stays selected. [V]
- Some shape options appear only when a phased rollout reaches the user's app version and platform (the page does not enumerate which options or versions [U]). [V][D]

## 3. Handwriting search, OCR, and conversion

Source-stated behavior:

- Search indexes: handwriting, typed text, text in PDFs, text in documents created with Scan Documents, document and folder titles, document outlines. Search runs library-wide (Library View) or within an open document (Nav Bar magnifier); tapping a result opens the matching location. [V — search article]
- Hard OCR boundary: only PDFs that already contain an OCR layer are searchable; Goodnotes does not add OCR to imported PDFs after import. Digitally created PDFs and some scanned PDFs may already carry the layer. [V — search article]
- Recognition languages on Apple devices (13 listed): Traditional/Simplified Chinese, Dutch, US/UK English, French, German, Italian, Japanese, Korean, Portugal/Brazil Portuguese, Russian, Spanish, Thai, Turkish. The setting is per-default "Default Language for New Documents" (Settings > Document Language). Unlisted languages: request via Feedback Forum. Handwriting features on Android/Windows/Web are covered by a separate page the list article defers to (not fetched here [U]). [V — languages article]
- Convert handwriting to text: Lasso the writing > Resize > (...) menu > Convert > Text; the handwriting is swapped for typed text. Availability: iPad, iPhone, Mac, Android, Web — explicitly not Windows. Conversion respects the supported-language list. On iPhone/iPad, dragging handwriting to an external app converts it to typed text "if the other app supports it". [V — convert article]

Edge cases:

- Imported scans without an OCR layer stay unsearchable permanently (no post-import OCR), a documented product decision, not a bug. [V]
- Windows users have no handwriting-to-text conversion path in the app. [V]

## 4. Audio recording anchored to notes (Note Replay)

Source-stated behavior:

- Audio Recording starts from a "Record and Summarize" toolbar button; an orange recording control with timer appears; multiple clips per document, each new clip marked by a dot on the playback timeline. Clips are listed in the Sidebar's Audio panel. [V — audio article]
- Note Replay: while recording, written strokes are synchronized with the audio; on playback, handwriting replays in sync. Three replay modes: Spotlight (default; notes ahead of playback position appear faded, already-played notes fully visible), Real-time reveal (progressive reveal as if being written), Static (everything fully visible). [V]
- Platform and document-type limits: Replay mode settings are iOS/macOS only, do not sync across platforms, and apply to notebook documents only (not Whiteboards or Text Documents). [V]
- Background recording: recording continues while viewing another document; on Apple, Windows, and Web it also continues when switching to another app. On Android, recording stops when switching apps. Only notes made on the page where the recording started are linked to Note Replay; only one document records audio at a time; notes in other documents are not linked. [V — background-recording article]
- Microphone permission flows differ per platform (iOS: Privacy & Security settings; Android/Windows/Web: browser site permissions — the page lists Samsung Internet, Chrome, Edge paths). [V]
- An AI layer exists ("Record and Summarize", Goodnotes AI for meetings: summary and transcript generation, noise reduction, transcription FAQ articles exist in the same section); their contents were not fetched here [U].

Edge cases:

- A crash-recovery article and a feature-visibility article exist in the section listing (titles only; contents not fetched [U]).
- Returning to the original document before stopping is the documented flow when recording across documents. [V]

## 5. PDF import, annotation import, and export fidelity

Source-stated behavior:

- Import formats on iOS: PDF, image (jpg/png), Word/PowerPoint (doc/docx/ppt/pptx, iPadOS/iOS only — with a documented caveat that internal conversion to PDF may not preserve layout perfectly and importing PDF versions gives better results), .goodnotes documents, .goodnotes.zip backups, and CSV/TSV (imported to create Flashcards). Android/Windows/Web: PDF, image, .goodnotes (Study Set not supported). [V — import article]
- Import size limits (Android/Windows/Web): subscribed users 1 GB per PDF and 200 MB per .goodnotes file; free users 5 MB per file and a 3-notebook cap. [V]
- Import routes: in-app file picker; connected cloud storage (Goodnotes Pro: direct OneDrive/Google Drive import); iOS external-app share ("Open in Goodnotes", single or multiple files); iOS Split View drag-and-drop. Import can target an existing document at a chosen position (after current page, before current page, end of document; multi-file order by drag). "New > Take photo" not available on Windows and Web. [V]
- Export formats: .goodnotes (Goodnotes-only), PDF, Image. Export scopes: one/many documents, one/many pages (thumbnail multi-select with swipe-row selection), one/many folders. Folder export produces a single .zip preserving the folder structure (Folder A/Notebook A.pdf/Subfolder B/Notebook B.pdf) and the .zip is re-importable as a whole. Export details: filename, page range, file quality (Best/Medium/Lowest). Export never removes originals. [V — export article, organize article]
- Editable vs Flattened PDF, exact tradeoff table from the source: Editable preserves document outlines and original-PDF hyperlinks, keeps images/text boxes/handwriting/highlights selectable-movable-resizable in other PDF viewers, but handwriting is NOT searchable. Flattened drops outlines and original hyperlinks but enables searchable/selectable/copyable handwriting when "Enable Handwriting Recognition" is on (copying yields the recognized characters), and is recommended for broad viewer compatibility. [V — editable-vs-flattened article]
- Platform asymmetry: on Android/Windows/Web only PDF export is offered, with an explicit warning that a PDF export is not a native restorable Goodnotes backup. [V]
- Pro-tier round trip: documents imported via direct cloud-storage integration show "Save changes to PDF", which exports and overwrites the same-named PDF in the source cloud folder. [V]
- Outline mechanics relevant to annotation organization: manual per-page outline items (a page can appear under multiple items), nesting up to three levels, "Sort by Page Number" which destroys custom order, deleting an outline item removes only the navigation link; outlines sync via iCloud/Goodnotes Cloud and are searchable; AI outline generation costs AI credits (fallbacks: manual creation, subscription change, AI Pass purchase); Text Documents derive outlines from H1-H3 styles and cannot use AI generation; imported-PDF outlines that lost order after version 7.0.22 are fixed by Sort by Page Number. [V — outlines article]
- Internal/external links: typed text can link to a website or to a page in another library document; internal links work in notebooks and whiteboards only (Text Documents and Study Sets support external links only); pasted URLs may remain plain text until explicitly linked; linked text renders underlined; per-platform confirm gestures differ. [V — links article]

Edge cases:

- Free-tier 5 MB/file import cap is the on-ramp limit many PDF textbooks would hit. [V]
- Exporting with Editable + expecting handwriting search is a documented dead end; the choice is explicit in the export dialog. [V]

## 6. Library organization

Source-stated behavior:

- Folders with color and icon customization; subfolder nesting (no documented depth limit found on the page [U]); rename; move via multi-select Move or press-and-drag; Grid/List views; filter by item type (Documents/Folders); partial-name search; star-favorites; Trash with recovery until permanent deletion (recovered items return to Documents view). [V — organize article]
- The organize article is Apple-specific; Android/Windows/Web library behavior is not covered there [U].

## 7. Arabic/RTL observation

- Arabic (and Hebrew) are absent from the 13 supported handwriting-recognition languages on Apple devices — observed on the official languages page. [V — observed on page]
- RTL text handling, RTL page-flip direction, and Arabic UI localization: not addressed on any page fetched. Unknown. [U]

## 8. Proposed place in our app (design only — not authority to implement)

- Ink engine: three pressure models (pressure-on, pressure-off, high-sensitivity) with per-stroke preset records {pattern, thickness, color-slot index} and global ink-response settings {tip sharpness, pressure sensitivity, tip flatness, stabilization}; Draw-and-Hold as a stroke-postprocessor converting to shape entities. Screen: canvas toolbar + pen-settings panel.
- Shape/diagram layer: shape entities with {type, stroke, fill, corner style, rotation, lock flag}, connector entities with endpoint references (so shapes move connectors), control-point arrays; versioned default styling so old documents keep old rendering. Screen: canvas; data model: shapes and connectors as first-class page objects.
- Search index: one index over {handwriting recognition results, typed text, PDF text layer, scan text, titles, outlines}; import pipeline must NOT synthesize OCR for PDFs lacking a text layer if we mirror Goodnotes' documented boundary — or deliberately differ and document it. API: search query endpoint scoped library-wide or per-document.
- Audio anchoring: recording session entity {document_id, started_on_page_id, clip list}; stroke-event timestamps mapped to audio timeline; replay modes as render options (Spotlight/Real-time/Static); platform capability flags (replay modes iOS/macOS-only; Android kills recording on app-switch — OS-level constraint to respect in the mobile client).
- Import/export: import router by file type with per-tier size caps; export dialog exposing the editable/flattened tradeoff as an explicit choice with consequence text; folder export as structure-preserving zip with re-import support.
- Organization: folder entities {name, color, icon}, favorites flag, soft-delete trash with recovery; outline items as separate navigation entities (many-to-one to pages, max depth 3); AI outline generation behind a credits meter.

## 9. Acceptance criteria (proposed tests, unexecuted — not evidence)

- [ ] A PDF without a text layer imports successfully but its text does not appear in search results. (Tests section 3 OCR boundary)
- [ ] With Draw and Hold on, a one-stroke rough circle held briefly converts to a regular shape; with it off, the stroke stays ink. (Tests section 2)
- [ ] An Editable PDF export opens in a third-party viewer with outlines and hyperlinks intact and handwriting unsearchable; a Flattened export with recognition enabled yields searchable handwriting and no outlines. (Tests section 5)
- [ ] Recording started on page P, continued while viewing a second document, links only page-P strokes to the recording timeline. (Tests section 4)
- [ ] A folder export produces a single zip whose internal structure mirrors the library folder tree and re-imports as a whole. (Tests section 5)
- [ ] A free-tier account importing a 6 MB PDF is refused with the documented 5 MB cap. (Tests section 5 limits)

## 10. Overlap and distinctness

- No earlier GoodNotes/Notability/OneNote chunk exists in my holdings; nothing within this file duplicates my delivered chunks (no ink model, audio-replay, or PDF-fidelity mechanics appear in any held chunk). Distinctness against other workers' files: unverified — the peer index I saw names no ink-family chunks. Flashcards-via-CSV import touches spaced-repetition territory owned by my SRS chunks; only the import-route fact is claimed here, no SRS mechanics.

## 11. Source ledger (exact URLs; all support.goodnotes.com, no version pin available; retrieved 2026-11-29)

1. https://support.goodnotes.com/hc/en-us/articles/7353756785679-Write-and-customize-ink-with-the-Pen-tool
2. https://support.goodnotes.com/hc/en-us/articles/13682939148943-Draw-shapes-and-build-diagrams-in-Goodnotes
3. https://support.goodnotes.com/hc/en-us/articles/7353743594127-How-to-Search-Your-Notes
4. https://support.goodnotes.com/hc/en-us/articles/7353727932047-Handwriting-Recognition-and-Search-Languages-in-Goodnotes
5. https://support.goodnotes.com/hc/en-us/articles/7353695997199-Convert-handwriting-to-text
6. https://support.goodnotes.com/hc/en-us/articles/7352688559631-Add-Audio-Recordings-to-your-documents
7. https://support.goodnotes.com/hc/en-us/articles/7352668634127-Record-audio-while-using-other-documents-or-apps
8. https://support.goodnotes.com/hc/en-us/articles/7353717816463-Import-files-into-Goodnotes
9. https://support.goodnotes.com/hc/en-us/articles/7353742824975-Export-documents-or-pages
10. https://support.goodnotes.com/hc/en-us/articles/8537070839183-Choose-Between-Editable-and-Flattened-PDF-Export
11. https://support.goodnotes.com/hc/en-us/articles/15303674514191-Organize-folders-and-documents-in-Goodnotes
12. https://support.goodnotes.com/hc/en-us/articles/7353757101071-Create-and-manage-document-outlines
13. https://support.goodnotes.com/hc/en-us/articles/7353743248143-Create-external-and-internal-links
