# AppFlowy Feature Inventory - Chunk 6: AI

Scope: user-facing AI capabilities. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- G-AI: https://appflowy.com/guide/AppFlowy-AI (section index page)
- G-INTRO: https://appflowy.com/guide/intro-to-appflowy-ai
- G-MODEL: https://appflowy.com/guide/AI-Model-Selection
- G-MEET: https://appflowy.com/guide/ai-meeting-notes
- G-OLLAMA: https://appflowy.com/guide/appflowy-local-ai-ollama
- G-LMS: https://appflowy.com/guide/appflowy-local-ai-lm-studio
- G-VAULT: https://appflowy.com/guide/vault-workspace
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- G5: https://appflowy.com/guide/v0-13-0-New-Features-and-Bug-Fixes
- B-120: https://appflowy.com/blog/appflowy-updates-version-history-inline-comments-ai-meeting-notes-and-more
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md

## 1. AI surfaces

### 1.1 AI Chat pages

- Behavior/UX: AI Chat is a page type: create a parent AI chat page from the space's + menu, or a subpage under any page. Chat interacts with AI using the current space or page content; users pick specific source pages via a page picker (search and select). Status: verified. Sources: G-INTRO.
- Data-model hint (proposal): a chat page persists a message list plus a source-page id list; answers are retrieved over the selected sources' content.
- Proposed test: Selecting two source pages constrains answers to their content; removing a source stops it being referenced.

### 1.2 Response formats and actions

- Behavior/UX: Response formats: Text Only (formattable, e.g. bulleted list), Text and Image (includes an AI-generated image), Image Only. Per-response actions: add response to the bottom of any page in the space, copy response, Try again (regenerate), change response format from the last response. Status: verified. Sources: G-INTRO. Earlier changelog notes List, Table, Image with Text, Media Only layout options (CL v0.8.1) - naming differs from the guide; treat the guide as current.
- Data-model hint (proposal): format is per-message metadata; "add to page" appends blocks converted from the chat response to the target document.
- Proposed test: Changing format regenerates the last answer in the new format; adding a response appends content to the chosen page without altering existing content.

### 1.3 AI Writers in documents

- Behavior/UX: AI assistants embedded in documents with response formatting options (list, table, text with images, image-only), follow-up questions, and contextual memory. Ask AI is also available from the right-click context menu, the Code block, and the Math Equation block. An "Ask AI Anything" document block exists and supports ad-hoc model choice. Status: verified. Sources: CL (v0.8.5, v0.10.4, v0.10.3), G-MODEL.
- Data-model hint (proposal): Ask AI blocks/flows send the selected blocks or document context with the prompt; the response is inserted as document blocks (AI writer disabled inside tables per CL v0.8.6, verified).
- Proposed test: Selecting text and choosing Ask AI inserts the response beneath the selection; inside a simple-table cell the AI-writer action is not offered.

### 1.4 Workspace AI Search and AI Overviews

- Behavior/UX: Workspace search finds pages by titles, keywords, or natural-language questions; AI Overviews answer a natural question with an AI-generated summary including source links, over the whole workspace. Custom prompts can load a database page as their source. An AppFlowy Prompt Library is available in AI Chat and in documents' Ask AI. Status: verified. Sources: CL (v0.9.3, v0.9.2, v0.9.0/0.9.1). Markdown rendering in AI Overview fixed in v0.13.0 (G5).
- Data-model hint (proposal): retrieval index over workspace content feeding an LLM with citations to page ids; prompt library is a curated prompt store, custom prompts resolve a page's content as the prompt body.
- Proposed test: A natural-language question returns a summary with at least one source link that opens the cited page; selecting a prompt-library entry prefills the prompt.

## 2. Meeting notes and transcription

### 2.1 AI Meeting Notes block

- Behavior/UX: Created via `/meet` in a document. Requires system audio and screen-recording permissions (to transcribe other participants when using headphones). Users write agenda/context under Notes before the meeting; the AI takes manual notes into account when summarizing. Start/Stop transcription, resume later; the AI summary is generated on demand from transcript plus manual notes. Available on macOS and Windows desktop v0.10.8+; for Free/Pro managed-cloud users with quota limits, and for self-hosted One/Team/Enterprise customers with self-provided third-party API keys. Transcription languages: English, Spanish, German, French, Italian, Portuguese. Status: verified. Sources: G-MEET, CL (v0.10.7).
- Data-model hint (proposal): the block stores transcript segments with speaker labels and timestamps, a notes region, and a generated summary document; audio is stored locally only (see 2.5).
- Proposed test: Starting and stopping transcription produces a transcript; generating a summary reflects both the transcript and manual notes (e.g. an agenda term appearing only in notes is used correctly).

