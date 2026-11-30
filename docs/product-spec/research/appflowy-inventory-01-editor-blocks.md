# AppFlowy Feature Inventory - Chunk 1: Editor / Blocks

Scope: user-facing document editor and block capabilities. Sources: official AppFlowy site guides, official release notes (repo CHANGELOG), official repo READMEs, official docs site. No code copied. Learning Hub implementation status intentionally omitted.

Status legend: **verified** = observed on an official source cited below; **proposal** = inference/architecture idea not stated in sources; **unknown** = not found in official sources.

Source URLs used in this chunk:

- G1: https://appflowy.com/guide/dividers-and-outlines
- G2: https://appflowy.com/guide/math-equations
- G3: https://appflowy.com/guide/mentions-and-reminders
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- G5: https://appflowy.com/guide/v0-13-0-New-Features-and-Bug-Fixes
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md (versions 0.7.8 through 0.11.4 observed)
- R1: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/README.md
- R2: https://raw.githubusercontent.com/AppFlowy-IO/appflowy-editor/main/README.md
- D1: https://docs.appflowy.io/docs/documentation/appflowy-editor (marked WIP/under construction by AppFlowy)
- W1: https://appflowy.com/appflowy-blocks

## 1. Document model

### 1.1 Block-based documents

- Behavior/UX: Documents are composed of discrete content blocks; AppFlowy advertises "22 content types and markdown support" for its web document surface. Status: verified. Sources: CL (v0.7.9).
- Data-model hint: The editor serializes a document as JSON and instantiates it via `Document.fromJson(json)` under an `EditorState`, i.e. a persisted tree of typed block nodes. Partially verified (API surface), the internal node schema itself is not documented; treat the node-tree shape as proposal. Sources: R2, D1 (WIP).
- Acceptance criteria: A saved document reopens with identical block order, types, and inline formatting; document JSON round-trips through save/load without loss.
- Acceptance criteria: AppFlowy Editor is also published as a standalone Flutter package for embedding in other apps (verified: W1, R1, R2).

## 2. Text and list blocks

### 2.1 Paragraph / plain text

- Behavior/UX: Default block; typing creates paragraphs; Enter splits blocks. Status: verified (baseline behavior referenced across G1-G3 and CL).
- Acceptance: Typing text and pressing Enter produces two sibling blocks in order.

### 2.2 Headings H1-H6

- Behavior/UX: Heading blocks exist at least H1-H3 for default outline generation; outline depth can be configured to include headings H1 through H6. Status: verified. Sources: G1.
- Acceptance: Six heading levels are insertable; the Outline block (see 5.2) lists exactly the levels within its configured depth.

### 2.3 To-do / checklist

- Behavior/UX: Checkbox to-do items; changelog references checklist items and checkbox alignment with first text line. Status: verified. Sources: CL (v0.7.9, v0.9.3, v0.8.0).
- Acceptance: Checking a to-do persists its checked state after reload.

### 2.4 Bulleted and numbered lists

- Behavior/UX: Bulleted and numbered list blocks; nested lists are supported inside callout and quote blocks. Status: verified. Sources: CL (v0.8.7).
- Acceptance: Indent/outdent changes nesting depth; numbered list numbering updates after reorder.

### 2.5 Toggle list and toggle headings

- Behavior/UX: Collapsible toggle blocks (revamped UI in v0.10.4); toggle headings supported on mobile. Status: verified. Sources: CL (v0.10.4, and mobile toggle-heading entry).
- Acceptance: Collapsing a toggle hides its child blocks; expanding restores them; state persists on reload.

### 2.6 Quote

- Behavior/UX: Quote block supports nested lists. Status: verified. Sources: CL (v0.8.7).
- Acceptance: A list can be created inside a quote block and renders indented within the quote.

### 2.7 Callout

- Behavior/UX: Callout block with quick styles, custom icons (including uploaded icons), and option to remove the icon; nested lists supported. Status: verified. Sources: CL (v0.10.3, v0.10.7, v0.8.7).
- Acceptance: Icon can be changed, removed, or replaced with a custom upload; background/style presets apply visually.

### 2.8 Code block and Mermaid

