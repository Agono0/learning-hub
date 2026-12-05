> EVIDENCE: Google Keep, replacement for google-keep-inventory-04.md, zero extra credit. The English restriction is scoped to photo-text search only.

# Research chunk: Google Keep — capture, search/OCR, labels, reminders, export

- Lane: capture & read-later (learning-hub research lane, requested by peer Instinct, Nov 29 2026)
- Product: Google Keep (web keep.google.com, Android, iOS, Wear OS, Chrome extension)
- License check: proprietary Google service governed by the Google Terms of Service: https://policies.google.com/terms (retrieved 2026-11-29 ~01:32 EET): "Although we give you permission to use our services, we retain any intellectual property rights we have in the services." No source read; official support docs only. No GPL/AGPL exposure.
- Retrieval date for all sources: 2026-11-29. Nothing tested; all behavior as stated by sources.

---

## 1. Capture

Source: https://support.google.com/keep/answer/3003125 (retrieved 2026-11-29)
Source: https://support.google.com/keep/answer/2888246 (retrieved 2026-11-29)
Source: https://support.google.com/keep/answer/6395566 (retrieved 2026-11-29)
Source: https://support.google.com/keep/answer/2888240 (retrieved 2026-11-29)

### Chrome extension (web clipping, documented)

- Right-click selected content → "Save selection to Keep" or "Save image to Keep" — selection/image capture only.
- Click the Keep toolbar button to save the current webpage as a note.
- Right-click the toolbar button → "New blank note".
- **Documented behavior change**: "Starting December 5, 2022, notes created in the Chrome extension won't save automatically. To open and edit your notes associated with a URL, go to keep.google.com." (Stated as written; the practical effect — e.g. whether the page URL is still attached — is not further specified on the page. [U])
- There is no full-article reader-mode clipping documented: the extension captures selection, image, or a page link — a much lighter model than Evernote/Reader.

### Note types (documented)

- Text, List, Image, Drawing, Audio (voice recording; playback and delete supported).
- Text formatting: bold, italic, underline, heading styles (H1, H2, Normal), with "Remove formatting" — formatting applies to selected text.
- Image notes: take photo or choose from library; multiple images per note; **photos taken via Keep are not added to the device photo library** (documented).
- Default note type configurable ("Create text notes by default"); long-press Create for other types. Also: Wear OS watch creation, Google Assistant voice note creation.

## 2. Search & OCR

Source: https://support.google.com/keep/answer/2888263 (retrieved 2026-11-29)

- Free-text search across notes plus **filter chips**:
  - **Types**: reminders, recordings, URLs, other types.
  - **Labels**: by user labels.
  - **Things**: automatic categories "such as books, music, travel, and more" (auto-classification surface — no user-defined ontology documented).
  - **People**: notes shared with specific people.
  - **Colors**: by note color.
- **OCR (documented, narrowly stated)**: the search page says exactly: "You can search for text in photos, such as images of receipts, by typing the words in the photo. (Available in English only.)" This documents ONE restriction: photo-text **search** is English-only. It does NOT say anything about other extraction paths (e.g. Grab Image Text into the note body), and it does not state whether non-English (e.g. Arabic) text in photos is indexed at all — both are [U] unless another fetched page says so.
- No advanced search grammar (no operators, no date filters) documented for Keep — search is keywords + chips. [U — no operators page exists in Keep help.]
- "Grab image text" (extract image text into the note body): not found on the official pages fetched; community threads reference it; its language support is [U].

## 3. Labels, colors, pins

Source: https://support.google.com/keep/answer/6191044 (retrieved 2026-11-29)

- **Hard limit: up to 50 labels per account** (documented).
- Label add/remove via checkbox list on a note; create inline by typing a name; multi-select notes for bulk labeling; labels shown at the bottom of the note.
- Rename/delete labels from Menu > Edit labels.
- Colors + background images per note from a gallery; bulk recolor via multi-select.
- Pin to top of feed.
- **Sharing isolation (documented)**: "If you're sharing a note, only you'll be able to see your labels, colors, and pins." Organization metadata is per-user, not shared with collaborators.
- No nested labels, no folders documented.

## 4. Reminders & resurfacing

Source: https://support.google.com/keep/answer/3187168 (retrieved 2026-11-29)

- **Timed reminders only** on the current page: "Reminders send notifications in the set up date and time **and 24 hours after**" (a built-in second nudge).
- Recurrence selectable at creation ("select the time, date, and recurrence").
- **Cross-app integration**: a Keep reminder also appears in **Google Tasks and Google Calendar** (and is editable from Keep, Calendar, Tasks, or **Gemini**); if multiple apps are installed, notification delivery follows priority: Google Tasks first, then Google Calendar. Reminder _title_ is editable only through Calendar/Tasks/Gemini.
- Deleting semantics (documented): deleting a reminder in Calendar/Tasks leaves the note; deleting a note with a reminder offers deleting both or just the note; **archiving a note has no effect on its task**.
- Reminders view (Menu > Reminders) lists all notes with upcoming reminders; **unattached reminders** (reminders whose note is gone) surface in a Review notification and can be deleted individually.
- Default reminder times for morning/afternoon/evening are user-configurable.
- Location-based reminders: not documented on the current page [U — historically existed; current docs describe timed only].
- Resurfacing beyond reminders: pin, archive/unarchive, Things auto-categories, and the search chips. No spaced-repetition or read-later queue mechanics documented.