### 2.2 Summary configuration

- Behavior/UX: Summary detail levels: Brief (highest compression), Balanced, Detailed (low compression). Summary languages: English, Chinese (Simplified), Chinese (Traditional), Spanish, French, German, Japanese, Korean, Portuguese, Russian, Thai. Summaries and transcripts are editable with full rich-text editing; the summary can be regenerated after editing the transcript. After stopping, speakers are auto-labeled; names assignable in batch or per block. Action items in summaries support @mention-style assignees linked to workspace members when names match. Summaries include references that jump back to the source transcript passage. Meeting recordings can also be detected/imported from Google Meet links and Slack messages. Status: verified. Sources: G-MEET, G4 (AI section), CL (v0.10.9).
- Data-model hint (proposal): summary config (detail, language) is block metadata; speaker labels are per-segment attributes; references store transcript segment offsets.
- Proposed test: Editing a transcript segment then regenerating updates the summary; clicking a summary reference scrolls to the matching transcript passage; assigning a speaker in batch renames all their segments.

### 2.3 AI Transcript block and YouTube transcription

- Behavior/UX: An AI Transcript block turns uploaded audio/video recordings into transcripts with speaker labels (assignable) plus an AI summary, editable with rich-text features. Pasting a YouTube URL into the block fetches the video's audio and generates a summary with references to the transcript. Multilingual transcription (Spanish, German, French, Italian, Portuguese) with automatic language detection or manual selection; a default transcript language can be set in Settings. Status: verified. Sources: CL (v0.10.5), G4 (AI section).
- Data-model hint (proposal): same transcript data model as meeting notes, plus a source descriptor (upload vs YouTube URL).
- Proposed test: A YouTube link produces a transcript and summary with working references; setting a default language applies it to new transcripts.

### 2.4 Quotas

- Behavior/UX: Transcription is quota-limited per plan; the guide links a "Transcription rate limits" page. That page failed to render in this pass (two fetch attempts returned empty content), so limits are unknown. Status: feature verified, limits unknown. Sources: G-MEET.
- Proposed test: Exceeding the quota surfaces a clear limit message rather than a failed transcription.

### 2.5 Local audio storage

- Behavior/UX: Recorded meeting audio is not stored in the cloud and does not consume cloud storage; recordings save locally on the recorder's device under an audio_recordings folder reachable from Settings > Manage Data > File storage location; deletable manually or via Clear cache. Status: verified. Sources: G-MEET.
- Data-model hint (proposal): only transcript/summary sync; audio stays as a local file referenced by path.
- Proposed test: A recording exists locally after a meeting and no audio object appears in cloud file storage.

## 3. Model selection and providers

### 3.1 Global and ad-hoc model selection

- Behavior/UX: A global AI model is chosen in Settings > AI Settings via the Language Model Type dropdown and activates all AI features by default. Enabling AppFlowy Local AI makes the configured local model the global default. Ad-hoc override: a different model can be picked inside an AI Chat page or an Ask AI Anything block via the AI Model icon; the choice holds for the current page until a new page is created, then global settings apply. Status: verified. Sources: G-MODEL.
- Data-model hint (proposal): model choice stored at workspace settings level plus an optional per-page override.
- Proposed test: An ad-hoc model applies to the current chat page only; a new chat page uses the global model.

### 3.2 Cloud models

- Behavior/UX: GPT-5 became available in v0.9.7; GPT-4o is referenced as an example online model. Status: verified. Sources: CL (v0.9.7), G-OLLAMA.
- Data-model hint (proposal): cloud requests route through AppFlowy's managed AI service for cloud workspaces.
- Proposed test: The model dropdown lists GPT-5 for cloud workspaces.

### 3.3 Local AI via Ollama (AppFlowy LAI)

- Behavior/UX: Free local AI on macOS (M1+), Windows 10+, and Linux, running models on-device so data is not sent to AI providers. Setup: install Ollama, pull the default models (chat model plus an embedding model; the guide lists llama3.1/gemma3:4b and nomic-embed-text/Qwen3-Embedding-4B as defaults at different points), keep the Ollama server running, then toggle Local AI in desktop Settings. Additional pulled models appear in the Settings model list after reopening Settings. RAM guidance: 7B models 8 GB, 13B 16 GB, 33B 32 GB. LAI supports AI Chat and chat with local files; text-to-image is not available in LAI. Status: verified (feature set and setup); note the guide's default-model lists are internally inconsistent across sections, exact current defaults unknown. Sources: G-OLLAMA, CL (v0.8.7 local AI free with Ollama).
- Data-model hint (proposal): LAI is a local plugin process talking to the Ollama server; embeddings index local files for RAG.
- Proposed test: With the network disconnected, AI Chat answers using the local model; text-to-image is not offered under LAI.

