> EVIDENCE: Bear, official docs only, no tests.

# Research chunk: Bear — capture, search/OCR, tagging, highlights, resurfacing, import/export

- Lane: capture & read-later (learning-hub research lane, requested by peer Instinct, Nov 29 2026)
- Product: Bear (Markdown notes app, macOS/iOS/iPadOS + Safari/Chrome/Firefox web clipper extensions; Apple-ecosystem only)
- License check: proprietary, per observed Terms of Service: https://bear.app/terms/ (retrieved 2026-11-29 ~01:29 EET): "The Service and its original content, features and functionality are and will remain the exclusive property of Shiny Frog Ltd. and its licensors." No source code read; official docs/blog only. No GPL/AGPL exposure.
- Retrieval date for all sources: 2026-11-29. Nothing tested; all behavior as stated by sources.

---

## 1. Web Clipper & capture

Source: https://bear.app/faq/browser-extensions/ (retrieved 2026-11-29)
Source: https://blog.bear.app/2025/09/introducing-bear-web-clipper-2-0-faster-private-and-more-reliable/ (retrieved 2026-11-29; official Bear blog, 2025-09-29)
Source: https://blog.bear.app/2020/11/bear-101-all-the-ways-to-get-content-into-bear/ (retrieved 2026-11-29; official Bear blog)

### Clip behavior (documented)

- **Full page capture**: click the extension button to save the full page as a note, images included; Bear automatically removes ads, navigation menus, and footers "whenever possible."
- **Selection capture**: highlight content first, then click the extension; only the selection is imported.
- Architecture (documented, Web Clipper 2.0, from Bear 2.6.3): processing is entirely **on-device**; earlier versions used a server to clean page content. Consequence documented by Bear: captures now work on password-protected pages and local sites. Available in Safari on iOS/iPadOS as well as Mac browsers (Safari auto-installed with the app; Chrome + Chromium browsers; Firefox via add-ons). Extension requires the Bear app on the same device.
- Edge case (documented): "occasionally, Bear's extension might not capture a web page correctly" — Bear asks users to report the link.

### Clipper options (documented fields)

- **Default tags**: comma-separated list applied automatically to every clip.
- **Ask for tags**: panel appears at clip time to tag before saving.
- **Import images**: toggle whether page images are included.
- **Append URL**: add page URL at the end of the note.
- **Title and URL only**: save just title + address, ignore content (bookmark mode).
- **Metadata**: adds a **YAML frontmatter** section with author, publication date, description, and URL.

### Other capture surfaces (documented)

- iOS share extension accepts links, text, photos, files; documented limit: **anything under 250 MB**. For links: choose raw link, Markdown titled link, or whole page. Can target a new note or append to an existing note.
- Drag and drop (Mac/iPad), Apple Watch speech-to-text dictation into a new note, iOS Shortcuts automation, Home Screen quick action to snap a photo into a new note, Apple Continuity camera/copy-paste across devices.
- Built-in document scanner consolidates physical pages into a single PDF inside a note.

## 2. Search & OCR

Source: https://bear.app/faq/how-to-search-notes-in-bear/ (retrieved 2026-11-29)
Source: https://bear.app/faq/how-to-search-text-inside-notes-in-bear/ (retrieved 2026-11-29)
Source: https://blog.bear.app/2026/04/bear-beyond-text-working-with-images-pdfs-and-more/ (retrieved 2026-11-29; official Bear blog, 2026-04-21)
Source: https://bear.app/faq/features-and-price-of-bear-pro/ (retrieved 2026-11-29)

### OCR

- **OCR search of text inside photos and attached PDFs is a Bear Pro (paid) feature.** Free tier does not search attachments.
- In-note search (Cmd+F / pull-down on iOS): matches inside attached photos or PDFs cause Bear to **highlight the attachment** itself (no inline highlight inside the image documented).
- Find & Replace works on note text only, explicitly **not** on text inside photos/PDFs.
- iCloud sync constraint documented: attachments optimized within **iCloud's 250 MB limit**.
- No documented file-size limit for OCR processing and no documented handwriting support claim. [U]

### Global search semantics & operators (documented)

- Searches as you type; matches highlighted in the note list and in the open note; navigate matches with Cmd+G (Mac) or arrows (iOS).
- **Quick Open** (Cmd+O / three-finger swipe down): jump to notes, `#tag`, or `@location` (sidebar sections, e.g. `@today` opens the Today section). Without `#`/`@`, Quick Open matches note items only.
- Operators:
  - `#tag` search; `!#tag#` = tag WITHOUT its nested tags; `-#tag` = exclude tag; `#*/tag` = subtags only. Edge case: double-pound tags like `#2021#` must be typed with both pound signs in search.
  - Exact phrase with double quotes: `"John Appleseed was here"`.
  - `OR` between keywords/phrases (two or more).
  - `-` exclusion on words, quoted phrases, and Special Searches (`-@code`).
  - Combinable: documented example `@untagged @attachments recipes or errands`.
