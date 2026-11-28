# Chunk 35 — Heptabase: core model, organization, and UI logic

Scope: cards, whiteboards, tags-as-databases, journals, highlights, app/tab model, search. Source: Heptabase Public Wiki (wiki.heptabase.com, official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. Wiki pages are multilingual (EN/ZH/JA) on one page; the JA section discloses ChatGPT-generated translation — only the EN sections are used here. [V]

## 1. Cards

- The card is the note and the container of knowledge; all cards live in the Card Library app. Native kinds: Note Cards, Journal Cards, Highlight Cards; imported file kinds: PDF, Video, Audio, Image cards. [V]
- Card editor: `/` inserts block types (headings, lists, to-dos, toggles, tables, images, audio, video, files, PDFs, code, math, dates); `@` mentions other cards; a card's Info section lists block-level backlinks and which whiteboards it appears on. [V]

## 2. Whiteboards (non-owning spaces)

- A whiteboard is an unlimited canvas for thinking; sub-whiteboards organize subtopics. [V]
- Whiteboards do not own cards: all cards belong to the Card Library; whiteboards import/placement-reference them. The same card can sit on multiple whiteboards simultaneously; the card Info section lists them and clicking a whiteboard name opens it focused on the card's position. [V]
- Whiteboard objects: cards, text elements, mind maps, journals, sections, sub-whiteboards; right-click advanced ops (color, mindmap mode, export, edit history, tags, move, open as tab); drag-selection for batch ops. [V]
- Left toolbar: Select, Note card, Upload files, Connect (arrows), Text, Section, whiteboard-scoped Search, plus Journal/Calendar/Mindmap/sub-whiteboard/shortcut tools. [V]
- Sections group objects on a whiteboard and keep titles legible when zoomed out. [V]

## 3. Official organization doctrine

- Recommended two-layer whiteboard structure: parent whiteboards (Projects, Topics, Life; optionally Books, Courses, Thought Leaders) containing one sub-whiteboard each; most notes live in second-layer sub-whiteboards. [V]
- Third layer only when a second-layer whiteboard passes ~100 cards already organized into sections; use sections first. [V]
- "Use tags with caution": a tag functions like a table — each tagged card is a row, tag-defined properties are columns; Table View plus property filters suit large archival databases (meeting notes, literature references). Official guidance: whiteboards for knowledge/ideas, tags for purely archival records ("whiteboards 95% of the time"). [V]
- Tags live in the Tag Database app with grouping into collections and a Zotero connection for academic references/PDFs. Cmd/Ctrl+T tags a card. [V]

## 4. Apps, tabs, search

- Left-sidebar apps share one card database: Inbox (cards from Cmd+N/mobile/web clipper; unfinished to-dos across cards; collaboration mentions), Journal (daily journal cards), Whiteboard, Card Library, Tag Database, Highlight (PDF highlights + Readwise imports; hidden when empty), Chat. [V]
- "Research a topic" button: upload PDFs, YouTube links, .docx/.txt/.md, images; the system converts uploads to cards on a new whiteboard, parses PDFs, downloads YouTube transcripts, and opens the chat sidebar with suggested questions. [V]
- Browser-like tab system: normal tabs (card/whiteboard/tag) and web tabs (any website inside Heptabase, desktop only, for side-by-side notes + AI chat). [V]
- Global Search (Cmd+O): all cards, whiteboards, chats, tags; advanced filters by card type, inclusion of whiteboard text elements/mindmaps/chat messages/web content, relevance or time sort; can also search Google/YouTube and open results as web tabs. Command Palette: Cmd+K. [V]

## 5. Proposal-marked Learning Hub hints

- (proposal) Non-owning whiteboards over a single card library cleanly separate storage from spatial context — one card, many thinking contexts, with back-navigation to each.
- (proposal) Publishing an explicit organization doctrine (two-layer structure, 100-card threshold, whiteboards-vs-tags split) is product-led methodology worth emulating.
- (proposal) Tags-as-tables (tag = schema, cards = rows) is a minimal way to get database behavior without a separate database concept.
- (proposal) "Research a topic" as an upload-to-whiteboard+AI-suggested-questions pipeline is a strong learning-oriented onboarding flow.

## 6. Proposed acceptance checks

- [ ] Placing one card on two whiteboards edits the same underlying card from both.
- [ ] Card Info lists every whiteboard placement and block-level backlink.
- [ ] A tag with defined properties renders its cards as a filterable table.
- [ ] Global Search filters restrict to PDF cards only.

## 7. Overlap with delivered chunks

- Duplicates: block backlinks/mentions overlap Roam (chunk 19), Tana (chunk 24), Capacities (chunk 30); journals overlap daily notes in several prior chunks; tags-with-properties overlap Tana supertags (chunk 24) and Capacities labels/tags (chunk 29). Distinct semantics counted: non-owning whiteboard/library split, sections as zoom-legible grouping, two-layer/100-card doctrine, tags-as-tables framing, app-model UI with web tabs, research-upload pipeline.

## 8. Sources

- https://wiki.heptabase.com/fundamental-elements [V]
- https://wiki.heptabase.com/organize-knowledge-and-projects [V]
- https://wiki.heptabase.com/user-interface-logic [V]
