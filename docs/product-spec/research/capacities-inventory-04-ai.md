# Chunk 32 — Capacities: AI features

Scope: AI assistant surface, tool model, budget system, privacy controls. Source: official docs (docs.capacities.io, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Feature inventory [V]

- AI Chats: from Explore in the sidebar or Cmd/Ctrl+J; per-message context via @ (objects, blocks); chats auto-save as objects after the first message (organizable in collections, taggable, full-text searchable to message level, backlinked from context objects); multiple concurrent chats in the side panel; model picker with Auto (cost-efficient fit); usage indicator with background context compression on long chats; message navigator; editable sent messages with rewind confirmation; file attachments (paperclip; convertible to media objects); online search with a sources summary whose results can become Weblinks (only on Capacities AI budget).
- Planning and proposed edits: the assistant can sketch multi-step plans, ask clarifying questions, and propose creates/updates/deletes with a Generate/Deny/Approve preview bar; Auto-approve toggle; edits undoable before the next message. Documented tool/approval matrix: searching notes, reading notes, link object, exploring connections = no approval; create object, update properties, delete object, create task, create query = approval required (by default).
- AI Panel: floating quick actions on selected blocks (summarize, translate, improve writing, etc.).
- Ask AI command: question in a block + `/Ask AI` answers inline below.
- Chat commands (with context): Summarize, Continue writing, List key takeaways, Fix grammar, Simplify text, List TODOs, Translate to, List counter argument, Find evidence, Critique, Find research questions, Identify assumptions. Not available on mobile (chat itself works on phone/tablet with limitations).
- AI auto-tagging (from existing tags, user-editable) and AI collection selection (existing collections only).
- AI Property Auto-Fill for Text, Description, Object select, Date, Number, and Cover image (experimental); per-property custom instructions; "Fill Object" fills all enabled properties; the object's properties and notes are sent as context.
- AI Image Analysis: title, description, OCR incl. handwriting, color palette, category — written to the image object's properties.
- AI Query generation (chunk 31).
- Image generation on new image objects (aspect ratio, style). Cover-image autofill sources are deliberately constrained for copyright: ISBNdb for books; Wikimedia Commons for films/series (posters skipped); Wikimedia/The Met/NASA then general web (skipping poster sites, shops, AI generators) for everything else; license credit stored in the image description; no cover is set when nothing fits.
- AI Chat connectors let users talk to their Capacities data from external ChatGPT/Claude instead.

## 2. Models and budget [V]

- Providers: OpenAI, Anthropic, Gemini, xAI, Mistral, DeepSeek, Moonshot (branded Kimi); no user API keys; non-chat features pick the model per task. Existing external subscriptions are used via AI Chat connectors, not keys.
- Budget: monthly AI budget included with Pro/Believer ("sized for trying features or very light monthly use"); applies per account across spaces; usage split visible in Settings > AI Assistant.
- Pro+/Believer+ add-ons: much larger monthly budget as a pass-through ("roughly equal to what you pay, minus transaction fees"); no fixed per-feature quotas published (cost depends on model, file size, context); top-ups (one-time, never expire) and auto top-up (fixed amount, monthly refill cap 1/2/3/5/10) require Plus.
- Out-of-budget behavior: AI features pause until the billing-cycle reset; documented error strings include Insufficient Funds / Rate Limit Exceeded (budget or provider), Model Not Found / Permission Denied (provider-side), Quota Exceeded (time-based model limit).
- Token optimization and prompt-caching-style context compression are cited as budget-stretching measures.

## 3. Privacy controls [V]

- AI off by default until activated in Settings > AI Assistant; no data shared without using AI features; per-space opt-in list (e.g. work space only); property autofill instructions disabled in excluded spaces; new spaces inherit AI-enabled when the account has it on; "Hide AI" removes AI from the UI while connected tools retain access; "Deactivate AI features" turns it off; AI and Privacy doc covers data sharing, models, controls, DPA.

## 4. Proposal-marked Learning Hub hints

- (proposal) Chats as first-class saved objects (taggable, searchable, backlinked) treats AI output as knowledge, not ephemera.
- (proposal) An explicit tool/approval matrix (reads free, writes gated) with per-change preview bars is a strong agent-trust pattern.
- (proposal) Pass-through AI budget pricing is unusually transparent and avoids per-feature quota tables.
- (proposal) Copyright-constrained cover-image sourcing with license credits in the description field is a responsible-default pattern.

## 5. Proposed acceptance checks

- [ ] A create-object proposal shows a preview and does not land without approval (Auto-approve off).
- [ ] A chat saved after one message appears in full-text search at message granularity.
- [ ] Excluding a space from AI disables autofill there while other spaces keep working.
- [ ] Top-up budget persists across billing cycles while subscription budget resets.

## 6. Overlap with delivered chunks

- Duplicates: AI chat-with-notes overlaps Tana AI chat (chunk 26) and Notion AI; property autofill overlaps Tana autofill (chunk 24/26); image generation overlaps Tana (chunk 26). Distinct semantics counted: chats-as-objects, tool/approval matrix, per-space AI scoping, pass-through budget with never-expiring top-ups, constrained cover-image sourcing, image analysis to properties, external connectors in place of BYO keys.

## 7. Sources

- https://docs.capacities.io/raw/reference/ai-assistant.md [V]
- https://docs.capacities.io/raw/reference/subscriptions.md [V] (budget mechanics)
- https://docs.capacities.io/reference/queries [V] (AI query generation)
