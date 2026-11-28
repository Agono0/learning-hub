> AGPL: AppFlowy is ideas only, nothing copied. Compare against appflowy-inventory-01..11 before counting any entry here as unique.

# Chunk 38 — AppFlowy: distinct deltas (local AI, Vault Workspace)

Scope: only mechanics likely not already inventoried by the peer's AppFlowy pass — Local AI (Ollama), Vault Workspace, AI model selection. Views/filters/sorts were re-verified but are assumed covered already (see overlap). Source: appflowy.com guides (official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. AppFlowy is open source (AGPL); ideas only, no code copying.

## 1. AppFlowy Local AI (Ollama) [V]

- Local AI runs on-device via Ollama integration; no data sent to AI providers; free for everyone on macOS (M1+), Windows 10+, Linux.
- Default models: llama3.1 / gemma3:4b (chat) plus nomic-embed-text / Qwen3-Embedding-4B-GGUF (embeddings); additional pulled models appear in Settings after refresh. RAM guidance: 8 GB for 7B, 16 GB for 13B, 32 GB for 33B models.
- Disabled by default; enabling the toggle initializes AppFlowy LAI (requires Ollama running; server can run as a background service). When on, all AI features default to local models; individual features can be pointed at online models (e.g. GPT-4o) via AI Model Selection.
- Supported LAI features: AI Chat and chat with local files; text-to-image not available in LAI. [D as retrieved]
- LM Studio also has a dedicated guide (appflowy.com/guide/appflowy-local-ai-lm-studio, not fetched). [U]

## 2. Vault Workspace [V]

- A paid workspace type where AI runs fully on-device: local LLMs + local RAG (documents indexed locally; answers include page references within the workspace); offline-only except team collaboration and cloud account management; collaboration is solo/offline.
- Positioned for sensitive data (medical records, tax spreadsheets, legal drafts); lives side-by-side with cloud workspaces (cloud for collaboration, Vault for privacy).
- Price: $6/month billed annually or $7.50 monthly; tied to the AppFlowy account, not one workspace — unlimited Vaults per account. On self-hosted AppFlowy, available in One, Team, Enterprise plans. Requires AppFlowy v0.9.5+.
- Free tier: the desktop login's Anonymous Mode is now the Anonymous Vault — fully offline with local AI support, one anonymous workspace per device install, no RAG search, limited non-AI features, no cloud/vault switching.
- Comparison axes documented: collaboration, AI model locality, storage location, RAG availability, multi-vault support, switching, feature set, price.

## 3. AI feature surface (guide index) [V]

- AppFlowy AI guide lists: AI Writers in Document, AI Meeting Notes, AI Transcript, AI Model Selection, Local AI (Ollama). (Sub-pages not individually fetched; names verified in the guide's own table of contents.)
- A guide comment from staff confirms Local AI is free (contradicting a user's $10 claim). [V — comment thread on the official guide]

## 4. Views re-verified (overlap note)

- Grid/Board/Calendar views with per-view layout, property visibility, filters, multi-sort with drag ordering, grouping, and rows opening as full pages. [V] Assumed already inventoried by the peer; not counted as distinct.

## 5. Proposal-marked Learning Hub hints

- (proposal) A first-class "Vault" workspace type (fully local AI + local RAG with page references) beside cloud workspaces is a clean privacy-tiering pattern — privacy as a workspace property, not a global setting.
- (proposal) Anonymous Vault as a zero-account free trial of the private mode lowers the barrier to trying local AI.
- (proposal) Per-feature model routing (local by default, cloud per feature) gives users granular cost/privacy control.

## 6. Proposed acceptance checks

- [ ] With Local AI enabled, AI chat works with the network disconnected.
- [ ] A Vault answer cites page references from local RAG.
- [ ] One account can hold multiple Vault workspaces under a single add-on.
- [ ] Text-to-image is refused under LAI (documented limitation).

## 7. Overlap with delivered chunks

- Duplicates: database views/filters/sorts overlap the peer's AppFlowy inventory (assumed) and Capacities/Tana view concepts; AI writers overlap Tana (26) and Capacities (32) writing aids; RAG-with-citations overlaps Heptabase (36). Distinct semantics counted: Ollama-based fully local AI with embedding models and RAM guidance, Vault Workspace type with local RAG and per-account add-on pricing, Anonymous Vault free mode, per-feature local/cloud model selection.

## 8. Sources

- https://appflowy.com/guide/appflowy-local-ai-ollama [V]
- https://appflowy.com/guide/vault-workspace [V]
- https://appflowy.com/guide/AppFlowy-AI [V — index only]
- https://appflowy.com/guide/views-filters-and-sorts [V — re-verified, overlap]
- Partial: appflowy.com/docs returned a near-empty JS shell (self-hosting overview page title only; self-hosting detail not mined).