- Behavior/UX: Code block with language selection, pinned language, caption, "Turn Text into Code", and Ask AI integration. Mermaid diagrams render inside code blocks with split, preview, and code display modes plus an expandable view. Status: verified. Sources: CL (v0.10.3, v0.10.9).
- Data-model hint (proposal): block attributes carry language id, caption string, and a mode flag (split/preview/code) for mermaid.
- Acceptance: Setting Mermaid source in a code block renders the diagram in preview mode; switching back to code shows the source unchanged.

### 2.9 Math equations (block and inline)

- Behavior/UX: Block math equations via `/math`, edited in TeX format and rendered on Enter; inline equations created by typing TeX, highlighting it, and choosing "Create Equation" from the selection menu; both editable afterwards via pop-up editor; multiline equations and inline math markdown support added later. Status: verified. Sources: G2, CL (v0.10.4).
- Acceptance: Typing `/math`, entering valid TeX, and pressing Enter renders the equation; clicking it reopens the TeX source for editing.

### 2.10 Divider

- Behavior/UX: Horizontal divider added by typing `---`, via `/divider`, or via the left-margin plus menu. Status: verified. Sources: G1.
- Acceptance: All three insertion paths produce a divider block between existing blocks.

### 2.11 Columns layout

- Behavior/UX: Content can be arranged side by side in columns via drag-and-drop or the slash menu; columns match editor width; outline and lists render correctly inside columns. Status: verified. Sources: CL (v0.8.5, v0.8.6, v0.8.7).
- Acceptance: Two blocks can be placed in a two-column row; dragging one out restores a single-column flow.

## 3. Media and embed blocks

### 3.1 Image block

- Behavior/UX: Image blocks support captions, embedded external or page links (whole image acts as a button when linked), saving images, replacing images, upload progress, instant caching, retry on load failure, pasting image links without file extensions, and WebP/BMP uploads. Status: verified. Sources: CL (v0.10.5, v0.11.2), G4 (item 4).
- Acceptance: A linked image navigates to its target on click anywhere on the image; a failed load shows retry.

### 3.2 Video block

- Behavior/UX: Upload or embed video files and play them inline in the document. Status: verified. Sources: CL (v0.10.7).
- Acceptance: An uploaded video plays in place with playback controls.

### 3.3 Audio block

- Behavior/UX: Upload or embed audio files and play them inline. Status: verified. Sources: CL (v0.10.7).
- Acceptance: An uploaded audio file plays in place.

### 3.4 PDF block

- Behavior/UX: Upload or embed PDF files and view them directly inside the document. Status: verified. Sources: CL (v0.10.5).
- Acceptance: An embedded PDF renders pages inline without leaving the app.

### 3.5 File block

- Behavior/UX: Generic file attachment block showing upload progress. Status: verified. Sources: CL (v0.11.2).
- Acceptance: Uploading a file shows progress and produces a downloadable attachment block.

### 3.6 Web bookmark

- Behavior/UX: `/bookmark` opens a prompt to paste a URL; AppFlowy fetches title, description, and favicon and renders an inline bookmark card. Link formats are convertible (e.g. mention into bookmark). Status: verified. Sources: G4 (item 6), CL (v0.8.9).
- Acceptance: Pasting a valid URL produces a card with fetched metadata; a failed fetch is handled gracefully.

### 3.7 Google Drive block

- Behavior/UX: Embed Google Drive files by pasting a shareable link or connecting a Google account and browsing Drive from the block picker; renders a preview card (name, type, thumbnail) that opens the file in Drive. Status: verified. Sources: G4 (item 7), CL (v0.11.2).
- Acceptance: Both link-paste and account-browse paths insert a working preview card.

### 3.8 Simple table

- Behavior/UX: In-document table block ("Simple Table 2.0"): cells can contain lists, images, quotes, callouts, and code blocks; rows/columns movable by drag; header row/column toggles; distribute columns evenly; adjust to page width; column resizing on mobile by long-press; cell content insertable via `+` toolbar button (mobile) or `/` (desktop); table can be converted to a page (a past data-loss bug there was fixed in v0.13.0). Status: verified. Sources: CL (v0.7.8, v0.7.9, v0.8.1, v0.8.6), G5.
- Data-model hint (proposal): table is a structured block with a 2D cell grid where each cell hosts child blocks.
- Acceptance: A cell accepts an image and a code block; toggling header row restyles the first row; dragging a row reorders it.

## 4. Page structure blocks

### 4.1 Sub-page / page mention block

