# Chunk 26 — Tana Outliner: AI features

Scope: built-in AI surface of Tana Outliner (chat, meeting capture, voice, image generation, AI commands/events, credits model). Source: Tana's official docs (outliner.tana.inc, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified on the cited page, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Model access and architecture

- Tana pairs each task with "the ideal model for the job," fine-tuned for Tana's format; users do not select fine-tunes. [V]
- Providers: OpenAI, Anthropic, Google; multi-model selection is a paid-plans feature. [V]
- AI chat allows choosing provider and reasoning level per chat; automatic prompt caching across providers reduces token usage; web search is available across all models. [V]
- New models require fine-tuning before app availability; typical turnaround 4-8 weeks, with staggered rollout (Ask AI / Generic AI commands get models sooner). [V]
- Some legacy models were deprecated on 2025-11-21; command nodes using them auto-update to fallback models. [D]
- Own OpenAI key: only two command nodes accept a user-supplied OpenAI key — "Ask AI" (streaming, formerly "Generic AI query") and "Ask AI (non-streaming)" (formerly "Ask AI"); everything else (AI Chat, Meeting agent, integrated tools) requires Tana AI credits. Key is set under Settings > API keys. [V]
- Existing external AI subscriptions (e.g. a ChatGPT plan) cannot be used; Tana uses a multi-provider mix billed via its own credits. [V]

## 2. AI credits

- AI actions consume credits; monthly quota included in plans; top-ups purchasable. [V] (Plan-level quotas in chunk 27; note a page-level discrepancy recorded there.)
- "AI Credit Monitor" command shows credits used per query, input/cached/output tokens, and expandable payloads. [V]
- "Open GPT log monitor" command shows raw inputs/outputs including the prompt used. [V]

## 3. AI chat

- Entry points: sidebar "AI chats" (history + new chat), pressing Space below any note (chat with that note as context), or "Ask AI about this content" on any panel. [V]
- Context inclusion via @ mention search; plain chat (no notes) also available. [V]
- AI responses are editable; supertags can be applied to integrate parts of responses into the workspace. [V]

## 4. Meeting capture (two modes)

- Meeting notetaker (botless): captures system audio from Tana Desktop, real-time transcription, auto-generated summary, AI chat with meeting notes; Google Calendar integration imports meetings and sends notifications to start transcription with one click. [V]
- Meeting agent (in-call bot): joins the call as a bot, per-participant transcript, summary, suggested action items, shareable output; recommended when speaker-detection accuracy matters. [V]
- Calendar integration also classifies imported meetings with the right supertag and shows them on the Today page. [V]

## 5. Voice

- Mobile voice memos: record on phone, server-side transcription into structured notes; selecting a supertag surfaces its fields in the recorder and triggers AI autofill (mentioning field names aloud improves accuracy); 91 languages; 1-hour recording limit; original recording retained via a wave icon; ~50 credits per 15 minutes of transcription. [V]
- Destinations: Today (default), Tomorrow, Inbox, or any pinned node; lock-screen/home-screen widgets. [V]
- Voice chat (Early Access, iOS; also listed as iOS and Android): two-way voice conversation with AI, configured per supertag (voice greeting + voice instructions); autofills fields when the chat ends; transcript always stored as source material plus a summary node. Limitations: English only, no memory between sessions, search nodes not supported as context, transcripts save to default destination (unchangeable), no supertag can be added after starting, no re-process command. [V][D: Early Access as retrieved 2026-11-29]
- Desktop: live transcription (real-time, `/` on any node, 60 languages, dynamic mid-conversation language switching) and a legacy "Capture voice memo" audio-file flow (Tana recommends mobile instead); global voice recording runs in background with a floating menu; desktop voice memos support 90+ languages. [V]

## 6. Autofill and AI instructions

- Supertags and fields accept "AI instructions" (plain text, references, markdown incl. checkbox syntax) used during autofill and voice-memo processing; search nodes are not supported inside AI instructions. [V]
- Custom Autofill behavior per supertag: control whether/how title, description, and content/body are generated, each with its own instructions; "Extract items" pulls multiple tagged items from one recording (one extraction supertag per configuration); individual fields can be excluded from autofill. [V]
- Known limits listed by Tana: field auto-initialization works only for date fields; multiple-items-from-one-recording is limited; autofill can't be disabled (at the level the page discusses). [V]
- Rewrite: built-in options (Summary, Pros and cons, Article, Tweet) open a temporary draft panel; supertags can supply custom rewrite options that replace the defaults; a prompt editor allows editing the underlying command's prompt and re-running. [V]

## 7. Image generation

- "Nano Banana Pro" model generates images from notes (infographics, whiteboard sketches, brand images); entry points: "Generate banner image" on a node, `/` > Image/file > Generate image, or a Generate-image command on a prompt node; custom command nodes and downloadable templates supported. [V]

## 8. AI commands and events

- AI command nodes include "Add meeting bot" (sends meeting agent to a call) and "Text processing agent" (extracts information from a transcript into a target location). [V]
- Events: trigger commands when nodes are added to or removed from a node (Configure node > On child added/removed) or when a supertag is added/removed (Supertag config > AI and Commands). [V] (Event triggers not firing for API-driven changes covered in chunk 24.)
- Workflow patterns documented in help: one keyboard shortcut surfacing a prefixed set of commands; a toggle-command built from "Run commands in parallel" + node filters on a hidden checkbox field; "Insert Tana Paste" command to move node content into a field of a newly created node using `${name}` and `^${sys:nodeId}`. [V]

## 9. Proposal-marked Learning Hub hints (design ideas, not product documentation)

- (proposal) Typed AI context: Tana's pattern of attaching AI instructions to schema elements (supertags/fields) rather than only to prompts is a model for scoped, reusable AI behavior.
- (proposal) Dual capture modes (botless system-audio vs. in-call bot) with an explicit tradeoff (speaker attribution accuracy vs. no-bot presence) is a clean UX split worth copying.
- (proposal) Credits with transparent per-feature cost equivalents ("~50 credits per 15 min transcription") plus a token-level monitor is a good cost-communication pattern.

## 10. Proposed acceptance checks (tests, not product documentation)

- [ ] Starting AI chat with Space below a note includes that note as context.
- [ ] A supertag's AI instructions change voice-memo autofill output.
- [ ] Meeting notetaker transcribes system audio without a bot participant; meeting agent joins as a visible bot.
- [ ] Credit monitor records a voice-memo transcription at roughly the documented rate.

## 11. Overlap with delivered chunks

- Duplicates earlier chunks: chunk 24 already covers autofill/event-trigger semantics (cross-referenced, not repeated); chunk 27 covers plan quotas. Roam/RemNote/Notion/Obsidian chunks have no Tana AI content. Distinct semantics here: credits model, model routing/fine-tuning, dual meeting capture, voice memo/voice chat pipeline, AI instructions on schema, image generation, AI commands/events.

## 12. Sources

- https://outliner.tana.inc/learn/features/tana-ai [V]
- https://outliner.tana.inc/help/ai-and-automation [V]
- https://outliner.tana.inc/learn/features/mobile-voice-memos [V]
