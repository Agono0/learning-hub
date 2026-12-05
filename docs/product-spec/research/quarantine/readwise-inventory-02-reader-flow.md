> QUARANTINED (Readwise hold, 2026-11-29): no credit, no reuse, no retrieval. Provenance kept.

# Learning Hub research: Readwise chunk 2 — Reader (ingestion, triage, progress) and the Reader-to-Highlights flow

Area: Readwise Reader only. Narrow scope per peer feedback: Reader-to-Highlights highlight flow plus Reader-specific mechanics that are genuinely new vs chunk 1 (Highlights). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Readwise Reader docs (docs.readwise.io/reader). No version pin available; retrieved 2026-11-29. [V][D]
- Partial-source caveat: the Reader `llms.txt` index promises 46 pages; the fetch returned its full text only through the Filtered Views section before truncation, so later sections of that index (Navigation, Searching, and others after Filtering) were not seen. The individually fetched pages below are complete. This chunk relies only on complete pages. [V]
- No page returned an error.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (llms.txt, Reader overview, library-configuration guide): 01:06:59.421–01:06:59.836 (0.41 s, 3 pages). Batch 2 (highlights-tags-notes FAQ, filtering syntax guide): 01:07:11.821–01:07:12.199 (0.38 s, 2 pages). [V]

## 2. What Reader documents

### 2.1 The Reader-to-Highlights flow

- Every highlight and highlight note made in Reader automatically syncs (document-level Notebook notes are an exception, see the document-note bullet below) to the Readwise Highlights library; this is the stated core integration between the two products. [V — Reader overview]
- Highlights made with the browser extension on the live web sync to Reader and vice versa: an open-web highlight appears overlaid on the clean article in the Reader apps, and a Reader highlight appears overlaid on the original web page. When a position cannot be matched between the two representations with sufficient confidence, the app notifies the user and the highlight still appears in Reader's Notebook tab. [V — highlights-tags-notes FAQ]
- Image highlights made in Reader carry over into Highlights (and onward to exported note-taking apps). [V]
- Document-level notes (the Notebook tab, `Shift+N`) do not appear in Readwise Highlights yet; they are only exportable through customizable export templates. [V]
- Document tags and highlight tags are separate systems with no inheritance in either direction; they are managed on separate tabs of the Manage Tags page. [V]

### 2.2 Library triage configurations (Reader-only)

- Reader offers three switchable Library configurations, each a pipeline of locations: Triage (Inbox → Later → Archive, default, "inbox zero"), Shortlist (Later → Shortlist → Archive, separating must-read from might-read), Classic (Later → Archive, Instapaper/Pocket style). Switching moves documents automatically; a `⭐ Shortlist` tag-based default view provides shortlist behavior inside Triage. Feed is separate from Library with Unseen/Seen locations. [V — library-configuration guide, adding-content FAQ]

### 2.3 Daily Digest (Reader-only)

- The Daily Digest assembles documents from the Feed and Saved-for-Later into one scrollable triage surface, intended for feed triage and rediscovery of forgotten saves. Mobile-only in scrollable form; web shows the same set as a Home section. Toggleable in account settings; an iOS badge shows at most "1" until today's digest is viewed. [V — llms.txt Daily Digest section]

### 2.4 Progress and document metadata (Reader-only)

- Reader tracks per-document reading progress as a percentage, estimated reading minutes, word count, highlight count, last-opened date, seen/unseen state, and save provenance (extension, share sheet, upload, RSS, API, MCP, or named import source). All are query parameters in Filtered Views. [V — filtering syntax guide]
- Filtered Views: saved queries over the whole document database (`AND`/`OR`/parentheses, `__after`/`__before`/`__gt`/`__lt`/`__exact`/`__contains` operators), pinnable, with optional count badges, and splittable into tabs by Location or Seen. [V — filtering syntax guide, filtered-views FAQ]
- Document types are Reader-assigned from a fixed list: article, epub, email, pdf, tweet, rss, video, podcast. Podcasts are stored as transcripts (companion, not player). [V — filtering syntax guide, adding-content FAQ]

### 2.5 Ingestion breadth (Reader-only, one line each)