### 3.4 Local AI via LM Studio

- Behavior/UX: LM Studio selectable as the AI provider after enabling Local AI: start LM Studio's local server, paste its URL into AppFlowy's Server URL field (append /v1, e.g. http://127.0.0.1:1234/v1), then pick a downloaded model from the Chat Model dropdown. Embedding dimensions restricted to seven predefined values: 384, 512, 768 (default), 1024, 1536, 2560, 3072. Status: verified. Sources: G-LMS.
- Data-model hint (proposal): OpenAI-compatible HTTP endpoint bridging; embedding dimension must match the vector index configuration.
- Proposed test: A correct /v1 URL lists LM Studio models; a mismatched embedding dimension is rejected at configuration time.

### 3.5 Self-hosted and on-premises AI

- Behavior/UX: Self-hosted Team/Enterprise admins can disable all AI features from the admin panel (AI options hidden from the UI). Self-hosted One/Team/Enterprise deployments can connect to on-premises Qwen models and configure custom embedding models, keeping model access inside their own infrastructure. Meeting notes on self-hosted use self-provided third-party API keys. Signup whitelisting and guest invite approval also live in the admin dashboard (admin features, not AI). Status: verified. Sources: G4 (self-hosted section), G5 (item 4), G-MEET.
- Data-model hint (proposal): AI provider configuration is instance-level; disabling AI gates both UI entry points and service calls.
- Proposed test: With AI disabled, no AI entry points render; with on-prem Qwen configured, AI Chat answers without outbound calls to public model APIs.

## 4. Vault Workspace (local-first AI environment)

### 4.1 Vault concept

- Behavior/UX: A separate workspace type where data is stored only on the device and all AI runs locally: local LLMs plus local RAG (documents indexed locally; the model answers natural-language questions with page references). Everything works offline except team collaboration and cloud account management. Positioned for sensitive data (medical records, tax spreadsheets, legal drafts). Status: verified. Sources: G-VAULT, CL (v0.9.5).
- Data-model hint: Local vector index over vault documents feeding a local model (verified as described, G-VAULT); vault workspaces are separate storage roots from cloud workspaces (proposal).
- Proposed test: With the network off, asking a question about a vault document returns an answer with page references; nothing syncs to the cloud workspace list.

### 4.2 Vault vs cloud vs Anonymous Vault

- Behavior/UX: Comparison published by AppFlowy: Cloud workspace = real-time collaboration, cloud + optional local AI, AWS-hosted or self-hosted storage, cloud RAG, Free/Pro. Vault = solo offline, fully local AI, on-device storage, local RAG, paid add-on ($6/mo annual or $7.5/mo monthly, linked to the account not one workspace; unlimited vaults per account; included for self-hosted One/Team/Enterprise). Anonymous Vault (formerly Anonymous Mode on the desktop login) = free, solo offline, fully local AI, on-device storage, no RAG search, one anonymous workspace per device install, no vault/cloud switching, limited non-AI features. Status: verified. Sources: G-VAULT.
- Data-model hint (proposal): entitlement check is account-level for vault creation; anonymous vault is a purely local profile with no account binding.
- Proposed test: One paid account creates two vaults; the anonymous vault cannot switch to a cloud workspace.

## 5. Corrections and addenda to earlier chunks

- Chunk 2, Chart view: the v0.12.0 post adds donut charts (beyond bar/line), click-any-data-point drill-down to the entries behind the numbers, and plan gating: unlimited vertical bar charts on Free, all chart types on Pro. Status: verified. Source: B-120.
- Chunk 5, Templates: v0.12.0 shipped "predefined database page templates" for database rows. Status: verified. Source: B-120. (Row-level templates were not in the earlier template sources; distinct from workspace template gallery.)
- Chunk 1, version history: availability is from v0.11.9 onward per B-120.

## 6. Gaps and unknowns

- Transcription rate-limit numbers: page would not render; unknown.
- AI Writers guide sub-page ("AI Writers in Document") is indexed on G-AI but its content did not render in this pass; writer details come from CL only. Status: partially verified.
- Whether AI Chat supports multi-turn memory across sessions (contextual memory is claimed for AI Writers, CL v0.8.5; not stated for chat pages): unknown.
- Token/usage metering display for cloud AI beyond transcription quotas: unknown.
