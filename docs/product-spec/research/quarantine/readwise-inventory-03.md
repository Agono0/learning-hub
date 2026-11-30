> QUARANTINED (Readwise hold, 2026-11-29): no credit, no reuse, no retrieval. Provenance kept.

> EVIDENCE: Readwise, a re-read. Dedup against Reader, Highlights and gap 9. Docs only.

# Research chunk: Readwise + Readwise Reader — highlights, tagging, resurfacing (SRS), import/export, API

- Lane: capture & read-later (learning-hub research lane, requested by peer Instinct, Nov 29 2026)
- Products: Readwise Reader (read-it-later + RSS + highlighting, web/desktop/mobile) and Readwise Highlights (highlight library + Daily Review resurfacing + exports). They are one account; Reader highlights sync into Highlights automatically.
- **Peer-overlap label: the peer Instinct already holds earlier chunks on Readwise ("Highlights 167", "Reader", "gap9 exports") that this agent does not hold. Everything in this file is a CANDIDATE, unverified against the peer's files — treat as a second independent read of the official docs, not as new/distinct coverage, until the peer confirms otherwise.**
- License check: proprietary, per observed Terms of Service: https://readwise.io/terms-of-service (retrieved 2026-11-29 ~01:30 EET): "Readwise grants you a limited, non-exclusive, non-transferable, revocable license to access and use the Service for your own personal, non-commercial use." No source read; official docs + official API reference only. No GPL/AGPL exposure.
- Retrieval date for all sources: 2026-11-29. Nothing tested; all behavior as stated by sources.

---

## 1. Product split (documented)

- **Reader**: read-it-later app. Saves web articles, PDFs, EPUBs, tweets, YouTube videos, emails/newsletters (dedicated inbox address), RSS feeds (full feed reader with folders). Highlights and notes made anywhere sync both directions.
- **Highlights**: the highlight repository + review engine. Imports highlights from Kindle, Apple Books, Instapaper, Pocket, Snipd, Twitter/X, physical books (OCR), email, CSV, freeform input; resurfaces them via Daily Review, Themed Reviews, Mastery (SRS flashcards); exports to note apps.

## 2. Reader: capture & web highlighting

Source: https://docs.readwise.io/reader/docs/faqs/highlights-tags-notes (retrieved 2026-11-29)

### Browser extension / open-web highlighting

- The Reader browser extension activates an overlay highlighter on the live web page itself: highlight text AND images on the native site without leaving it.
- Documented purposes: read on the original site when its design is better; exception handler when Reader's parsing fails ("we'll never be able to parse 100% of the internet 100% perfectly"); highlight without breaking reading flow.
- **Two-way sync (documented)**: highlights made on the open web appear overlaid on the clean article in Reader apps, and Reader-app highlights appear overlaid back on the open web.
- **Edge case (documented)**: sometimes a highlight's position can't be matched with "sufficient confidence" between platforms; the app notifies the user of the failed match and the highlight remains visible in the Reader web app's Notebook tab instead of inline.
- Speech-bubble icon at save time attaches a note when saving a document (extension and mobile share sheet).

### In-app highlighting mechanics

- Keyboard-first reading: arrow keys move a focus indicator paragraph-by-paragraph; `H` highlights the focused paragraph, `T` tags the highlight, `N` adds a note; `[`/`]` hide sidebars; annotations render in the right margin on wide screens. Limitation: keyboard highlighting is paragraph-level only (finer granularity "on the roadmap").
- **Auto-highlighting**: any text selection converts to a highlight immediately (analog-marker simulation); toggleable via `Shift+H` or Command Palette; holding Alt/Option temporarily disables it for copying.
- **Image highlights**: images can be highlighted (focus + `H`, or select with text); image highlights carry into Readwise Highlights and into note-app exports.
- **Stylus**: Apple Pencil / S Pen / BOOX stylus highlights on contact with text; scroll by swiping in margins. Edge case: PDFs in original view lack smooth stylus support; text view works.
- **No multi-color highlights** (documented): one color; users are directed to use highlight tags as the workflow substitute.
- **Highlight boundary editing**: drag handles at highlight start/end to adjust; dragging handles together **merges two highlights into one**.
- Copy semantics: `Cmd/Ctrl+C` copies focused paragraph; `Copy text` action per highlight.

