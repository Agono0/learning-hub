# 09.02 AI assistant

Research: `../research/appflowy-inventory-06-ai.md`. It describes AI chat pages, AI writers inside documents, workspace AI search, meeting notes and transcription, model selection (cloud, Ollama, LM Studio, self-hosted), and a local-first "vault" workspace. Its statements about local processing and no data transfer are the vendor's own claims, not audited, and are not repeated here as facts. Learning HUB's own rules apply: AI is optional, provider-agnostic (`docs/ai-providers.md`, `packages/ai-adapters`), and in search it only plans keywords and never answers (`/api/search/nl`).

### COL-040 [ ] AI actions in the editor

Source: Notion (AI), AppFlowy (AI writers: continue writing, improve, summarize, explain; Ask AI from the context menu and code blocks; verified)
Priority: P2 Effort: M Depends on: BLK-036, existing AI registry
Existing code: `packages/core/src/ai`, `docs/ai-providers.md`
Summary: Selection toolbar and context menu actions: improve, shorten, expand, fix grammar, translate (Arabic and English first), explain, make flashcards, quiz me. Output appears as a suggestion block with Accept, Edit, Retry and Discard. Nothing changes the page until Accept.
Acceptance:

- The prompt shows exactly what text leaves the device before the first use of each provider, and a setting can skip the notice only for local providers.
- Suggestions never replace text without Accept, and Accept is one undo step.
- Failures show the provider error without leaking keys.
  Sub-features:
- [ ] COL-040.1 Action registry and prompts.
- [ ] COL-040.2 Suggestion block UI.
- [ ] COL-040.3 Disclosure and provider choice UI.
- [ ] COL-040.4 Arabic and English translate with direction handling.

### COL-041 [ ] AI chat about your pages

Source: AppFlowy (AI chat pages with sources; verified at claim level), Learning HUB (embeddings exist)
Priority: P2 Effort: L Depends on: COL-040, embeddings
Existing code: `packages/core/src/embeddings`, `SemanticIndexPanel.tsx`
Summary: A chat page that answers from selected pages and databases, always citing the blocks it used with links, and refusing to answer outside them when "strict sources" is on.
Acceptance:

- Every claim links to a source block or is labeled as general knowledge.
- Retrieval honors permissions: a viewer's chat never retrieves pages they cannot read.
- Local models are supported through the same adapter interface.
  Sub-features:
- [ ] COL-041.1 Retrieval over blocks and rows.
- [ ] COL-041.2 Citation rendering.
- [ ] COL-041.3 Strict sources mode.
- [ ] COL-041.4 Chat saved as a page.

### COL-042 [ ] Meeting and lecture transcription

Source: AppFlowy (meeting notes block, transcripts, YouTube transcription, quotas, local audio storage; verified at claim level, limits dated)
Priority: P3 Effort: L Depends on: BLK-052, existing speech client
Existing code: `apps/web/src/lib/stt-client.ts`, `AudioCommuteStudio.tsx`
Summary: Record a lecture, transcribe it (local or provider), link transcript to timestamps in the audio block, and generate a summary and flashcards.
Acceptance:

- Recording needs a visible indicator and explicit permission each session.
- Audio is stored locally as an asset and deleted with the page.
- Transcripts link timestamp to audio position.
  Sub-features:
- [ ] COL-042.1 Recorder block.
- [ ] COL-042.2 Transcription adapter.
- [ ] COL-042.3 Timestamp linking and summary.
- [ ] COL-042.4 Flashcards from transcript (LRN area).

# 09.03 Import, export and the API

Research: `../research/appflowy-inventory-10-import-export.md` documents Notion import, CSV and Markdown import, workspace ZIP import, PDF export, Markdown and JSON export, CSV for databases, workspace backup and assets in templates. The shared archive format is the researcher's inference and a lossless Markdown round trip is a proposed target there.

### COL-050 [ ] Import from Notion

Source: Notion export (Markdown and CSV in a ZIP), AppFlowy (Notion import flow; verified)
Priority: P1 Effort: L Depends on: BLK-009, DBS-007
Existing code: none
Summary: Import a Notion export ZIP: pages with hierarchy, databases from CSV with property type guesses, inline images and files, internal links rewritten to refs.
Acceptance:

- Notion's name suffix ids are stripped and used to resolve links.
- A fixture export of 300 pages and 5 databases imports with a report of lost features (formulas, rollups, synced blocks appear as text with a note).
- The import runs in a worker and can be cancelled cleanly.
  Sub-features:
- [ ] COL-050.1 ZIP reader and tree builder.
- [ ] COL-050.2 Markdown to blocks mapping incl. toggles and callouts.
- [ ] COL-050.3 CSV to database with relation reconstruction when possible.
- [ ] COL-050.4 Link rewrite.
- [ ] COL-050.5 Loss report.

### COL-051 [ ] Export: Markdown, JSON, PDF, HTML