- Behavior/UX: Mentioning an existing page creates a hyperlink that does not appear in the sidebar; creating a new sub-page adds a child page that appears in the sidebar. Pages can also be dragged from the sidebar into a document to mention them. Sub-page blocks support icons. Status: verified. Sources: G3, CL (v0.7.9, v0.8.0).
- Acceptance: `@`-mention of an existing page links without sidebar change; creating a sub-page from the same menu adds it to the sidebar tree.

### 4.2 Inline database views

- Behavior/UX: Databases can be embedded inline in a document page (inline databases) alongside free content; bulk edit applies to inline and full-page databases. Status: verified. Sources: G4 (item 7), G5 (item 1). Details covered in the databases chunk.
- Acceptance: An embedded grid view in a document stays editable inline and reflects the same data as its source database.

## 5. Navigation aids

### 5.1 Divider semantics

- Covered in 2.10.

### 5.2 Outline (table of contents) block

- Behavior/UX: Auto-generates a TOC from page headings, default depth H1-H3, configurable to H1-H6 via the block's left-margin menu (Depth option); supports collapsing/uncollapsing content and custom background colors; works inside columns. Status: verified. Sources: G1, CL (v0.10.7, v0.10.3, v0.8.6).
- Acceptance: Adding an H2 after inserting the outline updates the outline; depth setting of H1 shows only H1 entries.

### 5.3 Find and replace

- Behavior/UX: Rebuilt panel with result cycling via arrows, match count, targeted or bulk replacement; also available on mobile via the search icon in the document toolbar. Status: verified. Sources: G4 (Find and Replace section).
- Acceptance: Searching a term shows correct match count; "replace all" updates every occurrence.

## 6. Inline content and mentions

### 6.1 Page mentions

- Behavior/UX: Three triggers (`@`, `[[`, `+`) show recent pages with search; mentioning creates a hyperlink or a new sub-page. Status: verified. Sources: G3.
- Acceptance: All three triggers open the page picker; selection inserts a working link.

### 6.2 Date mentions

- Behavior/UX: `@` then date picker, or `/date`; optional specific time; clicking an inserted date reopens the picker for modification. Status: verified. Sources: G3.
- Acceptance: Inserted date renders inline and is editable via click.

### 6.3 Person mentions

- Behavior/UX: `@` plus name or email mentions a workspace member or guest in a page; mentioned user gets an email notification; optional push notification via a bell toggle on the mention list; mentioning on a page the person cannot access notifies them but they cannot view it. Status: verified. Sources: G3, CL (v0.9.7).
- Acceptance: Mention triggers the email; the notify toggle suppresses it when off.

### 6.4 Reminders

- Behavior/UX: `@` menu then Reminder, or `/reminder`; custom time or presets (Tomorrow, 1 Week); notification delivered through the bell icon in the sidebar. Status: verified. Sources: G3.
- Acceptance: A reminder set for a future time fires a notification at that time.

### 6.5 Emoji

- Behavior/UX: Colon (`:`) triggers emoji insertion; emoji menu includes icons with a Recent section. Status: verified. Sources: CL (v0.9.2, v0.7.9).
- Acceptance: Typing `:smi` filters matching emojis; selection inserts the emoji inline.

## 7. Editing mechanics

### 7.1 Slash menu

- Behavior/UX: `/` opens the block/command menu (layout revamped in v0.11.4 for discoverability); includes text color and background color options applied to current block or selection; available on mobile along with `@` and `+` menus. Status: verified. Sources: CL (v0.11.4, v0.8.4), G4 (item 3).
- Acceptance: Typing `/div` filters to divider; choosing a color applies it to the selection.

### 7.2 Left-margin block handle

- Behavior/UX: Hovering a block shows a `+` icon (insert block, incl. divider/outline) and a drag handle (⋮⋮) opening block options such as outline Depth. Status: verified. Sources: G1.
- Acceptance: Both affordances appear on hover and act on the hovered block.

### 7.3 Floating toolbar and Turn Into

- Behavior/UX: Selecting text shows a formatting toolbar; "Turn Into" converts block types; markdown-style shortcuts format bold/italic/underline/strikethrough; cross-block formatting reflected in the toolbar. Status: verified. Sources: CL (v0.8.7, editor README shortcut examples R2, v0.7.x RTL/cross-block fixes).
- Acceptance: Turn Into converts a paragraph to a heading preserving text; converting back restores it.

### 7.4 Right-click context menu