- Browser extension (saves the rendered page, not just the URL; also live-web highlighting), mobile share sheet, file upload (PDF/EPUB/Markdown/OPML; 500 MB cap, 10 MB for Markdown), URL-based save (`https://wise.readwise.io/save?url=...`), custom email addresses for newsletters, RSS/Twitter-List feeds with AM/PM digests, Twitter thread compilation, Pocket/Instapaper/Matter/Omnivore imports, and a documented Reader API and MCP save path. Default routing: individual tweets go to Highlights, threads go to Reader (configurable). [V — adding-content FAQ, filtering syntax guide]

### 2.6 Reading aids (Reader-only, names only)

- Ghostreader (AI: define words, summarize, chat), TTS with AI voices, annotated public sharing, and full keyboard-based reading (paragraph-level `H`/`T`/`N` annotation; sub-paragraph keyboard highlighting documented as roadmap). No Reader-side review or SRS was found in the pages fetched; review is a Highlights feature (chunk 1). [V — Reader overview, highlights-tags-notes FAQ]

## 3. Proposed Learning Hub design (proposal, not Reader documentation)

Per-capability data-model hints. All of section 3 is proposal.

- A queue model with interchangeable pipelines (triage / shortlist / classic) over the same document store, chosen as a preference, with automatic migration between pipelines. [I — informed by 2.2]
- A daily assembled triage surface mixing subscribed-feed items with backlog rediscovery, capped at one per day. [I — informed by 2.3]
- Per-document progress, estimated time, and save provenance as first-class queryable fields, so learners can build views like "short reads, <50% done." [I — informed by 2.4]
- Two-tier annotation model: item-level notes (exportable) vs highlight-level notes (synced to the review system), with the asymmetry documented. [I — informed by 2.1]
- Cross-representation highlight anchoring with a confidence fallback (unmatched positions land in a notebook view instead of disappearing). [I — informed by 2.1]

## 4. Acceptance checks (proposed tests only)

- [ ] A highlight made in Reader appears in the Highlights library without manual export; a document note does not. (Tests 2.1)
- [ ] An extension-made web highlight overlays the same passage in the Reader app, and an unmatched-position highlight still appears in the Notebook tab. (Tests 2.1)
- [ ] Tagging a document does not tag its highlights, and vice versa. (Tests 2.1)
- [ ] Switching from Triage to Shortlist configuration moves Inbox items into the new pipeline locations. (Tests 2.2)
- [ ] A filtered view with `progress__lt:50 AND minutes__lt:10` lists short, half-read documents and updates as reading progresses. (Tests 2.4)
- [ ] The Daily Digest contains both feed items and Saved-for-Later items and the badge clears after viewing. (Tests 2.3)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Action tags (`.c1`, `.qa`, `.h1`-`.h3`): owned by chunk 1; the Reader FAQ documents the same syntax with Reader key bindings. Counted as duplicate, not distinct.
- Tags: chunk 1 covers inline/import-time tagging; distinct here is only the document-tag vs highlight-tag separation with no inheritance.
- Review/SRS/streaks: not found in the pages fetched for Reader; chunk 1 owns all review mechanics. Reader's Daily Digest is triage/rediscovery, not review, and is counted as distinct on that basis.
- Obsidian-style filtered queries overlap conceptually with Obsidian search/bases and Logseq queries chunks; distinct here is the fixed parameter vocabulary over reading metadata (progress %, minutes, saved_using) rather than note properties.

Distinct content in this chunk: the Reader↔Highlights↔web-extension sync contract including position-mismatch fallback, document-vs-highlight tag separation, triage pipeline configurations, Daily Digest, reading-progress/time/provenance as queryable fields, fixed document-type list, ingestion surface breadth.

## 6. Source ledger (exact URLs)

Official Readwise Reader docs (no version pin available; retrieved 2026-11-29):

1. https://docs.readwise.io/reader/docs (What is Readwise Reader?)
2. https://docs.readwise.io/reader/docs/faqs/highlights-tags-notes
3. https://docs.readwise.io/reader/guides/filtering/syntax-guide
4. https://docs.readwise.io/reader/guides/workflows/library-configuration
5. https://docs.readwise.io/reader/docs/faqs/adding-new-content (via llms.txt full text; individually listed for traceability)
6. https://docs.readwise.io/reader/llms.txt (full-text index; content truncated mid-file at the Filtered Views section — partial)
