> EVIDENCE: Evernote, official docs only, proposals separated. Replaces the earlier copy, zero extra credit. Arabic and RTL not proven. Terms: https://evernote.com/legal/terms-of-service (restricted software-use grant only, no claim about third-party components). Still needs a clipper and Reader comparison.

# Research chunk: Evernote — capture, OCR/search, tagging, resurfacing, import/export

- Lane: capture & read-later (learning-hub research lane, requested by peer Instinct, Nov 29 2026)
- Product: Evernote (web, desktop Mac/Windows, mobile iOS/Android, Web Clipper browser extension)
- License check: proprietary closed-source, per observed Terms of Service: https://evernote.com/legal/terms-of-service (retrieved 2026-11-29 ~01:29 EET): "we hereby grant you a personal, worldwide, royalty-free, non-transferable, non-sublicensable, non-assignable and non-exclusive license to use the Evernote Software provided to you for the sole purpose of enabling you to use the Evernote Software and enjoy the benefit of the Evernote Service, subject to these Terms ... You do not obtain any other right or interest in the Evernote Software or the Evernote Service." No public source code was read or copied. Research is from official help-center documentation only; behavior descriptions are paraphrases, not copied code. No GPL/AGPL exposure.
- Arabic/RTL: no RTL UI or Arabic-language behavior observed on any fetched page; product-level i18n findings in section 8. [U]
- Retrieval date for all sources below: 2026-11-29.
- Nothing in this chunk was tested or executed; all behavior is as stated by the sources.

---

## 1. Web Clipper (capture)

Source: https://help.evernote.com/hc/en-us/articles/209125877-Evernote-Web-Clipper-Quick-Start-Guide (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/208314738-Evernote-Web-Clipper-settings (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/209125827-Clip-formats (retrieved 2026-11-29)

### Clip types (behavior as documented)

- **Article**: auto-detects and clips the main section of a blog/news/web page, ignoring the rest. The captured area can be modified with on-screen `+` / `-` buttons or keyboard arrow keys.
- **Simplified article**: strips formatting and layout for a distraction-free reading view of the content.
- **Full page**: saves a static copy of the entire page preserving original format, layout, design, and navigation elements.
- **Bookmark**: saves the URL, an auto-generated page thumbnail, and a text snippet; user can add comments to the clip.
- **Screenshot**: captures a static snapshot of the visible screen; user can then crop and annotate with text, shapes, stamps, and other visual callouts.
- **PDF**: if a PDF is open in the browser, the entire PDF is saved as an attachment to a new note. Edge case: unavailable on Firefox due to browser restrictions (per the docs).
- **Selection**: if text or pictures are selected on the page before opening the clipper, only the selection is saved.
- **Multi-Select**: user hovers and clicks specific sections of a page to combine several chosen fragments into a single note.
- **Custom clips for popular sites**: special per-site formats for Gmail, Amazon, LinkedIn, and YouTube let the user check/uncheck which sections of the page to keep; the result is a clean editable note.

### Pre-save organization (documented fields on every clip)

Before saving, the user can set:

1. **Title** — rename the default clip title.
2. **Notebook** — pick destination notebook; Evernote predicts the most likely notebook based on past organization.
3. **Tags** — one or more tags; removable via an X on each.
4. **Remark** — free-text comment attached to the clip.

### Smart filing

Automatically suggests a related notebook and/or tag for new clips based on similarity of the new clip to previous clips. Configurable: default notebook destination, auto tag, or smart filing for either/both.

### Settings (documented options)

- Appearance: dark / light mode.
- Notebook destination: default notebook or smart filing.
- Tag selection: fixed auto-tag or smart filing.
- Default clip action: one of Article, Simplified Article, Full Page, Bookmark, Screenshot.
- After clip: what the clipper does post-save.
- Related results: optionally shows the user's Evernote content alongside regular web search results (a resurfacing surface).
- PDF page button: enable/disable the "Save to Evernote" button on PDF pages viewed in the browser.

### Platform notes / edge cases

- Documented browser support: Chrome, Safari, Firefox, Opera, Edge, IE7+ (Windows only); docs note clip-type support varies across browsers.
- All clipped content is fully searchable after saving, including text inside images (OCR, section 2).

---

## 2. Search & OCR mechanics

Source: https://help.evernote.com/hc/en-us/articles/360040282613-Search-overview (retrieved 2026-11-29; page shows "Updated August 31, 2026")
Source: https://help.evernote.com/hc/en-us/articles/209005647-Find-what-you-need (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/37423805275539-If-scanned-PDFs-are-not-appearing-in-your-search-results (retrieved 2026-11-29)

