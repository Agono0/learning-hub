# Chunk 36 — Heptabase: AI features, pricing, import/export and portability

Scope: AI chat/actions, plan tiers and AI credits, importers, export/backup, company portability commitments. Sources: wiki.heptabase.com, heptabase.com/pricing, support.heptabase.com (all official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. AI features [V]

- AI Chat with user content as context: add cards, whiteboards, sections, PDFs via "+" or "@"; answers include citations showing which paragraphs were used; responses can be dragged onto a whiteboard as editable, annotatable, connectable objects, or saved as note cards.
- AI actions on whiteboard cards (hover): translate, summarize, generate mindmap; results appear as a new card on the whiteboard.
- "Research a topic" flow opens the chat sidebar with AI-suggested questions derived from the whiteboard's cards.
- Model/credit packaging (pricing page): Pro tier includes an AI agent limited to Gemini models and 100 AI credits/month; Premium unlocks AI agent with GPT, Claude, and Gemini, unlimited Q&A with basic AI models, 1,800 credits/month; Premium+ gives 8,100 credits/month at a 33% credit discount. [V]
- Plugins for external bots (ChatGPT, Claude, Grok) and MCP & CLI access are listed as Pro-tier features. [V]

## 2. Pricing (heptabase.com/pricing) [V]

- Pro: $8.99/month (yearly billing; yearly saves 25% vs monthly) — PDF highlights, YouTube transcripts, plugins, MCP & CLI, AI agent (Gemini only), 100 AI credits/month. Positioned "for anyone building a lifelong knowledge base."
- Premium: $17.99/month — unlimited PDF parsing (OCR), unlimited Q&A with basic AI models, AI agent (GPT/Claude/Gemini), 1,800 AI credits/month.
- Premium+: $53.99/month — 8,100 AI credits/month, 33% discount on AI credits.
- No free plan is shown on the fetched pricing page. [V — absence on the cited page; a trial may exist but is not stated there [U]]

## 3. Import [V]

- Generic: Markdown, plain text, Word (.docx) via Import in the left sidebar (desktop recommended for speed); exact preservation of another app's database structure/links/formatting not guaranteed.
- Dedicated importers: Notion (beta — partial content, mainly pages; via Notion Markdown & CSV zip with subpages), Obsidian (whole-vault zip or individual .md files; images uploaded, wikilinks/relative markdown links converted to standard markdown links, inline tags mapped into Heptabase's tag system; Windows non-English filenames need 7zip/Bandizip with `cu=on`), Roam Research (beta — journals and pages only, no block-level references; Markdown Export All zip), Logseq (beta — same limits; standard Markdown export without block properties).

## 4. Export, backup, portability [V]

- Settings > Backup > Export now exports all notes as Markdown files; the complete export also includes `All-Data.json` (Heptabase backup data). Restoring a Heptabase backup differs from importing Markdown elsewhere; support should be contacted before a restore.
- The company states Markdown is widely supported, while warning that receiving apps may not preserve whiteboard layouts, relationships, or metadata.
- Business-sustainability page: founded September 2021, ~$1.7M seed (Y Combinator, HOF Capital, Kleiner Perkins, Moving Capital, early 2022), claims cash-flow positive since year one with expenses funded by revenue and 90% organic growth; commits to open-sourcing Heptabase with community maintenance if the company ever shuts down. [V — company statements, self-reported]
- Auto-backup and cloud-backup restore articles exist (11064116, 10441710) but were not fetched. [U]

## 5. Proposal-marked Learning Hub hints

- (proposal) AI answers draggable onto the canvas as first-class editable objects closes the loop between chat and spatial sense-making.
- (proposal) Per-plan model gating (Gemini-only agent vs multi-model) plus credit bundles is a simple three-rung AI monetization ladder.
- (proposal) A public business-sustainability page with a shutdown open-source pledge is a strong trust artifact for a notes tool.

## 6. Proposed acceptance checks

- [ ] An AI chat answer with citations can be dragged onto a whiteboard and edited in place.
- [ ] Pro tier refuses non-Gemini agent models.
- [ ] A Markdown export contains both .md files and All-Data.json.
- [ ] A Roam import creates journals/pages without block references (documented limit).

## 7. Overlap with delivered chunks

- Duplicates: AI chat-with-context overlaps Tana (26), Capacities (32); importers overlap Tana (28), Capacities (34), RemNote (16) — Heptabase's Obsidian link/tag conversion specifics are distinct; markdown export overlaps several prior chunks. Distinct semantics counted: citation-linked AI answers as canvas objects, model-gated agent tiers with credit bundles, dedicated Obsidian vault importer with wikilink conversion, All-Data.json backup alongside markdown, open-source shutdown pledge.

## 8. Sources

- https://wiki.heptabase.com/fundamental-elements [V]
- https://wiki.heptabase.com/user-interface-logic [V]
- https://heptabase.com/pricing [V]
- https://support.heptabase.com/en/articles/10447948-import-notes-from-other-apps [V]
- https://support.heptabase.com/en/articles/10364279-business-sustainability-and-data-portability [V]