Source: Notion (export), AppFlowy (PDF, Markdown, JSON exports; verified)
Priority: P1 Effort: M Depends on: BLK-009
Existing code: none
Summary: Export a page or subtree as Markdown (with assets folder), JSON (our block format), HTML (sanitized, self-contained) and PDF (print stylesheet honoring page breaks and theme).
Acceptance:

- JSON export re-imports to an identical tree.
- PDF export keeps right-to-left pages correct and embeds fonts.
- Export includes only content the user can read.
  Sub-features:
- [ ] COL-051.1 Markdown with assets.
- [ ] COL-051.2 JSON block format documented.
- [ ] COL-051.3 HTML export.
- [ ] COL-051.4 PDF export with print stylesheet.

### COL-052 [ ] Web clipper

Source: Notion (web clipper), Obsidian (web clipper)
Priority: P2 Effort: M Depends on: existing extension
Existing code: `apps/extension`
Summary: The browser extension saves a page as a clean article (readability extraction), a selection, or a bookmark into an inbox page or database, with tags and a note.
Acceptance:

- Extraction happens locally in the browser, then the result is posted to the local app or queued.
- Clips carry the source URL and capture time and create a source block (BLK-083).
  Sub-features:
- [ ] COL-052.1 Article extraction.
- [ ] COL-052.2 Destination chooser and tags.
- [ ] COL-052.3 Offline queue.

### COL-053 [ ] Public API and webhooks

Source: Notion (API), Learning HUB (HTTP handlers, MCP server and CLI exist)
Priority: P2 Effort: L Depends on: PGS-021
Existing code: `apps/web/src/server/handlers`, `apps/mcp`, `apps/cli`, `docs/api-server.md`
Summary: A versioned, documented API for pages, blocks, databases, rows and assets with tokens scoped by workspace and access level (read, create, edit). Webhooks for page and row events.
Acceptance:

- Token scopes mirror permission levels; a read token cannot write (tested).
- Edits through the API refuse to overwrite a page changed after it was read (precondition check), echoing the safety rule described for MCP in the research.
- Webhook payloads are signed and retried with backoff.
  Sub-features:
- [ ] COL-053.1 Versioned routes and OpenAPI document.
- [ ] COL-053.2 Scoped tokens.
- [ ] COL-053.3 Precondition checks on edits.
- [ ] COL-053.4 Webhooks.
- [ ] COL-053.5 MCP tools for pages and databases using the same permission layer.

## Research input for the API

`../research/notion-inventory-05-api.md` (Notion API, rate limits, webhooks) and `../research/notion-inventory-00-index.md` (index of the Notion chunks) inform COL-053. The webhook at-most-once wording is unresolved, so our webhook design assumes duplicates and reorderings are possible and receivers refetch the entity rather than trusting the payload. No guaranteed idempotence is claimed. The replacement templates and sharing files from the researcher differ from the copies already in this directory only by whitespace and header cross-references, so they are not added twice.

`../research/obsidian-inventory-14-web-clipper.md` (Obsidian Web Clipper) informs COL-052. Its privacy claims are attributed to the vendor, browser parity is unverified, and delete-policy repeats are cross-references only. Silent truncation of clipped or AI context is a failure case we test against: a clip or prompt that exceeds a limit must say so and never cut without telling the user.

`../research/obsidian-inventory-15-importer.md` (Obsidian Importer) informs COL-050. Only the overview and three formats were reviewed in depth, so the other 14 import routes are unreviewed and are not requirements. Conversion claims are version-dated, and skipping of locked Apple notes is not universal across routes.

`../research/obsidian-inventory-18-uri-cli.md` (Obsidian URI, CLI and headless) informs COL-053 and the existing `apps/cli`. The URI scheme and original headless Sync overlap earlier material and earn no new credit. CLI, headless beta and Web viewer are source claims: no commands were run and no security audit was done. A custom URL scheme that performs actions (open page, create note) must confirm before any write that comes from outside the app.

`../research/remnote-inventory-03-import-export.md` (RemNote import, export and backups) informs COL-050 and COL-051. Its native lossless export excludes media and settings, so it is not full disaster recovery, and our own backup (PGS-031) must include assets and settings to count as one. Nothing was tested by the researcher.

Research inputs (Logseq, ideas only): `../research/logseq-inventory-05-plugins-themes.md` and `../research/logseq-inventory-06-publishing-export.md`. Do not treat plugin isolation as a proven security boundary, and do not copy the unresolved public/publish property behavior. Anything we publish is private until the owner chooses otherwise.

Research input: `../research/tana-inventory-03-ai-features.md` and `../research/tana-inventory-05-import-export.md` (official mutable docs, nothing tested). Vendor model-quality claims are not an independent evaluation, and shared AI and import patterns are not credited twice.

Research input: `../research/capacities-inventory-04-ai.md` and `../research/capacities-inventory-06-import-export.md` (dated, untested). Another product's AI approval settings grant nothing to our workflow, and an export schedule is not proof of recovery fidelity.