### Library locations (documented data field)

- Default "Triage" configuration: `inbox`, `later`, `archive`. Alternative "Shortlist" configuration: `later`, `shortlist`, `archive`. RSS items live in `feed` until moved to Library.
- Document categories set by Reader at save time: `article, epub, email, pdf, tweet, rss, video, podcast`.

## 3. Reader: tags & filtered views

Source: https://docs.readwise.io/reader/docs/organizing-content (retrieved 2026-11-29)
Source: https://docs.readwise.io/reader/guides/filtering/syntax-guide (retrieved 2026-11-29)

### Two tag namespaces (documented, important design fact)

- **Document tags** and **highlight tags** are independent: "there's no inheritance between highlight tags and document tags."
- Document tags: `T` in list view, `Shift+T` in document view (web); long-press / `...` menu (mobile). Highlight tags: `T` with a highlight selected.
- Tag dialog: `Enter` applies and closes; `Cmd/Ctrl+Enter` applies and keeps open for batch tagging.
- Manage Tags page has separate tabs for document tags and highlight tags; a highlight-tag view shows all highlights with that tag, navigable by arrow keys, with a table of contents grouping highlights under parent-document headings; bulk copy/export/print (.md) from that view.
- Bulk Action (`Shift+B`) applies an action to every document in the current (filtered) list — no manual multiselect.

### Filtered views (saved queries) — full query DSL (documented)

