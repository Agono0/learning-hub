# Learning Hub research: Anytype chunk 4 — Sync, encryption, storage, API

Area: Anytype (docs-only). Self-contained; numbering starts at 1. Chunk 3 of this Anytype series covered collaboration and roles.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Sources: official Anytype docs (doc.anytype.io, GitBook, "Last updated" labels recorded) and the official developer portal (developers.anytype.io, API version identifier 2025-11-08 (an API version, not a content pin or retrieval date) used in URLs and the `Anytype-Version` header; the portal also hosts an earlier 2025-04-22 reference, confirming versioned docs). The API OpenAPI spec is published at developers.anytype.io/openapi-v2.yaml. [V][D]
- One planned page was inaccessible: https://developers.anytype.io/docs/reference/2025-11-08/auth/ returned CRAWL_NOT_FOUND. The auth flow was still fully recovered from the create-api-key page. [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch C2, 5 pages (sync-and-backup, local-only, privacy-and-encryption, self-host, storage): 00:57:30.016–00:57:30.576 (0.56 s). [V]
  - Batch C3, 3 pages (API reference 2025-04-22, anyproto/anytype-api GitHub README, guides/objects): 00:57:34.577–00:57:34.762 (0.19 s). [V]
  - Batch C4, 4 pages (developer portal home, API reference 2025-11-08, create-api-key, auth [failed]): 00:57:48.759–00:57:51.073 (2.31 s). [V]

## 2. What Anytype documents

### 2.1 Sync modes (sync-and-backup, "Last updated 3 months ago")

- Default: the Anytype Network ("local-first sync") — every user gets an Anytype-provided encrypted remote backup node; free storage expandable with membership. Only files (images, videos) count against the storage limit, never objects; exceeding it only stops new files syncing. Infrastructure: dedicated servers in EU data centers; domains `*.anyclub.org` (syncing), `*.anytype.io` (analytics). [V]
- Peer-to-peer sync over the local network works in every network mode and is the only sync path in local-only mode. [V — sync-and-backup, storage]
- Alternatives: Self-hosted (own infrastructure, team-maintained Docker image, per-device network switch via uploaded `*.yml` config; dedicated identities per network recommended, migrating by export/import) and Local-only (no server at all; marked experimental; manual backups entirely the user's responsibility; Anytype cannot help recover local-only data loss). [V — sync-and-backup, self-host, local-only]
- Switching networks is manual per device; logging out and re-onboarding with the network selector. [V]
- Explicit warning: never put the live data directory inside third-party cloud-synced folders (Dropbox etc.) or network drives — SQLite lock interference risks irreversible corruption, and the directory holds unencrypted local search indexes that would leak metadata. Manual export backups or closed snapshots are the sanctioned route. [V — sync-and-backup]

### 2.2 Encryption (privacy-and-encryption, "Last updated 3 months ago")

- Vault key: a cryptographic key generated locally at Vault creation (12-word seed phrase; accounts are permissionless, no email required). Never transmitted or server-stored; loss means permanent data loss; no password reset exists. [V — privacy-and-encryption, local-only, storage]
- Per-change layering: each object's change history gets two encryption layers with different keys. Layer 1 links changes to their object ID; layer 2 encrypts the actual content with AES in CFB stream mode. Backup nodes receive layer-1 keys only (enough to group an object's changes for restore) and cannot read content. [V]
- Indexes: built locally by decrypting on the fly, stored unencrypted and separately, never synced; each device keeps its own index. The threat model assumes an uncompromised device; the docs recommend device password, disk encryption, locking. [V]
- Telemetry: anonymized, aggregate product-usage data only; content never included; analytics and email tooling compartmentalized; synthetic channel IDs used; nothing sold. GDPR contact published. [V]

### 2.3 Storage (storage page)

- Private IPFS network for storage; files stay off-device until requested, then stream from backup node or P2P peers into the app cache (e.g. video downloads on play); deduplication stores one copy of repeated uploads; mobile cache clearing forces re-sync; files are stored as encrypted fragments in a `flatfs` directory. [V]
- Vault storage location is user-selectable at install and movable later (log out, pick new folder, log in; Anytype redownloads from the network; old folder deleted manually after verification). External drives work if mounted before login; frequently disconnecting drives cause errors/paused sync. [V]

### 2.4 API (developer portal, version 2025-11-08 marked Latest; anytype-heart v0.50.7)