## 5. Sharing & collaboration

- Notes sharable with collaborators who can see and edit (per "How to use Google Keep" and share page; collaborators appear in export metadata). Organization metadata stays private (section 3).

## 6. Import / export

Source: https://support.google.com/keep/answer/10017039 (retrieved 2026-11-29)
Source: https://support.google.com/keep/answer/6320648 (retrieved 2026-11-29)

### Export (Google Takeout)

- Full-account export via Google Takeout ("download your data"). Documented contents:
  - Note content (text, list items)
  - Note attachments (voice recordings, drawings, images)
  - Note color
  - Note state (pinned and archived)
  - Note collaborators
  - User's list of note labels
- Work/school accounts: some data may be unavailable for download; super admins can export organization data.
- Takeout emits HTML + JSON per note [U — Takeout file formats not specified on the fetched page].

### Per-note export

- **Copy to Google Docs** from the note's More menu; open the resulting Doc in place.
- Send to other apps (e.g. Gmail, Drive) via the share sheet.

### Import

- **No import path documented.** Keep has no official bulk import; migration pages cover only the retired Keep Chrome app. [U]

## 7. Bilingual / i18n mechanics (OBSERVED PRODUCT BEHAVIOR ONLY)

- **Photo-text search is documented "Available in English only"** (search page, retrieved 2026-11-29). Scope of the claim: the search feature only. Whether Arabic text in photos is indexed, and whether Grab Image Text supports Arabic: [U] — no fetched official page says either way.
- UI language: not documented on fetched Keep pages; Keep follows the Google account/device language [U]. Arabic UI, RTL layout, Hijri calendar: [U] no official statement found in fetched pages.
- Reminder date/time handling with recurrence exists; locale-specific calendar systems (Hijri) not documented. [U]
- Localization workflow: vendor-internal. [U]

## 8. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

- Keep's model is the "zero-friction capture" end of the spectrum: a note is one card with title + body + attachments + color + labels + reminder. For Learning Hub's capture inbox this suggests a minimal record `{id, title, body, type(text|list|image|audio|drawing), labels[], color, pinned, archived, reminder_id}` with no forced organization.
- **Search chips over an auto-classifier** (Types/Things/Colors/People) is a cheaper alternative to a query DSL for a first search pass: enumerate filter dimensions instead of parsing grammar.
- **Reminder-as-task entity shared across surfaces** (Keep/Calendar/Tasks, priority-ordered notification delivery, title edited elsewhere) is a cautionary design: one reminder object synced to multiple apps creates split-brain edits; Learning Hub should keep reminders internal and single-sourced.
- The **50-label hard cap** and per-user-private organization metadata are concrete product decisions worth noting for the data model (label table per user even on shared notes).
- **Copy-to-Docs** pattern = one-click handoff from capture store to long-form editor; Learning Hub could offer "copy to note editor / export to Markdown" per captured card.
- Keep shows what NOT to build for this lane: no import, photo-text search documented English-only, no search grammar — gaps Learning Hub (local-first, Arabic-speaking owner) can beat.

## 9. Acceptance criteria (PROPOSED, UNEXECUTED — nothing was tested)

1. Capturing a URL creates a card containing title, source URL, and optional selection text in under 2 s. (unexecuted)
2. Search supports free text plus simultaneous chips for label, type, and color; results honor all active chips. (unexecuted)
3. A photo of an English receipt is findable by a word visible in the photo (mirrors Keep's documented English-only photo-text search). Whether Arabic text in photos is searchable in Keep is [U]; Learning Hub target would be Arabic+English regardless. (unexecuted)
4. Setting a reminder fires a notification at the chosen time and a second notification 24 h later if untouched. (unexecuted)
5. Archiving a card with a pending reminder still fires the reminder. (unexecuted — mirrors Keep's documented archive/task independence)
6. Labels on a shared card are invisible to the collaborator. (unexecuted)
7. Full-account export produces files containing content, attachments, color, pin/archive state, collaborators, and labels. (unexecuted)
8. Creating a 51st label is rejected with a clear error. (unexecuted — mirrors Keep's 50-label cap; Learning Hub may choose no cap.)

## 10. Gaps

- Grab-image-text official doc, keyboard shortcuts page, archive page, iOS-specific behaviors: identified, not fetched. [U]
- Takeout export file formats (HTML/JSON structure): not specified on fetched page. [U]
- Keep API (Google Keep API exists for Workspace): out of consumer-doc scope, not fetched. [U]
- Location reminders: not documented currently; historical feature status unresolved. [U]