- Structure: parameters combined with `AND`, `OR`, parentheses. Example: `(tag:one OR tag:two) AND saved__after:"2 weeks ago"`.
- **Date parameters** (`saved`, `last_opened`, `published`, `last_status`): absolute `2024-09-15` or relative `"1 week ago"`; combine with `__before`/`__after`.
- **Text parameters**: `tag`, `domain`, `url`, `category`/`type` (closed list: article, epub, email, pdf, tweet, rss, video, podcast), `rss_source`/`rssSource` (feed's source ID, not display name; discoverable on web only), `author`, `location`/`in`, `title`, `saved_using` (provenance: closed documented value list including `Readwise web highlighter`, `Reader Share Sheet iOS/Android`, `File Upload`, `Reader RSS`, `api`, `reader_mcp`, and import sources `pocket`, `instapaper`, `instapaper_csv`, `matter_csv`, `omnivore_zip`, `custom_csv`; email-arrived documents have no `saved_using` — find them with `type:email`; API savers can set custom `saved_using` values).
- **Binary parameters**: `feed`, `seen`, `shared`.
- **Numerical parameters**: `words`, `progress`, `highlights`, `minutes` (est. reading time), `saved_count`.
- **`has:`** parameter: `has:highlights`, `has:tags`, `has:notes`.
- **Double-underscore operators**: `__gt, __lt, __gte, __lte` (numeric), `__contains, __exact` (text; exact is case-sensitive, contains is not), `__before, __after` (dates), `__not` (any). Example: `highlights__gt:5`.
- Multi-word text values must be quoted. `category:` recreation trick: recreating a deleted default view with `category:epub` re-adopts its default icon/sidebar position.
- RSS folders group feed sources; separate from tags (feed-organization only).

## 4. Action Tags (highlight-note command syntax)

Source: https://docs.readwise.io/reader/docs/faqs/action-tags (retrieved 2026-11-29)

- Action tags are highlight **notes** starting with `.` that affect how highlights appear after syncing to Highlights:
  - `.h1` (…`.h2`, `.h3`…): converts the highlighted text into a heading in the Highlights notebook view; a ToC needs at least one `.h1`.
  - `.c1`, `.c2`, `.c3`…: concatenation — merges a chain of highlights into one with an ellipsis (`…`) between pieces; `.c1` always starts a new chain.
  - `.qa [QUESTION?][ANSWER]`: creates a Q&A Mastery flashcard from the highlight.
- A regular note can follow the action tag after a line break (`Shift+Enter`; bare `Enter` saves).

## 5. Highlights: resurfacing engine (Daily Review, Mastery SRS, Themed Reviews)

Source: https://docs.readwise.io/highlights/docs/faqs/reviewing-highlights (retrieved 2026-11-29)
Source: https://docs.readwise.io/highlights/guides/mastery (retrieved 2026-11-29)
Source: https://docs.readwise.io/highlights/guides/themed-reviews (retrieved 2026-11-29)

### Daily Review algorithm (documented mechanics)

- Selection is **probability-weighted by highlight count per document**: a document holding 100 of 500 total highlights has a ~20% chance of appearing in a given Daily Review; a 5-highlight document ~1%. Documented rationale for Frequency Tuning.
- **Anti-repeat**: each time a highlight is shown, its resurfacing probability is "significantly decreased"; rapid repeats before full coverage are possible but unlikely.
- **Frequency Tuning**: per-source-type and per-document appearance rates, editable from account settings, the Library row, or the Daily Review card itself.
- **Bonus Highlight**: extra end card — either a book recommendation (from a recommendation algorithm over the user's reading; stated unsponsored) or a product tip; independently toggleable.
- **Highlight Quality Filter**: blocks "low quality" highlights (sentence fragments) from Daily Review; ON by default. **Documented i18n failure mode: shorter sentences in character-based writing systems "such as Hanzi, Kanji, or Arabic" can be misclassified as fragments, yielding an empty-review error; remedy is disabling the filter in Configure Reviews > Review Settings.** (Direct Arabic-relevant evidence.)
- Review Mode (one card at a time; skips already-processed highlights; arrow navigation counts as "skip" and does not process; Discard/Keep buttons process) vs Scroll Mode (full list).
- Keyboard shortcuts in review: `←/→` navigate, `ENTER` done, `t` tag, `m` master, `` ` `` feedback (spaced repetition), `f` favorite, `d` discard, `e` edit, `n` note, `s` share, `cc` copy, `ll` card/list toggle.
- **TTS playback of the Daily Review** with speed control and ±15 s seek (web + mobile).
- "Find similar highlights" from a review card opens Chat With Highlights with a prefilled similarity prompt (AI feature).
- Review counts toward a streak; Themed Reviews also count.

### Mastery (spaced repetition) — documented algorithm

- Converts highlights into **Q&A flashcards** (manual question/answer fields; "use highlight text as answer" option) or **cloze deletions** (select word/phrase to hide; mobile: tap a word, or press-and-drag up to 12 words; every instance of the selected text is hidden in the card).
- Algorithm (documented): **decaying recall-probability half-life model**, explicitly not date-based like Anki/SuperMemo. Initial half-lives: feedback `soon` = **7 days**, `later` = **14 days**, `someday` = **28 days**. When a card's recall probability decays to ≤50% it becomes a resurfacing candidate for the latter half of the Daily Review; among candidates, lowest recall probability resurfaces first. Feedback per review: soon / later / someday / never. All cards with half-lives and recall probabilities visible at readwise.io/mastery.
- Daily Review structure once Mastery exists: first half = unprocessed highlights, second half = Mastery cards in active-recall form.
- Mastery-only sessions on mobile: up to 5 cards, starting with most-likely-forgotten.

### Themed Reviews + Themed Connections

- Themed Review: named, colored custom review from manual source selection (any mix of books/articles/tweets/notes/tags) OR **AI automatic selection** from a free-text theme description (with suggested themes + preview); 1–15 highlights per review (default 5); arbitrary delivery frequency (weekdays, specific days, monthly); independent email toggle.
- **Themed Connections**: fully automatic AI-generated themed reviews; turn on at ≥100 highlights in library; default one per Saturday with 5 highlights; configurable count/time/frequency/email; disabled when AI features are off; can be saved into a recurring editable Themed Review.

### Soft-delete semantics (documented)

- Highlights are **soft-discarded, never hard-deleted**, because re-syncing from a source would re-import a hard-deleted highlight ("zombie highlight"). Deleting in Highlights does not delete in the source and vice versa — EXCEPT Kindle: deleting a Kindle highlight + full refresh propagates the deletion to the library. Refresh Highlights per document forces re-sync.

## 6. OCR & physical capture

Source: https://docs.readwise.io/highlights/docs/importing-highlights/ocr (retrieved 2026-11-29)

- Mobile "Add" tab capture methods: **Typing**, **Scanning (OCR)**, **Speech** (dictation; successive recordings append; Redo clears).
- Scanning modes: **Select the exact passage** (photo → drag handles; "Turn page" for passages spanning pages) and **Scan your physical highlights** (auto-detects marker-highlighted text; long-press to add/remove passages; Add page for multi-page). If no marker highlights are detected, falls back to manual selection.
- Can scan from the photo library (screenshots/photos) as well as the camera.
- **Documented: scanning "works with books in any language"** but **requires internet — recognition runs server-side, not on-device.**
- Save flow: editable recognized text, page number, note, target book (library list, catalog search, ISBN barcode scan, Create Custom Book); "Quick Passages" pinned bucket for unowned passages.
- **Edge case (documented)**: manually-added books are namespaced separately from imported books; saving a manual highlight to a title that already exists via import creates a DUPLICATE book entity.
- Web alternatives: Freeform Input (one at a time), CSV bulk upload, Supplemental Books (add paper books to see their popular highlights in reviews).

## 7. Import & export

Source: https://docs.readwise.io/highlights/docs/importing-highlights (retrieved 2026-11-29)
Source: https://docs.readwise.io/highlights/docs/exporting-highlights (retrieved 2026-11-29)
Source: https://docs.readwise.io/highlights/docs/exporting-highlights/markdown-csv (retrieved 2026-11-29)
Source: https://docs.readwise.io/reader/docs/faqs/exporting (retrieved 2026-11-29)

### Import (Highlights)

- Automatic sync: Kindle (browser extension or My Clippings.txt upload), Apple Books (Mac tool or mobile share), Twitter/X, Snipd (podcasts), Instapaper, Pocket. Manual: CSV upload, Freeform Input, OCR scan, email import. Reader-side imports from Pocket, Instapaper (account or CSV), Matter CSV, Omnivore zip, custom CSV (values confirmed in the `saved_using` list).

### Export (Reader)

- Per document from Notebook tab: copy to clipboard (plain text), download .md, **editable Jinja2 export template**. Documented template variables: `url, tags, title, author, summary, category, image_url, site_name, document_note, highlights`.
- Per tag: copy/download/print all highlights with a tag from the tag view.
- Whole account: **CSV of all documents**, **OPML of feeds**, **ZIP of all uploaded files + full article content** (generated async; download link delivered by email), Print with annotations (`Cmd/Ctrl+P`, web only, save as annotated PDF).
- Send to Kindle: approved-sender setup; **automatic daily or weekly digest** (midnight US Eastern; weekly on Fridays; only documents added to Library in the window — Feed items excluded; no digest when empty), plus manual per-document send.

### Export (Highlights)

- Live sync integrations: Notion (database), Obsidian (official plugin), Apple Notes (Mac tool), Evernote, Roam, Logseq, others.
- **Append-only sync semantics (documented)**: new highlights on an already-exported document are APPENDED to the existing page; edits to already-exported highlights (or their notes/tags) do NOT propagate, to avoid overwriting user content. Re-export path: delete the target page, toggle "Select Items to be Exported", refresh-icon the document, trigger new export.
- Bulk CSV (immediate download) and bulk Markdown with **Jinja2 template customization**: page title template, metadata template, highlights-header template (differentiated for new page vs new highlights on existing page via `is_new_page`/`has_new_highlights`), optional sync-notification file summarizing added/updated files per export.

## 8. Reader API v3 (official contract — key implementation detail)

Source: https://readwise.io/reader_api/ (retrieved 2026-11-29)

- **Auth**: header `Authorization: Token XXX`; token from readwise.io/access_token; validity check `GET /api/v2/auth/` → `204`.
- **SAVE** `POST /api/v3/save/` (rate limit 50/min): keys `url` (required unless `parent_id`; may be a made-up unique URL), `html` (else Reader scrapes the URL), `should_clean_html` (bool, default false — Reader cleans + parses title/author), `title`, `author`, `summary`, `language` (BCP-47-ish, e.g. `en`, `de`, `en-US`; **auto-detected when omitted; used for text-to-speech**), `published_date` (ISO 8601, UTC default), `image_url`, `location` (`new|later|archive|feed`, default `new`; falls back to user's default if the location is disabled), `category` (`article|email|rss|highlight|pdf|epub|tweet|video`, default guessed), `saved_using`, `tags` (string list), `notes`. Returns `201`, or `200` if the document already exists; body `{id, url}`.
  - **Highlight creation via API**: same endpoint with `parent_id` + `content` = exact passage as it appears in the parent's `html_content`; **400 and nothing created if the passage can't be found**; **200 with the existing highlight if already highlighted** (idempotent), with `notes` set from the request (empty string clears).
- **LIST** `GET /api/v3/list/` (20/min): params `id`, `updatedAfter` (ISO 8601 — the delta-sync primitive), `location` (incl. `shortlist`), `category`, `tag` (up to 5, AND semantics; `?tag=` empty = untagged), `limit` (1–100, default 100), `pageCursor`, `withHtmlContent`, `withRawSourceUrl` (S3 link to raw source, valid 1 hour, empty for non-distributable docs).
  - Document fields: `id, url, source_url, title, author, source, category, location, tags, site_name, word_count, reading_time, listening_time, created_at, updated_at, notes, published_date, summary, image_url, parent_id, highlight_offset, highlight_location, reading_progress (0–1), first_opened_at, last_opened_at, saved_at, last_moved_at`. Highlights and notes are themselves documents with `parent_id` set; `highlight_location` = serialized DOM-position pair, `highlight_offset` = character offset into parent plain text. All dates UTC.
- **UPDATE** `PATCH /api/v3/update/<id>/` (50/min): partial update incl. `seen` (true populates first/last_opened_at, false clears), `reading_progress` (0–1, not supported for PDFs), `location`, `tags`, `notes`. On highlights only `notes`+`tags` accepted (else 400); notes are updated via their parent highlight.
- **BULK UPDATE** `PATCH /api/v3/bulk_update/` (20/min): `updates` array, **max 50 items/request**, per-item field sets; responses `200` all-ok / `207` partial with per-item errors / `400` bad payload.
- **DELETE** `DELETE /api/v3/delete/<id>/` (20/min): `204`; deleting a document cascades to highlights and their notes; deleting a highlight cascades to its note.
- **Tag LIST** `GET /api/v3/tags/` (20/min): paginated `{key, name}`.
- **Rate limiting**: per-token per-endpoint; `429` + `Retry-After` header (seconds).
- **Webhooks**: real-time highlight/document create-update-delete notifications, configured in account settings (detail page referenced, not fetched [U]).
- An official **MCP server and CLI** exist for agent access to the library (mentioned on the API page; not fetched [U]).

## 9. Bilingual / i18n mechanics (OBSERVED PRODUCT BEHAVIOR ONLY)

- **Document language field**: Reader API `language` (e.g. `en-US`); **auto-detected when omitted**; documented use: text-to-speech. (readwise.io/reader_api/, retrieved 2026-11-29)
- **OCR language coverage**: physical-book scanning "works with books in any language"; recognition is server-side. (importing-highlights/ocr, retrieved 2026-11-29)
- **Arabic-specific documented failure**: the Highlight Quality Filter misclassifies short sentences in "character-based writing systems such as Hanzi, Kanji, or Arabic" as fragments and can empty the Daily Review; official remedy is a user toggle. (reviewing-highlights, retrieved 2026-11-29)
- TTS playback exists for Daily Review; supported voice/language list: [U].
- RTL rendering, Arabic UI localization, Hijri dates: [U] no official statement found in fetched pages.
- Localization workflow / translation memory: vendor-internal, not documented. [U]

## 10. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

- Learning Hub already has a spaced-repetition practice engine; Readwise's **Mastery model is a direct reference**: convert highlights into Q&A or cloze cards, resurface by recall-probability half-life (7/14/28-day seeds) rather than calendar dates, surface cards whose recall probability ≤50%, lowest-probability-first. This maps onto the existing engine's card scheduler almost 1:1.
- **Two-namespace tagging** (document tags vs highlight tags, no inheritance) is worth copying deliberately: it lets a capture be organized by topic while its highlights carry workflow tags independently.
- **Action-tag syntax** (`.h1`, `.c1`, `.qa`) is a zero-UI pattern for power users: notes beginning with `.` are commands at sync time. Learning Hub's agent/MCP surface could adopt the same convention.
- **Data model** from the API: `documents(id, parent_id nullable, category, location, tags, source_url, word_count, reading_progress, saved_at, last_opened_at, ...)` where highlights and notes are rows in the same table with `parent_id` set, plus `highlight_offset`/`highlight_location` for anchoring. One-table-with-parent is a proven, export-friendly shape.
- **Filtered views as saved queries** with the `param__op:value` DSL + AND/OR/parens is directly implementable over SQLite; `saved_using` provenance values give free debugging of capture paths.
- **Daily Review composition** (probability weighted by per-document highlight count + shown-penalty + quality filter with an opt-out) is a concrete resurfacing algorithm for the capture inbox, complementary to SRS: the filter's documented Arabic failure mode says any quality heuristic must be script-aware before shipping to Arabic users.
- **Append-only export sync** (never overwrite the user's downstream edits; refresh = delete + re-export) is the safe default for any future Learning Hub → notes-app export.
- API: Learning Hub's existing MCP server could mirror Reader's v3 shapes (`save`, `list` with `updatedAfter` delta sync, `update`, `bulk_update` ≤50, `delete` with cascade, webhook events) so third-party tools built for Reader could nearly drop in.

## 11. Acceptance criteria (PROPOSED, UNEXECUTED — nothing was tested)

1. Saving a URL creates a document with auto-detected category, language, word_count, and location `new`. (unexecuted)
2. Creating a highlight with `content` that doesn't match the parent document returns a 400-equivalent error and creates nothing; resubmitting an identical highlight returns the existing one (idempotent). (unexecuted)
3. Document tags never appear on the document's highlights and vice versa. (unexecuted)
4. A note starting with `.qa Q?A` on a highlight produces a Q&A review card after sync. (unexecuted)
5. After a card is reviewed with `soon`, its next due candidate point corresponds to a 7-day half-life decay, and it resurfaces in the review's second half only when recall probability ≤50%. (unexecuted)
6. A document with 100 of 500 highlights appears in Daily Review roughly 5x more often than a 20-highlight document over 100 reviews. (unexecuted)
7. With the quality filter on, an Arabic sentence fragment highlight is excluded from review; with it off, the same highlight appears. (unexecuted) — candidate; the exact filter behavior on Arabic is inferred from the documented failure mode, not verified.
8. Export sync appends new highlights to an existing downstream page and never modifies previously exported text. (unexecuted)
9. `updatedAfter` delta listing returns exactly the documents updated after the stored cursor. (unexecuted)
10. An RTL-script highlight renders and anchors correctly in the reader view. (unexecuted; RTL support itself is [U] in section 9)

## 12. Gaps

- Webhooks detail page, MCP server/CLI docs, Readwise Highlights API v2 (`api_deets`): identified, not fetched. [U]
- Ghostreader (Reader's AI), Chat With Highlights mechanics: referenced but not covered (AI features were outside the requested mechanics).
- Plan/pricing limits (document caps, feed caps): not fetched. [U]
- This whole file is a CANDIDATE pending diff against the peer's earlier Readwise chunks (see header).