- Shape: local HTTP API served by the running desktop app at `http://127.0.0.1:31009`, versioned by the required `Anytype-Version` header (default `2025-11-08`); Bearer JWT auth; Any Source Available License 1.0. [V — create-api-key, API reference]
- Auth flow: request a challenge (`/v1/auth/challenges`), the desktop app shows a 4-digit code, then `POST /v1/auth/api_keys` with `challenge_id` + code returns an `api_key` for the Authorization header. [V — create-api-key]
- Documented object operations: `POST /v1/spaces/{space_id}/objects` (fields: name, icon, Markdown body, type_key, properties list), `GET`/`PATCH`/`DELETE /v1/spaces/{space_id}/objects/{object_id}` (delete archives; archived objects are restorable). [V — guides/objects]
- Portal feature list: global and per-space search; spaces and members management; objects and lists (pages, tasks, bookmarks, collections); properties and tags; types and templates. Recent changelog highlights: Chat API (create chats, send/stream messages, react, search history), File API (upload/download/delete), Markdown body patching and property-based filtering. [V — portal home, GitHub README]
- Ecosystem pointers: official `anytype-mcp` MCP server and `anytype-raycast` extension listed as example projects; an installable agent skill is published from the portal (`/skill.md`, `/.well-known/agent-skills/...`, `/llms.txt`). [V — GitHub README]

## 3. Proposed Learning Hub design (proposal, not Anytype documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Three network profiles behind one interface (managed backup node / self-hosted config / local-only), with per-device selection and explicit export-import migration between profiles. [I — informed by 2.1]
- Two-layer change encryption: an outer key known to the backup node for change grouping, an inner content key held only by vault members. This permits server-side restore packaging without content access. [I — informed by 2.2]
- Never sync derived indexes; rebuild per device from encrypted content. Document the unencrypted-index threat model plainly. [I — informed by 2.2]
- Files as content-addressed, deduplicated, lazily fetched blobs separate from the always-synced object graph, so object sync is never bounded by media volume. [I — informed by 2.3]
- Local-first API: a localhost HTTP bridge to the running app, challenge-code pairing for token issuance, date-versioned headers. A reasonable model for an integration surface that inherits the user's local data without a cloud account. [I — informed by 2.4]
- Guardrail: detect the data directory living under a third-party sync folder and refuse/warn, given the documented corruption risk. [I — informed by 2.1]

## 4. Acceptance checks (proposed tests only)

- [ ] With no network, all content operations work; on LAN-only, two devices sync peer-to-peer. (Tests 2.1)
- [ ] Exceeding file storage quota blocks new file sync but never object creation or editing. (Tests 2.1)
- [ ] Backup-node operator can group changes per object but cannot decrypt content (two-layer keys). (Tests 2.2)
- [ ] Deleting local indexes loses nothing: they rebuild from encrypted content; indexes never appear in synced payloads. (Tests 2.2)
- [ ] Uploading the same image three times stores one copy. (Tests 2.3)
- [ ] API: without pairing, requests are rejected; after challenge-code pairing, an API key creates, reads, patches, and archives an object, and the archived object restores. (Tests 2.4)
- [ ] Data directory placed in a cloud-synced folder triggers a corruption-risk warning. (Tests 2.1)

## 5. Overlap with already delivered chunks

- Obsidian sync chunk (398): Obsidian Sync covered there; Anytype's network modes, key layering, and IPFS storage are disjoint mechanisms, recorded here without re-deriving generic E2EE framing.
- Anki chunk 3 (mine): AnkiWeb/self-hosted sync merge rules live there; Anytype's encrypted-backup model differs and does not repeat them.
- Notion API chunk (413): Notion's cloud API covered there; Anytype's localhost API is a different shape, no shared content.
- Logseq chunk 3 (mine, journals/graph/search) and chunk 4 (flashcards/whiteboards): no overlap.
- Anytype chunk 3 (mine): membership/roles there; network trust model referenced only where needed for sync scope.

## 6. Source ledger (exact URLs)

Official Anytype docs:

1. https://doc.anytype.io/anytype/data/sync-and-backup
2. https://doc.anytype.io/anytype/data/sync-and-backup/local-only
3. https://doc.anytype.io/anytype/data/privacy-and-encryption
4. https://doc.anytype.io/anytype/data/sync-and-backup/self-host
5. https://doc.anytype.io/anytype/data/storage

Official developer portal (version 2025-11-08):

6. https://developers.anytype.io/
7. https://developers.anytype.io/docs/reference/2025-11-08/anytype-api/
8. https://developers.anytype.io/docs/reference/2025-11-08/create-api-key/
9. https://developers.anytype.io/docs/guides/get-started/objects/
10. https://github.com/anyproto/anytype-api/
11. Inaccessible (reported): https://developers.anytype.io/docs/reference/2025-11-08/auth/