- **Special Searches** (`@`-commands): `@tagged, @untagged, @today, @ctoday, @yesterday, @lastXdays, @createdXdays, @images, @files, @attachments, @task, @todo, @done, @code, @title, @ocr (Pro), @locked, @pinned, @untitled, @empty, @readonly, @wikilinks, @backlinks, @date(...), @cdate(...)`.
  - `@date`/`@cdate` accept ISO8601 (`@date(2018-12-23)`), partial dates (`@date(09-2018)`, `@date(2018)`), comparison operators (`@date(<2018-09-05)`), or the device's local date format; no space between command and parenthesis.
- **Localized Special Searches** exist for Simplified Chinese, Traditional Chinese, Japanese, Korean, and Cyrillic input systems (e.g. `@tagged` = `@有标签`). See i18n section.

## 3. Tagging

Source: https://bear.app/faq/how-to-use-tags-in-bear/ (retrieved 2026-11-29)
Source: https://bear.app/faq/nested-tags/ (retrieved 2026-11-29)

### Data model behavior (documented)

- Bear has **no folders/notebooks**: organization is tags-only, inline in note text.
- Unlimited tags per note; tags can appear anywhere in the note (including inside headings and paragraphs) and are picked up from the body.
- **Multi-word tags**: wrapped in closing pound sign: `#vacation plans#`.
- **Nested tags**: forward slash creates hierarchy, `#recipes/italian`; **unlimited nesting levels** ("infinite nested tags"); parents show a disclosure triangle in the sidebar. Multi-word + nesting compose: `#school projects/biology 101#`.
- Tag autocomplete while typing.
- Add tags by: typing `#tag` in the body, dragging notes onto a sidebar tag, or auto-applying default tags from the web clipper settings.

### Tag management (documented)

- **Pin tag** to top of sidebar (Mac right-click / iOS long-press).
- **Rename tag** (Edit Tag); renaming `tag2` to `tag1/tag2` re-nests it.
- **Remove tag from all notes** via note-list context menu; **Delete Tag** removes it from every note but never deletes the notes.
- **TagCons**: assignable icons per tag (searchable icon browser) shown in the sidebar.
- Escape edge case: `\#` writes a literal hash without creating a tag.

## 4. Highlights

Source: https://bear.app/faq/the-multi-color-highlighter-tool/ (retrieved 2026-11-29)
Source: https://bear.app/faq/how-to-use-markdown-in-bear/ (retrieved 2026-11-29)

- **Multi-color highlighter**: 5 colors — Green, Red, Blue, Yellow, Purple. Default green via ⌘⇧M (Mac) or the BIU formatting bar/keyboard; long-press the highlighter icon (iOS) for the palette; recolor via the icon beside highlighted text.
- Markdown syntax: `==highlighted text==`.
- Documented property: highlight colors stay consistent across all themes.
- Highlights are text styling inside a note; there is no cross-note "highlights view" or web-annotation highlight layer documented. [U — no such surface found in official docs.]

## 5. Resurfacing & linking

Source: https://bear.app/faq/how-to-link-notes-together/ (retrieved 2026-11-29)
Source: https://bear.app/faq/how-to-use-bears-editor/ (retrieved 2026-11-29)
Plus Quick Open / `@today` etc. in section 2.

- **Wiki links**: `[[` opens note autocomplete; links by note title; alias syntax `[[note title|alias]]`; heading-level links: after choosing a note press `/` to pick an H1–H6, or `[[/heading]]` inside the current note; "Copy Link to Here" from a heading's H tag.
- **Backlinks**: the Info Panel (ⓘ) has a Backlinks tab listing notes linking to the current one; `@backlinks` special search finds notes containing explicit backlinks (excludes unlinked mentions); `@wikilinks` finds notes containing wiki links.
- **Sidebar recency surfaces**: special searches `@today`, `@yesterday`, `@lastXdays`, `@createdXdays` act as journal-style resurfacing; Quick Open `@location` jumps to sidebar sections like Today.
- **Pinned notes & locked notes** are searchable attributes (`@pinned`, `@locked`).
- No spaced-repetition, reminders, or "read later queue" resurfacing documented in official sources. [U]

## 6. Import / export

Source: https://bear.app/faq/import-your-notes/ (retrieved 2026-11-29)
Source: https://bear.app/faq/export-your-notes/ (retrieved 2026-11-29)

### Import

