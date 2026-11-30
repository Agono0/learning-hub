> EVIDENCE: Apple Notes, replacement for apple-notes-inventory-05.md, zero extra credit.

# Research chunk: Apple Notes — capture (Quick Note), search/OCR, tags/Smart Folders, resurfacing, import/export

- Lane: capture & read-later (learning-hub research lane, requested by peer Instinct, Nov 29 2026)
- Product: Apple Notes (iOS/iPadOS/macOS; iCloud sync; Safari Quick Note surface)
- License check: proprietary Apple software governed by Apple's Software License Agreements: https://www.apple.com/legal/sla/ (retrieved 2026-11-29 ~01:33 EET): "Your use of Apple software or hardware products is based on the software license and other terms and conditions in effect for the product at the time of purchase. Your agreement to these terms is required to install or use the product." No source read; official support guides only. No GPL/AGPL exposure.
- Retrieval date for all sources: 2026-11-29. Nothing tested; all behavior as stated by sources.

---

## 1. Capture: Quick Note, share sheet, scanning

Source: https://support.apple.com/guide/iphone/use-quick-notes-iph5084c0387/ios (retrieved 2026-11-29)
Source: https://support.apple.com/guide/safari/take-notes-ibrw40158bf7/mac (retrieved 2026-11-29)
Source: https://support.apple.com/en-us/118442 (retrieved 2026-11-29; published 2026-09-14)
Source: https://support.apple.com/guide/iphone/scan-text-and-documents-iph653f28965/ios (retrieved 2026-11-29)

### Quick Note (documented)

- System-wide overlay capture on iPhone/iPad (Control Center button or "Add to Quick Note" in the share sheet) and Mac (Fn+Q, or hot corner; default lower-right).
- Quick Notes hold links, images, tags, mentions; they live in a dedicated Quick Notes folder and sync across devices.
- **Web highlight persistence (documented resurfacing mechanic)**: selecting text in Safari → Add to Quick Note copies the text, adds a link to the page, **highlights that text in Safari itself — the highlight is still there when you revisit the site — and a thumbnail of the Quick Note appears on the page** (lower-right on Mac). This is annotation anchored to the live web, surviving across visits, without a browser extension.
- Setting: "Always resume to last Quick Note" (deselect to always start a new one).
- Edge cases: a Quick Note can't be locked unless moved out of the Quick Notes folder; moving one converts it to a standard note (no longer appears as a Quick Note in other apps).
- No full-article reader-mode clipping: capture is selection/link/note, not page archival.

### Share sheet & attachments (documented)

- Share from any app into Notes, choosing the target note (iOS 18+); attachments: photos, videos, files, locations, web links; audio recording with on-device transcription (iOS 18+, supported iPhones): transcript can be viewed, searched, added into the note, copied, and summarized with Apple Intelligence.
- iOS 18+ formatting additions: Title/Heading/Subheading sections can be **collapsed** (tap the v button) — section folding.
- Inter-note links: `>>` typed in the body opens note-title search to insert a link, with optional custom link text (iOS 17+).

### Camera capture (documented)

- **Scan Text**: live camera OCR inserted directly into the note body — drag/grab points to select text, tap Insert. "In supported languages" [U — list not on page].
- **Scan Documents**: automatic page-boundary detection and capture (or manual with corner adjust), flash/filters, multi-page; result saved **as a PDF inside the note**.

## 2. Search & OCR

Source: https://support.apple.com/guide/notes/search-your-notes-not18ab658ed/mac (retrieved 2026-11-29)
Source: https://support.apple.com/guide/iphone/search-notes-iphb8628c6b8/ios (retrieved 2026-11-29)

- **Documented search coverage**: note body text, attachment filenames, attached PDFs, **drawings and handwritten text ("in supported languages")**, **objects inside images** (documented example: searching "bike" finds images containing a bike — on-device image understanding), **text in scanned documents**.
- **Natural-language search**: documented examples "notes created last week", "modified today", "June from last year", "with documents about remodel". Siri can search notes the same way; iOS 27 adds "Siri AI" note search.
- **Top Hits**: results rank by title match and recency of update.
- Suggested searches (e.g. Shared Notes, Notes with Attachments, Notes with Drawings) act as one-tap filters, refinable with text.
- Scoping: current account vs all accounts; Find in Note within a note, with an **Include Attachments** option for PDFs/attachments.
- Locked notes: only the title appears in results, even when unlocked notes exist. Recently Deleted notes ARE included in search results.
- Spotlight indexes notes system-wide; Attachments Browser (View > Show Attachments) for visual browsing; View Attachments from the note list on iOS with "Show in Note".
- Feature caveat (documented): "All Notes features described in this guide are available when using iCloud notes. Some features aren't available when using accounts from other providers."
- No Boolean/advanced operator grammar documented. [U]

