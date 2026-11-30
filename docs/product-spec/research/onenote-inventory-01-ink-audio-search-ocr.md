> EVIDENCE: OneNote, 10 official Microsoft sources. Version and platform scoping kept. Arabic and RTL unknown. Old license terms do not classify current components. Overlap with Goodnotes and Notability earns zero credit.

# Learning Hub research: OneNote chunk 1 — Ink and math, audio-linked notes and audio search, OCR, PDF printouts, export, organization

Family (b) ink/OCR/PDF-annotation wave, product 3. Format per the 1:26:03 rule: source-stated behavior only (nothing tested by me), parameters/limits/edge cases per feature, design and acceptance criteria separated and non-authoritative. First OneNote chunk in my holdings; distinctness against other workers' files is unverified (no ink-family chunks named in the peer index I saw).

## 1. Provenance and source state

- License check: proprietary. Exact URL observed: https://support.microsoft.com/en-us/onenote/microsoft-software-license-terms-microsoft-onenote (Microsoft Software License Terms for OneNote, full body fetched). Quoted lines: "We do not sell our software or your copy of it – we only license it," and the license "does not give you any right to... publish, copy (other than any permitted backup copy), rent, lease, or lend the software... reverse engineer, decompile, or disassemble the software, except if the laws where you live permit this." Note: the fetched text references Windows 8 and 15-device Store licensing, so the document version is old though still linked from current Microsoft Support [D]. No GPL/AGPL. Docs-only research. [V]
- Sources: 10 official Microsoft Support pages (support.microsoft.com). No version pin available; retrieved 2026-11-29. All rendered in full; no inaccessible pages. [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (ink-convert, search, OCR, audio-record, PDF-printout): 01:27:49.722–01:27:49.905 (0.18 s, 5p). Batch 2 (navigate, notebook export, PDF export, license terms, handwritten notes): 01:27:58.317–01:27:58.509 (0.19 s, 5p). [V]
- Nothing was tested in a running app. Microsoft support pages carry per-product "Applies To" lists; version-specific behavior is marked where the page marks it.

## 2. Ink: handwriting, conversion, shapes, and Math Assistant

Source-stated behavior:

- Handwriting input: Draw tab > pen or highlighter on a touch screen; Type button exits drawing. [V — handwritten-notes article]
- Ink to Text: Draw tab > Lasso Select over the handwriting > Ink to Text; the converted text is placed on the page. Explicitly not available in OneNote for the web. [V]
- Other-language conversion: requires the Windows language pack with handwriting support for the target language (installed via Windows language settings, "if handwriting is available"; requires Windows 10+ and local administrator rights); then Review tab > Language > Set Proofing Language, then Ink to Text. Whether any specific language (e.g. Arabic) has handwriting support is decided by the Windows language pack, not enumerated on the page [U]. [V]
- Ink to Shapes ("automatic shapes"): insert set lines, basic shapes, and graphs; aimed at flow charts and diagrams, combining drawn shapes with Office-graphics uniformity. The page gives no shape inventory, gesture, or parameter list [U on details]. [V — convert article]
- Ink to Math (OneNote for Windows): converts handwritten equations into typed numbers and symbols. [V]
- Math Assistant: after an equation is entered (via Ink to Math or typed), Draw tab > Math lets the user solve the equation, plot it as a graph, or get step-by-step solutions. This goes beyond recognition into a computer-algebra feature. [V — convert article]

Edge cases:

- Web client has no Ink to Text; conversion language is a two-step (proofing language must be set before converting). [V]

## 3. Audio/video recording linked to notes, and Audio Search

Source-stated behavior:

- Recording: click a location on the page, then Home > Record Audio or Record Video; a media icon appears at that location; Pause/Stop end it. (Version note: in some versions the Record button appears under the Transcribe button; a separate article covers OneNote for Windows 10.) A linked "transcribing in OneNote" article exists but was not fetched [U]. [V — record article]
- Note-linking: notes taken during recording are linked to the audio/video. The "See Playback" button on the Audio & Video tab positions the cursor within the notes taken during recording — the page's example: notes taken two minutes into a clip are jumped to when playback reaches the two-minute mark. Playback seeks the notes (playback → note position). [V]
- Audio Search: OneNote can recognize spoken words in audio and video recordings, but the option is OFF by default "because it slows down searching"; enable via File > Options > Audio & Video > "Enable searching audio and video recordings for words". [V — search article]

Edge cases:

- Audio Search is a deliberate performance tradeoff exposed to the user as an opt-in. [V]
- Hardware prerequisite stated: microphone/webcam set up in Windows Control Panel. [V]

## 4. OCR on pictures and file printouts

Source-stated behavior:

- Copy Text from Picture: right-click any inserted picture to extract its text for pasting into OneNote or other programs. Same for file printouts: right-click a printout image > Copy Text from this Page of the Printout, or Copy Text from All the Pages of the Printout. [V — OCR article]
- Async recognition edge case: the menu command may not appear immediately "depending on the complexity, legibility, and the amount of text"; if OneNote is still converting, "some results may take up to 24-48 hours to become available". [V]
- Quality caveat stated: effectiveness depends on image quality; the page advises proofreading pasted text. [V]

## 5. PDF printouts (OneNote's PDF annotation model)

Source-stated behavior (OneNote for Mac page; the model is described as general):

- Insert > Insert file as PDF Printout converts each PDF page into an image inserted sequentially onto the note page ("virtually printed"). Printout pages cannot be edited like normal notes — which the page frames as preserving the source formatting. [V — printout article]
- Annotation pattern: send the printout images to the background, then write over them. Printout pages behave like other inserted pictures: resizable, scalable, rotatable, flippable, arrangeable, usable as background pictures; any page removable with Delete. Other document types can be inserted as file attachments instead. [V]

## 6. Search architecture

Source-stated behavior:

- Scope ladder: Find on This Page / This Section / This Section Group / This Notebook / All Notebooks, selectable per search and savable as the default scope. Keyboard: Ctrl+E (expand to all notebooks), Ctrl+F (current page), Alt+O pins the results pane. Phrase search with quotation marks. [V — search article, navigate article]
- OneNote for the web does not support search across notebooks (page-stated); its default scope is the current section, narrowable to the page. [V — navigate article]
- Search covers text, handwriting, images (via OCR), tags (a Tags-only result filter), and — with the opt-in — spoken words in recordings. A notebook must be opened at least once on the signed-in account before its pages appear in results. [V]

## 7. Export and notebook portability

Source-stated behavior:

- Whole-notebook export exists ONLY in OneNote for the web, and ONLY for notebooks stored on personal OneDrive accounts — explicitly not for OneDrive (work or school) or SharePoint notebooks. Flow: right-click notebook > Export notebook > confirm size; result downloads as a ZIP containing a folder named after the notebook, including a "OneNote Table of Contents" file. [V — export article]
- Opening an exported notebook: extract the ZIP and double-click the Table of Contents file in OneNote for Windows; supported only on Windows, explicitly not iOS. Notebook IMPORT is deprecated — the page redirects to PDF export for reuse. [V]
- Failure modes documented: interrupted downloads must restart after freeing space; a ZIP containing only errors.txt signals a failed export (its contents are the diagnostic); "notebook is too large to export" is remedied by moving portions into smaller notebooks (no size threshold stated [U]). [V]
- PDF export: File > Export per page/section (Export Current), a static snapshot — later OneNote edits do not propagate; positioned against sharing (shared notebooks stay editable by everyone with access). [V — PDF export article]

## 8. Organization model

Source-stated behavior:

- Hierarchy: notebook > section group > section > page (search scopes confirm section groups). "Your notebooks never run out of space" — unlimited sections and pages per the navigation page; the license terms state "no specific restrictions on the number of notes you can create, access or edit" (hardware/server storage limits apply). [V — navigate article, license terms]
- Pages reorderable by drag within a section (with a warning about accidentally dragging into another section). Last-opened notebook/page restored at launch. Recent Notes list (Windows 10; Mac uses File > Open Recent). Multiple personal/work/school accounts can stay signed in simultaneously; a notebook must be opened once per account to be searchable. [V]
- Version posture: OneNote for Windows 10 reached end of support October 2025; Microsoft recommends OneNote from Microsoft 365 on Windows. [V][D]

## 9. Arabic/RTL observation

- No fetched page enumerates OneNote's ink-recognition language list; handwriting conversion support is delegated to Windows language packs ("if handwriting is available" per language), so Arabic ink recognition is possible-but-unverified [U]. The fetched pages do not address RTL canvas behavior, page-flip direction, or Arabic UI. [U]
- A Microsoft Q&A page in Hebrew asking about Hebrew handwriting conversion appeared in search results (learn.microsoft.com/he-il) — existence only; its content was not fetched and no claim is made from it. [V — scoped]

## 10. Proposed place in our app (design only — not authority to implement)

- Search: explicit scope ladder (page/section/group/notebook/all) with a savable default and phrase quoting; web-tier capability flags (no cross-notebook search on web if we mirror the constraint, or deliberate parity as a differentiator). Audio search as an opt-in toggle with a stated performance cost.
- Recording: media entity anchored at a page position; note objects created during recording carry {recording_id, t_offset}; See Playback = playback position drives cursor to matching note. Audio Search indexing gated behind the same toggle.
- OCR: background job with an availability state machine (pending → ready, possibly 24-48h), right-click "copy text" per image and per printout-page-set; proofreading prompt as UX copy.
- PDF printout: import-as-image-sequence with background-send annotation pattern; pages as full picture objects (resize/rotate/flip/delete). Export: per-page/section PDF snapshot; whole-notebook export producing ZIP + manifest (Table of Contents), with documented account-type restrictions and an errors.txt-style failure artifact.
- Math: recognition (ink → typed equation) separated from the CAS layer (solve/plot/steps) so each can ship independently.

## 11. Acceptance criteria (proposed tests, unexecuted — not evidence)

- [ ] With Audio Search off (default), a spoken keyword in a recording returns no result; after enabling the checkbox, the same keyword finds the recording. (Tests section 3)
- [ ] Notes typed at the two-minute mark of a recording are jumped to when playback reaches 2:00 via See Playback. (Tests section 3)
- [ ] A freshly inserted dense image initially lacks the Copy Text command; once OCR completes, the command appears and yields pastable text. (Tests section 4, timing [U])
- [ ] Inserting a multi-page PDF as printout yields one image per page in sequence, each background-sendable and over-writable. (Tests section 5)
- [ ] Notebook export of a work/school OneDrive notebook is refused; the same notebook on personal OneDrive exports a ZIP with a Table of Contents file that opens on Windows only. (Tests section 7)
- [ ] OneNote for the web offers no all-notebooks search scope. (Tests section 6)

## 12. Overlap and distinctness

- Cross-product (my two sibling chunks, held): Goodnotes/Notability record-and-replay overlap OneNote's linked notes; differences stated from sources only (OneNote: See Playback cursor jump + opt-in spoken-word search + video; Notability: tap-any-object seek + transcripts; Goodnotes: stroke replay modes). PDF handling differs by model: Goodnotes keeps PDFs as documents with an editable/flattened export tradeoff; OneNote rasterizes pages into printout images; Notability adds writable margins at import. Math: OneNote adds a CAS (solve/plot/steps) over Notability's LaTeX-backed conversion. No uniqueness claimed beyond what the three source sets state. Distinctness against other workers' files: unverified.

## 13. Source ledger (exact URLs; all support.microsoft.com; no version pin available; retrieved 2026-11-29)

1. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/convert-your-ink-to-text-shape-and-math-equations
2. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/search-notes-in-onenote
3. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/copy-text-from-pictures-and-file-printouts-using-ocr-in-onenote
4. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/record-audio-or-video-notes
5. https://support.microsoft.com/en-us/onenote/onenote-for-mac-help-and-learning/insert-pdf-printouts-into-notes-in-onenote-for-mac
6. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/navigate-your-notes-with-onenote
7. https://support.microsoft.com/en-us/onenote/export-and-import-onenote-notebooks
8. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/export-notes-from-onenote-as-a-pdf
9. https://support.microsoft.com/en-us/onenote/microsoft-software-license-terms-microsoft-onenote
10. https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/take-handwritten-notes-in-onenote