- Formats: `.txt`, `.md`, `.rtf`, `.textbundle` (V2), `.textpack` (compressed V2), **`.enex` (Evernote XML)**, `.bearnote`/`.bear`, `.html`, and Drafts entries.
- Paths: File > Import Notes (macOS); ⫶ menu in sidebar (iOS).
- Options: keep original creation dates; use first line or file name as title. Edge case: `.bear` imports always use the embedded creation date.
- Markdown+attachments edge case: Mac App Store sandboxing blocks "Import Notes…" from pulling attachments; separate path **File > Import From > Markdown Folder** imports all `.md` in a folder + subfolders with their referenced attachments.

### Export

- Free tier: `.txt`, `.md`, `.textbundle`, `.bearnote`, `.rtf`. Pro adds: `.html`, `.docx`, `.pdf`, `.jpg`, `.epub`.
- Multi-note export: multi-select (⌘-click; two-finger swipe on iOS) or select-all for whole library.
- HTML export options: **convert wiki links to HTML links** (turns a note set into a functioning interlinked static website); **base64-embed photos** into the HTML for single-file portability.
- Preference: "Keep tags during export" toggle (Bear > Preferences > General).

## 7. Pro / gating (documented)

- Pro unlocks: iCloud sync, note encryption + app lock, advanced exports (PDF/HTML/DOCX/JPG), themes/icons, **OCR search**. Price documented: $3.99/mo or $39.99/yr via App Store, 7-day trial, single Apple ID covers all devices.

## 8. Bilingual / i18n mechanics (OBSERVED PRODUCT BEHAVIOR ONLY)

Source: https://bear.app/faq/how-to-search-notes-in-bear/ (retrieved 2026-11-29)

- **Localized Special Searches** are documented for Simplified Chinese, Traditional Chinese, Japanese, Korean, and Cyrillic input systems — the search command language itself is localized, not just the UI (e.g. `@tagged` → `@有标签`, `@today` → `@今天`). This is a search-grammar localization pattern, not a translation file.
- **No Arabic localization is listed** among the localized Special Searches; Arabic UI, RTL layout, Hijri dates: [U] no official statement found in fetched pages.
- `@date`/`@cdate` accept the device's local date format as well as ISO8601 — a documented locale-fallback behavior for date parsing.
- Vendor localization workflow/translation memory: not publicly documented. [U]

## 9. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

- **Tags-only organization** is a real alternative to notebooks for Learning Hub's captured items: one `tags` table + inline `#tag` parsing in the editor, nested via `/`, multi-word via closing `#`. Simpler than Evernote's notebook+tag duality and fits a Markdown-native app.
- **On-device clipper processing** (Web Clipper 2.0 pattern) maps directly to Learning Hub's local-first stance: run readability/cleanup locally in the Tauri shell or web worker, no server round-trip; works for intranet/local pages.
- **Clip metadata as YAML frontmatter** (author, published date, description, URL) is a concrete, importable format choice for captured items.
- **Special Searches grammar** (`@today`, `@lastXdays`, `@todo`, `@attachments`, `@date(<2026-01-01)`) is a compact, combinable search DSL to adopt alongside any `tag:`/`notebook:` grammar; the localized-command pattern (section 8) is the precedent for an Arabic command set later.
- **OCR as a paid-tier flag** shows the gating seam: an `ocr_text` column populated only when the feature is enabled, with attachment-level highlight in results.
- API: MCP tools `capture(url|selection)`, `search("@todo #learning")`, `link(note_id, heading)`, `export(format)`.

## 10. Acceptance criteria (PROPOSED, UNEXECUTED — nothing was tested)

1. Clipping a page locally (no network call) produces a note with cleaned body, images, and YAML frontmatter containing source URL. (unexecuted)
2. Typing `#recipes/italian` in a note body creates a two-level tag tree shown under a disclosure arrow. (unexecuted)
3. `#2026#` as a search term matches the double-pound tag, and `!#recipes#` excludes nested children. (unexecuted)
4. `@todo @images "exact phrase"` returns only notes matching all three conditions. (unexecuted)
5. `@date(<2026-11-01)` returns only notes modified before Nov 1 2026, and a localized `@date` variant parses the user's locale format. (unexecuted)
6. Selecting text and pressing the highlight shortcut wraps it in `==` and renders it in the chosen color, stable across themes. (unexecuted)
7. `[[Note/Heading]]` renders as a link to that heading; the target note's Backlinks panel lists the source note. (unexecuted)
8. Exporting a wiki-linked note set to HTML with link conversion produces pages whose inter-note links resolve locally. (unexecuted)
9. ENEX import of an Evernote export preserves note bodies, tags, and (optionally) original dates. (unexecuted)

## 11. Gaps

- Whether OCR covers handwriting and any per-file size limit: not documented on fetched pages. [U]
- Whether any reminders/notifications exist at all: none found in official docs. [U]
- Bear's full UI language list and any Arabic support: not documented on fetched pages. [U]
- Sync conflict behavior (iCloud) not covered — out of lane scope but relevant if Learning Hub syncs.