### OCR / content indexing

- **PDF & Document Search**: finds text inside PDFs, Microsoft Office files, images, presentations, and scanned documents. Documented limit: **PDF files up to 52 MB per file** are processed for search; larger files are not processed.
- **Handwriting search**: photos/attached images are OCR'd, including handwritten text.
- **Audio/video transcript search**: transcripts of audio recordings and video attachments are searchable; when a term matches spoken content, the matching moment is highlighted on the audio waveform so the user can jump straight to it. Older recordings' transcripts are also searchable. Recordings without a transcript can be transcribed with "AI Transcribe" and then become searchable.
- **Scanned-PDF edge case (documented)**: multifunction-printer scans may embed a hidden OCR text layer; Evernote then fails to index both the visible and handwritten content. Diagnostic: copy-paste PDF text into an editor; garbled paste = hidden text layer. Documented scanner settings to avoid it: disable OCR/Text Recognition in printer settings; scan type Color or Grayscale (not Text/Mixed); file type "PDF (Image Only)".

### Text matching semantics (documented exactly)

- Default search = exact word matching across note content, titles, and tags. Every typed word must be present (implicit AND), in any order, unless quotes are used.
- Tokenization: both query and note content are split into word lists, ignoring punctuation, symbols, and formatting. Documented example: query `City! SPATULA For Bargains...` is processed as `["spatula","city","for","bargains"]`.
- **Partial matches are prefix-only**: a term matches words/numbers that START with it. `ball` matches `ballmachine` but not `softball`; `012` matches `012-3456789`, but `4567` or `789` do not match that number.
- Punctuation cannot be searched for; `!hello`, `hello!`, `hello` are equivalent.
- `*` is a wildcard only at the END of a word: `run*` matches running/runner/runway, not `overrun`.
- Double quotes force exact phrase sequence: `"project plan"` does not match "Project business plan".
- Multiple spaces collapse to one. Case-insensitive throughout.

### Search UX surfaces (documented)