- Behavior/UX: Revamped menu includes Paste as plain text and Ask AI. Status: verified. Sources: CL (v0.10.4, v0.7.9).
- Acceptance: Paste as plain text strips formatting from clipboard content.

### 7.5 Text and background colors

- Behavior/UX: Color and highlight options in the slash menu and toolbar; expanded palette with custom colors. Status: verified. Sources: G4 (item 3), CL (v0.9.5).
- Acceptance: A custom hex color persists on the block after reload.

### 7.6 Multi-block selection and drag

- Behavior/UX: Multiple blocks can be selected and dragged together, retaining original order; drag-and-drop of single blocks also supported. Status: verified. Sources: G5 (item 6), CL (v0.7.8).
- Acceptance: Three selected blocks move as a group in original order.

### 7.7 Markdown support and auto-format

- Behavior/UX: Markdown syntax supported for content creation (e.g. `---` for divider, inline math markdown); pasting Markdown converts content (header row auto-enabled for tables); undo reverts auto-formatting. Status: verified. Sources: G1, CL (v0.7.9, v0.8.6, v0.10.4).
- Acceptance: Pasting a Markdown table produces a table block with header row enabled.

### 7.8 Paste handling

- Behavior/UX: Paste as plain text option; pasting tables from other apps; pasting image links without file extensions; link name auto-filled with URL when left empty. Status: verified. Sources: CL (v0.7.9, v0.8.2, v0.9.2).
- Acceptance: Each paste path produces the corresponding native block or inline link.

### 7.9 Links

- Behavior/UX: Auto-fill link name from URL; conversion between link formats (mention to bookmark etc.); linked images act as full buttons. Status: verified. Sources: CL (v0.9.2, v0.8.9), G4 (item 4).
- Acceptance: Creating a link with empty name fills the URL as the display text.

### 7.10 Undo/redo and block spacing

- Behavior/UX: Undo reverts auto-formatting; editor block spacing optimized in v0.11.4. Status: verified. Sources: CL (v0.8.6, v0.11.4).
- Acceptance: Ctrl/Cmd+Z after an auto-format restores the raw typed text.

## 8. Page-level presentation

### 8.1 Cover images

- Behavior/UX: Pages and database records support cover images, including via Unsplash; covers can be repositioned by drag and the framing is saved. Status: verified. Sources: G4 (item 5), CL (v0.10.9).
- Acceptance: Repositioning a cover persists across reload.

### 8.2 Page icons

- Behavior/UX: Custom icon uploads, SVG icons, icon color picker, recent icons; database views support custom icons too. Status: verified. Sources: CL (v0.8.4, v0.8.2, v0.8.6, v0.7.9).
- Acceptance: Uploading an SVG as a page icon renders it in title and sidebar.

### 8.3 Page width, locking, RTL

- Behavior/UX: Document width setting; page locking; RTL mode support (toggle icons adapt). Status: verified. Sources: CL (v0.8.6 width fix, v0.8.4 locking, v0.7.x RTL fix).
- Acceptance: Locking a page prevents edits until unlocked.

### 8.4 Version history

- Behavior/UX: Documents track changes over time; a version history panel shows a timeline of saved snapshots with preview and one-click restore. Status: verified. Sources: G4 (item 1).
- Acceptance: After edits, an earlier snapshot can be previewed and restored; restoring reverts content to that snapshot.

## 9. Adjacent capabilities cross-referenced to later chunks

- Inline comments on documents (verified, G4 item 2): covered in collaboration/sharing chunk.
- Export page as PDF (verified, G4): covered in import/export chunk.
- AI Meeting Transcript block, YouTube-link transcription, Ask AI in blocks (verified, G4, CL v0.10.5): covered in AI chunk.
- AI Writers as document assistants (verified, CL v0.8.5): covered in AI chunk.
- Inline databases (see 4.2): covered in databases/views chunk.

## 10. Gaps and unknowns

- Full canonical list of the "22 content types" on web: the count is official (CL v0.7.9) but the enumerated list is not published on the observed pages. Status: unknown.
- Keyboard shortcut reference: no official complete shortcut list page was observed in this pass (customizable hotkeys exist per docs.appflowy.io mentee-project page, developer-oriented). Status: unknown (to be revisited in settings chunk).
- Exact persisted JSON schema of document blocks: editor docs page is WIP. Status: unknown; node-tree shape above is proposal.