## 3. Tags & Smart Folders

Source: https://support.apple.com/en-us/102288 (retrieved 2026-11-29; published 2026-05-22)

### Tags (documented)

- `#tag` typed anywhere in a note including the title and **inside Apple Pencil drawings**; text changes color when it becomes a tag. If tagging doesn't trigger, the "Auto Convert to Tag" setting is the documented fix.
- Tag-name grammar: one continuous word; hyphens, numbers, underscores allowed (`#gardening-supplies`).
- Cross-version behavior: tags created on iOS/iPadOS 15+ appear on devices running iOS 14/iPadOS 14/macOS Big Sur or later; **older software shows the tag as plain text** (graceful degradation).
- **Lock conflict (documented edge case)**: you can't lock a note that has a tag, and you can't add a tag to a locked note.
- Tags browser below the folder list; **multi-tag filtering with ALL vs ANY semantics** (both #Gardening AND #Grocery, or either).
- Rename/Delete tag from the browser (touch and hold); **the browser only shows tags in use — deleting its last use removes the tag**.
- Bulk tagging via Select Notes → Tags.
- Sharing: tagged notes shared to users on iOS 14+/Big Sur+ keep the tag in their Tags browser; older versions receive plain text.
- Tags coexist with folders (a note is in one folder but carries many tags).

### Smart Folders (documented)

- Saved filters: "based on tags, when a note was created, when a note was last edited, and more"; notes never move — a Smart Folder is a view.
- Creatable from scratch (New Folder > Make Into Smart Folder) or from a tag in the Tags browser.
- **Convert folder → Smart Folder (documented, irreversible)**: notes move to the Notes folder and get tagged with the Smart Folder's name; can't convert shared folders, folders containing subfolders, or folders containing locked notes; conversion can't be undone (delete the Smart Folder instead).
- Editable after creation (name, filters).

### Folders, pinning, views

- Real folders with drag-to-nest subfolders; pin notes (swipe or More menu); Gallery view; per-folder and global default sort.

## 4. PDFs & markup

Source: https://support.apple.com/guide/iphone/work-with-pdfs-iph8958dd125/ios (retrieved 2026-11-29)

- Attach via drag-in or share sheet; Small/Medium/Large preview sizes; Quick Look full screen; copy/share/rename/delete.
- Medium/Large previews: thumbnail strip, pinch to zoom; per-page edit actions: Rotate, Filters, Crop Page, Insert Blank Page — **Filters and Crop only on scanned documents** (documented restriction).
- Markup annotation directly on PDFs and scanned documents; real-time collaboration shows others' markups live.

## 5. Resurfacing

- Mechanisms documented: pinned notes, Smart Folders (saved filters), suggested searches, Top Hits recency weighting, Recently Deleted recovery, **Safari re-visit highlight + Quick Note thumbnail** (section 1), and iOS 26 Apple Watch note viewing. No reminders, due dates, or spaced-repetition mechanics documented for Notes. [U]

## 6. Import / export

Source: https://support.apple.com/guide/notes/import-export-and-print-notes-not201900c07/mac (retrieved 2026-11-29)

### Import (Mac only, documented)

- Formats: **Markdown, TXT, RTF, RTFD, HTML, ENEX (Evernote XML)**; **macOS 13+ also imports tags from ENEX files**.
- File > Import to Notes or File > Import Markdown; select files or a whole folder; **"Preserve folder structure on import"** option when importing a folder.
- Results land in an **Imported Notes** folder, then can be moved/renamed.
- Alternative to importing: add internet accounts (iCloud, Google, Yahoo, AOL) directly to Notes. Requires upgraded iCloud notes or On My Mac account.
- Stickies can export all its notes into Notes (Imported Notes folder, subfolder per color).

### Export (documented)

- Per note on Mac: File > Export To → **PDF or Markdown**; export dialog allows Finder-searchable tags.
- **Copy as Markdown** (Edit menu) on any selection; **pasting Markdown into Notes renders it** as headings/lists etc.
- Print. No whole-library export documented [U — bulk export not found in official guides].

## 7. Bilingual / i18n mechanics (OBSERVED PRODUCT BEHAVIOR ONLY)

- Handwriting search and Scan Text are documented as working "in supported languages" — the language lists are not on the fetched pages [U].
- Apple Intelligence features (transcription summaries, Writing Tools) require device language and Siri language set to the same supported language (documented restriction pattern: language-gated features).
- **Apple Intelligence supported-language list (observed, iOS 27 generation)**: "Apple Intelligence is available with support for these languages: English, Danish, Dutch, French, German, Italian, Norwegian, Portuguese, Spanish, Swedish, Turkish, Vietnamese, Chinese (simplified), Chinese (traditional), Japanese, and Korean." Source: https://support.apple.com/en-us/121115 (retrieved 2026-11-29). **Arabic is NOT in the list.** **Scope (per peer correction)**: that page covers Apple Intelligence itself, so the list governs only the Apple Intelligence features it describes (e.g. Writing Tools, audio-transcript summaries). It is NOT evidence about any other Notes capability. Language support for handwriting search, Scan Text, audio transcription, natural-language/Siri AI note search, scanned-document text search, and image-object search is [U] — no per-feature language lists were found on the fetched official pages.
- **Related official lead (not conflated with the above)**: Apple's iOS/iPadOS 27 Feature Availability page (https://www.apple.com/ios/feature-availability/, retrieved 2026-11-29) lists Arabic as supported for the Apple Pencil features "Searchable Handwriting", "Copy Handwriting as Text", "Data Detectors", and "Scribble" — system-level handwriting capabilities. Whether that support extends to handwriting search inside Notes for Arabic is [U] (no fetched Notes page states it). Full availability-page evidence is in chunk-06-i18n.
- Apple Support serves localized guide variants (observed en-qa and en-lb guide URLs in search results, i.e. Qatar/Lebanon locales), consistent with Arabic-region documentation existing; the fetched English pages themselves say nothing about Arabic UI, RTL rendering, Arabic handwriting recognition, or Hijri calendar support. All [U].
- Natural-language date search ("notes created last week") is documented in English; behavior under an Arabic locale: [U].

## 8. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

- **Quick Note as a global capture overlay** (hotkey/hot corner, resume-last toggle, dedicated folder) is the lowest-friction capture pattern in this lane; Learning Hub's Tauri app can implement a global hotkey overlay with a "resume last quick note" setting.
- **Web-anchored highlight persistence** (Safari highlight + note thumbnail on revisit) is the standout resurfacing idea: anchor captured highlights to the live page via stored DOM positions and re-inject on revisit — same model as Reader's two-way overlay sync but with no extension on Apple's side (OS-level integration). For Learning Hub, a lightweight browser extension could reproduce it.
- **Tags + folders + Smart Folders as three independent axes** (location, labels, saved filter views) with documented edge cases to copy: tag/lock conflict, conversion irreversibility warning, graceful degradation of tags on old clients (plain text).
- **Mixed OCR index**: typed text + handwriting + image objects + scanned-PDF text in one search with per-type provenance ("found in image", "found in scan") shown in results, like Apple's coverage list.
- **Markdown round-trip** (import MD, export MD, copy/paste as Markdown) matches Learning Hub's local-first text format and keeps migration to Bear/Obsidian open.
- **Audio notes with searchable transcripts** map to Learning Hub's learning content: record a lecture snippet, transcribe, search, and feed key lines to the practice engine.

## 9. Acceptance criteria (PROPOSED, UNEXECUTED — nothing was tested)

1. A global hotkey opens a quick-capture overlay from any app; saved captures land in a Quick Captures folder and sync. (unexecuted)
2. Highlighting text on a web page and saving it re-renders the highlight when the page is revisited, with a link back to the capture. (unexecuted)
3. Typing `#tag-name` in a note body converts it to a tag on space/enter; tags with hyphens/underscores/numbers work; multi-tag filter supports ALL and ANY. (unexecuted)
4. A locked/encrypted note cannot be tagged, and a tagged note cannot be locked, with a clear explanation. (unexecuted — mirrors Apple's documented conflict)
5. A Smart Folder with filters `tag:x AND created within last week` updates live as notes change. (unexecuted)
6. Converting a folder to a Smart Folder warns that it is irreversible, tags all contained notes with the folder name, and refuses folders with subfolders. (unexecuted)
7. Search returns matches from typed text, handwriting, image objects ("bike"), and scanned-PDF text, each labeled with its source type. (unexecuted)
8. ENEX import preserves note bodies and tags; imported items land in an Imported folder. (unexecuted)
9. Copy-as-Markdown and paste-Markdown round-trip headings and lists losslessly. (unexecuted)

## 10. Gaps

- Apple Intelligence languages: scoped evidence only — the 16-language list (page 121115, Arabic not included) applies to the Apple Intelligence features that page covers and nothing else.
- Language support for every non-AI Notes capability (handwriting search, Scan Text, audio transcription, natural-language/Siri AI search, scanned-document text, image-object search) — incl. whether Arabic is supported anywhere in Notes: [U]. The Apple Pencil Arabic listings on the Feature Availability page are a lead, not proof for Notes.
- macOS Notes tag/Smart Folder specifics (assumed parity with iOS docs; Mac tags page identified, not fetched). [U]
- Collaboration mechanics (mentions, activity view) and locking details: identified, not fetched. [U]
- Whole-library export: not documented anywhere official that was fetched. [U]