- Centered search modal; default state before typing shows: recent searches, saved searches, recent notes grouped by **Today / Yesterday / Past 7 days / Past 30 days / Older**, and filters at the bottom.
- As-you-type "Go to..." suggestions for notes, notebooks, stacks, spaces, tags; title matches prioritized over content matches; non-note entities match on title only.
- Edge case: advanced search syntax is NOT applied in as-you-type suggestions; it applies only after pressing Enter/Return.
- Results list shows the line where the keyword matched (not just the note's first line). Opening a result jumps to the first match with Find in Note already open and the query carried over.
- Highlighted matches cover: plain text, text inside images (OCR incl. handwriting), text inside PDFs/attached documents, audio/video transcripts, and inline tags in the note body. Opening a note from a "Go to..." suggestion shows NO highlighting and no Find in Note.
- Filters: tags, created date, updated date, located in (notebook/stack/space), reminders.
- iOS Spotlight indexes note titles, allowing system-level search into Evernote notes.
- No search-history view; recent searches only appear in the modal's default state.

### Advanced search syntax (operators)

Source: https://help.evernote.com/hc/en-us/articles/208313828-Use-advanced-search-syntax (retrieved 2026-11-29)

Modifier grammar `operator:value`, combinable; categories: scope, core note property, attribute, advanced content. Documented operators:

| Operator                | Behavior (as documented)                                                                                                                                                                                                                                                                                                                                                                                                                          | Example                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `intitle:`              | match within note title                                                                                                                                                                                                                                                                                                                                                                                                                           | `intitle:coffee`                               |
| `notebook:`             | restrict to a notebook                                                                                                                                                                                                                                                                                                                                                                                                                            | `notebook:Finance`                             |
| `stack:`                | restrict to a stack                                                                                                                                                                                                                                                                                                                                                                                                                               | `stack:Contracts`                              |
| `any:`                  | OR across following terms (default is AND)                                                                                                                                                                                                                                                                                                                                                                                                        | `any: pizza beer`                              |
| `tag:` / `-tag:`        | tagged / not tagged; `tag:*` = has any tag                                                                                                                                                                                                                                                                                                                                                                                                        | `tag:medical`                                  |
| `created:` / `updated:` | on/after date; formats `YYYYMMDD` or relative `day-1`, `week-2`                                                                                                                                                                                                                                                                                                                                                                                   | `created:day-2`                                |
| `resource:`             | notes containing a MIME type; `*` allowed                                                                                                                                                                                                                                                                                                                                                                                                         | `resource:application/pdf`, `resource:audio/*` |
| `source:`               | creating app/source, e.g. `mail.smtp`, `web.clip`, `web.clip7`, `mobile.share.extension`, `mobile.*`                                                                                                                                                                                                                                                                                                                                              | `source:web.clip`                              |
| `todo:`                 | checkbox state: `true` (checked), `false`, `*` (any). Not available offline.                                                                                                                                                                                                                                                                                                                                                                      | `todo:false`                                   |
| `encryption:`           | notes with encrypted text; no value. Not available offline.                                                                                                                                                                                                                                                                                                                                                                                       | `encryption:`                                  |
| `contains:`             | structural content types. Not available offline. Values include: `address, fileArchive, attachment, fileAudio, calendarEvent, enTodo, enCodeblock, contact, date, fileDocument, email, enCrypt, urlGoogleDrive, fileImage, numberInteger, list, numberReal, fileOffice, filePdf, numberPercent, person, phoneNumber, filePresentation, numberPrice, fileSpreadsheet, table, task, taskCompleted, taskNotCompleted, time, url, fileVideo, webclip` | `contains:webclip`                             |

- Negation with `-` works on filters and plain keywords: `-tag:completed`, `-potato` (excludes notes containing "potato", though the doc notes "Mash four potatoes together" still returns — tokenization detail: `potatoes` is a different word than `potato`).
- Boolean search: `AND`, `OR`, `NOT`, parentheses. (Separate doc: https://help.evernote.com/hc/en-us/articles/4405520390291-Use-Boolean-search-for-targeted-search-results — referenced, not yet fetched [U].)
- Full operator library lives in Evernote's "Search Grammar" specification [U — referenced but not fetched].
- Offline edge case: operators requiring server processing (`todo:`, `encryption:`, `contains:`) are not available offline.

### Semantic search (meaning-based)

Source: https://help.evernote.com/hc/en-us/articles/45706285591955-Semantic-search (retrieved 2026-11-29; page shows "Updated November 24, 2026")

- Mechanism (documented): each note is converted into an **embedding** (numerical representation of meaning); queries are embedded too; similarity comparison finds notes about the same topic even with different words. Embeddings are generated during the normal indexing process (same pipeline as keyword + OCR) and stored within Evernote's infrastructure, stated as anonymized and never shared externally / never used to train models.
- Indexing edge case: feature may take a few hours to work while content is being indexed.
- Results composition: **Direct matches** (literal), **Smart notes** (semantically related, marked with a magnifying-glass icon, mixed into the standard result list), and **Quick answer** (short AI-generated answer with the source notes shown) at the top for question-like queries.
- Quick answer gating (documented): only for question-like structures — queries ending with `?` or starting with words like "who/what/when/how"; deliberately NOT generated for short/vague inputs like "meeting notes" or "budget report". Broader questions can be handed to an "Ask AI Assistant" conversation.
- Smart notes gating: appear only when the query contains free text; a query of only filters/operators (e.g. `tag:Work created:day-7`) yields exact-match results only.
- Availability: all plans, desktop/web/mobile; can be disabled in Settings > Preferences > AI features.
- Multi-language: queries can match notes written in other languages; answer language chosen from query + note language.
- Semantic search also covers text in images, tasks, tags, and attachments via OCR indexing.

---

## 3. Tagging & organization

Source: https://help.evernote.com/hc/en-us/articles/39651699994003-Tags-overview (retrieved 2026-11-29; "Updated November 19, 2026")
Source: https://help.evernote.com/hc/en-us/articles/57097131154835-Tags-view-color-organize-and-manage-your-tags (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/209005637-Organize-with-notebooks (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/360050105293-Filter-your-notes-list (retrieved 2026-11-29)

### Data model behavior (documented)

- A note lives in exactly ONE notebook but can have MULTIPLE tags.
- Notebooks group into **stacks**; stacks are personal-only and cannot be shared.
- Tags support **nesting** (sub-tags forming a tag tree).
- Tags support **color**: 48 colors, all readable in both light and dark mode.

### Tag creation paths

- Sidebar Tags section (hover `+` or New tag button); desktop keyboard shortcut Cmd/Ctrl + `'`.
- Note footer "Add tag" button; type to pick existing or create new.
- **Inline `#`**: typing `#` anywhere in the note body opens tag autocomplete to pick or create a tag without leaving the editor (desktop, web, mobile).
- From search in a tag picker: if nothing matches, create the tag directly from the search.
- Tag suggestions while typing are ranked: recently used and most used first; matching substring highlighted in each name; keyboard navigable (arrows + Enter).

### Tags view (dedicated management surface, rolling out gradually)

- Table or grouped display; sort by Name, Notes (count), Sub-tags (count), Last used, Creation date, Created by.
- Filter by Color, Tag parent, Last used. Hierarchy mode toggle (nested tree vs flat list). Search by name, with "reveal nested tags around match".
- Bulk ops: multi-select tags to recolor, nest (drag onto another tag), or delete at once; drag-to-rearrange; "Drop here to move to top level" area to un-nest; Undo offered after moves/creates/edits/nests.
- Note preview panel next to the tag list; with several tags selected it shows notes having ANY selected tag, switchable to ALL; bulk tag add/remove and delete on selected notes.
- AI Assistant can recolor/nest tags on request (documented example: "Nest @Rome and @Paris under @Travel").
- Teams accounts: tags deletable only via Admin Console; member rename/recolor only if admin allows; disallowed actions greyed out with explanation; "Created by" column.

### Tag constraints / edge cases

- Tags cannot be added to shared notes / notes in shared notebooks.
- Deleting a tag: personal accounts from the tag menu; confirmation required.
- Filtering notes by tag offers include-sub-tags or exclude-sub-tags options.
- Documented practice tips: consistent prefixes ("Project-", "Client-"), shortcuts for frequent tags, periodic pruning.

### Notes-list filters

Tags, Located in (notebooks/stacks/spaces), Created (date or range), Updated (date or range). Applicable pre-search (list) or post-search (results); suggested filters appear above results when applicable; a search + filter set can be saved as a saved search.

---

## 4. Resurfacing mechanics

Source: https://help.evernote.com/hc/en-us/articles/208314338-Add-a-note-reminder (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/1500003792141-Tasks-Overview (retrieved 2026-11-29; "Updated June 18, 2026")
Source: https://help.evernote.com/hc/en-us/articles/208313858-Use-note-history-to-view-and-restore-older-versions-of-a-note (retrieved 2026-11-29)
Plus Related results from Web Clipper settings (section 1) and saved searches / recent-notes grouping (section 2).

- **Note reminders**: any note can carry a reminder with optional date+time. Reminders render as a sortable pinned list at the TOP of the note list for quick access to the notes. Optional email alerts on the day a timed reminder is due. Marking done does not delete the note. Android requires OS-level notification permission.
- **Tasks**: tasks live inside notes (context with clips/images/docs) and in a central Tasks view; two-way sync between them. Task fields: rich-text description (headings, bold, italic, underline, strikethrough, lists, links), one-time or recurring due date, reminders, flag, assignee. A "default task note" (initially "Things to do", starred icon) catches unsorted tasks created outside notes; reassignable. Plan gating: all customers can create/complete tasks; central Tasks view, due dates, recurring schedule, task reminders, flags, assignment require Personal/Professional/Teams. After downgrade, existing task reminder notifications still fire, but task details (other than title) become uneditable and the central view is lost.
- **Saved searches**: save query + filters; editable/deletable; pinnable as shortcuts.
- **Related results**: Web Clipper setting surfaces the user's own Evernote notes next to ordinary web-search results.
- **Note history**: notes are automatically backed up periodically; history view (Mac/Windows/Web only, NOT mobile) lists versions by date; actions: preview, Restore in place, or Export a version as ENEX for import via desktop. Documented recovery path for accidental deletion of part of a note.

---

## 5. Import / export

Source: https://help.evernote.com/hc/en-us/articles/209005557-Export-Notes-and-Notebooks-as-ENEX-or-HTML (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/360035153274-How-To-Import-Notes-and-Notebooks (retrieved 2026-11-29)

### Export

- Desktop-app only (Mac/Windows). **Export is not possible on Evernote Web.**
- Formats: **ENEX** (Evernote XML, `.enex`), **single-page HTML** (one HTML file + one resource folder with all attachments), or **multi-page HTML** (one HTML per note + shared resource folder + an index page linking all).
- Selectable attribute metadata included in export: tags, created date, author, etc. (checkbox list).
- Limits: up to **100 notes per export batch**, or entire notebooks at once.
- ENEX max file size selectable per file: **300 MB to 2 GB**.
- Free accounts can export (no paid subscription required).
- Use cases documented: backups, full download, merging two accounts, moving between personal and business accounts.

### Import

- ENEX import paths: File > Import (Mac/Windows); drag-and-drop the .enex onto a notebook in the nav or note list; double-click the .enex file; Evernote Web via Settings > Import (drag/drop or browse) with per-app import instructions for other apps.
- Destination behavior: imported notes land in a NEW notebook named `Import [file_name]` (Mac) or `Imported notes` (Windows); movable afterward.
- **Notebook structure is NOT preserved on ENEX import** (flat restore), but tags ARE imported automatically.
- Recommended path per docs: desktop app for best experience.

---

## 6. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

Learning Hub is local-first (web app + Tauri native app + MCP server) with a practice/spaced-repetition engine. Where each Evernote mechanic could map:

- **Capture inbox screen**: a "Capture" surface analogous to Web Clipper output — each captured item a record `{id, title, body_html/body_text, source_url, clip_type(article|selection|screenshot|bookmark), remark, notebook_id, tags[], created_at}`. Tauri app could offer a selection-capture hotkey as the local equivalent of the browser extension.
- **OCR pipeline**: background job over attachments; store extracted text in a `attachment_ocr` table keyed to the attachment; prefix-token search index over note title/body/tags + OCR text. Evernote's prefix-only matching and punctuation-stripping tokenization are cheap to replicate with a trigram or prefix index; the 52 MB/file processing limit is a sane default to copy.
- **Search screen**: modal with default state (recent searches, saved searches, recent notes grouped Today/Yesterday/Past 7 days/Past 30 days/Older), as-you-type navigation suggestions, Enter to execute with filters. Search grammar subset: `tag:`, `notebook:`, `created:`, `updated:`, `contains:` with relative dates (`day-N`, `week-N`).
- **Tag data model**: `tags(id, name, parent_tag_id nullable, color, created_by, last_used_at)`, `note_tags(note_id, tag_id)`. Tags view with bulk recolor/nest/delete and undo is a single management screen. `#`-inline tagging in the editor.
- **Resurfacing**: `reminders(note_id, due_at, done_at)` pinned atop the note list; saved searches table; spaced-repetition engine could optionally consume "resurface this note" reminders as review cards — natural fit for Learning Hub's practice engine.
- **Import/export**: ENEX-compatible export (XML schema documented publicly by Evernote [U — schema URL not fetched]) gives users migration both ways; note-history snapshots table `note_versions(note_id, captured_at, content)` with restore/export.
- API: MCP server tools `capture`, `search(query)`, `tag`, `remind`, `export` would expose the whole lane to agents.

## 7. Acceptance criteria (PROPOSED, UNEXECUTED — nothing was tested)

1. Capturing a URL produces a note with title, body, source_url, and chosen clip_type within 5 s on a 1 MB page. (unexecuted)
2. Searching a word matches notes containing words that start with it, and does not match suffix/substring occurrences (`ball` finds `ballmachine`, not `softball`). (unexecuted)
3. An attached image containing the word "invoice" is returned for query `invoice` after the OCR job runs. (unexecuted)
4. `tag:work created:week-1` returns only notes tagged `work` created in the last 7 days. (unexecuted)
5. Creating `#tag` inline in the editor attaches the tag to the note without leaving the editor. (unexecuted)
6. Bulk-nesting two tags under a parent in the tags view, then Undo, restores the flat list. (unexecuted)
7. Exporting 150 notes produces two ENEX files (100 + 50) that re-import with tags intact and notebook structure flattened. (unexecuted)
8. Restoring a note version from history reverts the body and records a new version entry. (unexecuted)

## 8. Bilingual / i18n mechanics (OBSERVED PRODUCT BEHAVIOR ONLY)

Source: https://help.evernote.com/hc/en-us/articles/209005087-Change-your-language-settings (retrieved 2026-11-29)
Source: https://help.evernote.com/hc/en-us/articles/45706285591955-Semantic-search (retrieved 2026-11-29)

- Interface language: Evernote follows the device OS system language "if supported"; there is no in-app language picker and no published list of supported interface languages on that page. Whether Arabic is a supported interface language: [U] no official statement found.
- RTL layout, Hijri calendar, Arabic-specific search handling: [U] no official statement found in any fetched page. Nothing RTL-related was observed.
- Search tokenization is punctuation-stripping and case-insensitive (section 2); no documented stemming or language-specific analyzers. How Arabic morphology (prefixes/suffixes, no-case script) interacts with prefix-only matching: [U].
- Semantic search is documented as multi-language: queries can return relevant notes written in different languages, and the Quick answer language is auto-chosen from query + note language. No per-language list published.
- Localization workflow / translation memory / glossary mechanics: not applicable on the user side (proprietary vendor-localized app); no public localization contract found. [U]

## 9. Gaps / not yet fetched

- Boolean search article and the full "Search Grammar" specification (URLs identified, not read). [U]
- ENEX XML schema reference. [U]
- Evernote's save-email-to-Evernote feature, business-card scanning specifics, and plan limits (upload quotas) not covered here.
- Arabic/RTL support: no official statement found in fetched pages; interface follows OS language "if supported" (section 8). [U]
